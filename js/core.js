/*
 * Grundlagen: Gitter, Zufall, Symmetrie, Texturen, Bauplätze und SWD-Datei.
 *
 * Dateiformat und Bauplatzregeln folgen dem MIT-lizenzierten Projekt
 * https://github.com/Merri/settlers2 (c) 2009 Vesa Piittinen, siehe LIZENZEN.md.
 */
// Als Funktion abgelegt, damit js/jobs.js denselben Code im Worker ausführen kann.
globalThis.S2_PARTS = []
S2_PARTS.push(function () {
'use strict'
const S2 = (globalThis.S2 = {})

const mod = (a, n) => ((a % n) + n) % n
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)
Object.assign(S2, { mod, clamp })

/* ---------- Zufall ---------- */

/** Deterministischer Hash für (Seed, Zweck, Index), Ergebnis in [0,1). */
S2.hash = function (seed, salt, i) {
	let h = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0
	h = Math.imul(h ^ (i + 0x7f4a7c15), 0x85ebca6b)
	h ^= h >>> 13
	h = Math.imul(h, 0xc2b2ae35)
	h ^= h >>> 16
	h = Math.imul(h, 0x27d4eb2f)
	h ^= h >>> 15
	return (h >>> 0) / 4294967296
}

S2.rng = function (seed) {
	let a = seed >>> 0
	return () => {
		a = (a + 0x6d2b79f5) | 0
		let t = Math.imul(a ^ (a >>> 15), 1 | a)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

/* ---------- Gitter ----------
 * Dreiecksgitter, ungerade Zeilen sind um einen halben Knoten nach rechts versetzt.
 * Intern werden "doppelte" Koordinaten genutzt: X = 2x + (y & 1), Y = y.
 */
S2.L = 0
S2.TL = 1
S2.TR = 2
S2.R = 3
S2.BR = 4
S2.BL = 5

S2.Grid = class {
	constructor(w, h) {
		this.w = w
		this.h = h
		this.n = w * h
		const nb = (this.nb = new Int32Array(this.n * 6))
		for (let y = 0; y < h; y++) {
			const o = y & 1
			for (let x = 0; x < w; x++) {
				const i = (y * w + x) * 6
				nb[i] = this.at(x - 1, y)
				nb[i + 1] = this.at(x - 1 + o, y - 1)
				nb[i + 2] = this.at(x + o, y - 1)
				nb[i + 3] = this.at(x + 1, y)
				nb[i + 4] = this.at(x + o, y + 1)
				nb[i + 5] = this.at(x - 1 + o, y + 1)
			}
		}
	}
	at(x, y) {
		return mod(y, this.h) * this.w + mod(x, this.w)
	}
	/** Knoten aus doppelten Koordinaten (X und Y haben gleiche Parität). */
	fromDbl(X, Y) {
		const y = mod(Y, this.h)
		return y * this.w + mod((X - (y & 1)) / 2, this.w)
	}
	dblX(i) {
		return 2 * (i % this.w) + (((i / this.w) | 0) & 1)
	}
	dblY(i) {
		return (i / this.w) | 0
	}
	/** Verschiebung a -> b auf kürzestem Weg um den Rand herum. */
	delta(a, b) {
		const W2 = this.w * 2
		return [
			mod(this.dblX(b) - this.dblX(a) + this.w, W2) - this.w,
			mod(this.dblY(b) - this.dblY(a) + this.h / 2, this.h) - this.h / 2,
		]
	}
	dist(a, b) {
		const { w, h } = this
		const ya = (a / w) | 0
		const yb = (b / w) | 0
		let dx = Math.abs(2 * (b - yb * w - a + ya * w) + (yb & 1) - (ya & 1))
		let dy = Math.abs(yb - ya)
		if (dx > w) dx = 2 * w - dx
		if (dy > h / 2) dy = h - dy
		return dx > dy ? dy + (dx - dy) / 2 : dy
	}
	/** Alle Knoten mit Abstand <= r, Rückruf erhält (Knoten, Abstand). */
	disk(i, r, cb) {
		const { w, h } = this
		const X = this.dblX(i)
		const Y = this.dblY(i)
		for (let v = -r; v <= r; v++) {
			const a = v < 0 ? -v : v
			const y = mod(Y + v, h)
			const row = y * w
			const end = 2 * r - a
			let x = mod((X - end - (y & 1)) / 2, w)
			for (let u = -end; u <= end; u += 2) {
				const b = u < 0 ? -u : u
				cb(row + x, b > a ? a + (b - a) / 2 : a)
				if (++x === w) x = 0
			}
		}
	}
	/** Knoten in Richtung `angle` (Bogenmaß) und Entfernung r (Gitterschritte). */
	polar(i, angle, r) {
		const v = Math.round((Math.sin(angle) * r) / 0.866)
		let u = Math.round(Math.cos(angle) * r * 2)
		if ((u ^ v) & 1) u++
		return this.fromDbl(this.dblX(i) + u, this.dblY(i) + v)
	}
	/** Breitensuche ab mehreren Startknoten; pass(i) erlaubt das Betreten. */
	bfs(starts, pass, max = 1e9) {
		const d = new Int32Array(this.n).fill(-1)
		const q = new Int32Array(this.n)
		let head = 0
		let tail = 0
		for (const s of starts)
			if (d[s] < 0) {
				d[s] = 0
				q[tail++] = s
			}
		while (head < tail) {
			const i = q[head++]
			if (d[i] >= max) continue
			for (let k = 0; k < 6; k++) {
				const j = this.nb[i * 6 + k]
				if (d[j] < 0 && (!pass || pass(j))) {
					d[j] = d[i] + 1
					q[tail++] = j
				}
			}
		}
		return d
	}
	/** Zusammenhängende Gebiete aller Knoten mit ok(i). */
	components(ok) {
		const id = new Int32Array(this.n).fill(-1)
		const list = []
		const st = []
		for (let s = 0; s < this.n; s++) {
			if (id[s] >= 0 || !ok(s)) continue
			const c = { id: list.length, first: s, size: 0 }
			list.push(c)
			id[s] = c.id
			st.push(s)
			while (st.length) {
				const i = st.pop()
				c.size++
				for (let k = 0; k < 6; k++) {
					const j = this.nb[i * 6 + k]
					if (id[j] < 0 && ok(j)) {
						id[j] = c.id
						st.push(j)
					}
				}
			}
		}
		return { id, list }
	}
	/** Dijkstra ab Startmenge; cost(j) = Kosten, Knoten j zu betreten. */
	dijkstra(starts, cost, goal) {
		const n = this.n
		const d = new Float64Array(n).fill(Infinity)
		const prev = new Int32Array(n).fill(-1)
		// Binärer Heap in zwei parallelen Feldern
		const hv = []
		const hi = []
		const push = (i, v) => {
			let p = hv.length
			hv.push(v)
			hi.push(i)
			while (p) {
				const q = (p - 1) >> 1
				if (hv[q] <= v) break
				hv[p] = hv[q]
				hi[p] = hi[q]
				p = q
			}
			hv[p] = v
			hi[p] = i
		}
		const pop = () => {
			const v = hv.pop()
			const i = hi.pop()
			const len = hv.length
			if (!len) return
			let p = 0
			for (;;) {
				let c = 2 * p + 1
				if (c >= len) break
				if (c + 1 < len && hv[c + 1] < hv[c]) c++
				if (v <= hv[c]) break
				hv[p] = hv[c]
				hi[p] = hi[c]
				p = c
			}
			hv[p] = v
			hi[p] = i
		}
		for (const s of starts) {
			d[s] = 0
			push(s, 0)
		}
		while (hv.length) {
			const v = hv[0]
			const i = hi[0]
			pop()
			if (v > d[i]) continue
			if (goal && goal(i)) return { d, prev, end: i }
			for (let k = 0; k < 6; k++) {
				const j = this.nb[i * 6 + k]
				const nv = v + cost(j, i)
				if (nv < d[j]) {
					d[j] = nv
					prev[j] = i
					push(j, nv)
				}
			}
		}
		return { d, prev, end: -1 }
	}
}

/** Gitter und Symmetrietabellen hängen nur von der Größe ab und werden wiederverwendet. */
const cached = (max, make) => {
	const store = new Map()
	return (...key) => {
		const k = key.join('|')
		let v = store.get(k)
		if (v) store.delete(k)
		else v = make(...key)
		store.set(k, v)
		if (store.size > max) store.delete(store.keys().next().value)
		return v
	}
}
S2.grid = cached(3, (w, h) => new S2.Grid(w, h))
S2.symmetry = cached(3, (w, h, key) => new S2.Symmetry(S2.grid(w, h), key))

/* ---------- Symmetrie ---------- */

const rot = (k) => ([u, v]) => {
	for (let i = 0; i < k; i++) [u, v] = [(u - 3 * v) / 2, (u + v) / 2]
	return [u, v]
}
const mh = ([u, v]) => [-u, v]
const mv = ([u, v]) => [u, -v]
const id = (p) => p

/** Verschiebung um eine halbe Kartenbreite (a) und/oder -höhe (b), verknüpft mit einer weiteren Abbildung. */
const shift = (a, b, op) => (p, g) => {
	const [u, v] = op(p)
	return [u + a * g.w, v + (b * g.h) / 2]
}

/**
 * hex: nur in einem Sechseck um die Kartenmitte exakt möglich, nicht über den Kartenrand hinweg.
 * torus: nutzt Verschiebungen und braucht deshalb eine rundum verbundene Karte. Eine Drehung um 45°
 * gibt es im Dreiecksgitter nicht, 8 gleiche Gebiete entstehen nur auf diesem Weg.
 */
S2.SYMMETRIES = {
	none: { label: 'Keine', ops: [id] },
	h2: { label: '2-fach: links/rechts gespiegelt', ops: [id, mh] },
	v2: { label: '2-fach: oben/unten gespiegelt', ops: [id, mv] },
	r2: { label: '2-fach: um 180° gedreht', ops: [id, rot(3)] },
	d2a: { label: '2-fach: diagonal ╲ gespiegelt', hex: true, ops: [id, (p) => rot(1)(mh(p))] },
	d2b: { label: '2-fach: diagonal ╱ gespiegelt', hex: true, ops: [id, (p) => rot(5)(mh(p))] },
	r3: { label: '3-fach: um 120° gedreht', hex: true, ops: [id, rot(2), rot(4)] },
	m4: { label: '4-fach: in beide Richtungen gespiegelt', ops: [id, mh, rot(3), mv] },
	r6: { label: '6-fach: um 60° gedreht', hex: true, ops: [0, 1, 2, 3, 4, 5].map(rot) },
	m6: {
		label: '6-fach: gespiegelt (3 Achsen)',
		hex: true,
		ops: [id, mh, rot(2), (p) => rot(2)(mh(p)), rot(4), (p) => rot(4)(mh(p))],
	},
	m8: { label: '8-fach: gespiegelt und versetzt', torus: true, ops: [0, 1].flatMap((k) => [id, mh, rot(3), mv].map((op) => shift(k, k, op))) },
	r8: { label: '8-fach: gedreht und versetzt', torus: true, ops: [0, 1].flatMap((a) => [0, 1].flatMap((b) => [id, rot(3)].map((op) => shift(a, b, op)))) },
}

/** Größte passende Symmetrie für eine Spielerzahl. */
S2.autoSymmetry = (p) => ({ 2: 'r2', 3: 'r3', 4: 'm4', 6: 'r6', 8: 'm8' })[p] || 'none'

S2.Symmetry = class {
	constructor(grid, key) {
		const def = S2.SYMMETRIES[key]
		this.key = key
		this.grid = grid
		this.order = def.ops.length
		this.hex = !!def.hex
		this.center = grid.at(grid.w >> 1, grid.h >> 1)
		this.radius = Math.min(grid.w, grid.h) / 2 - 1
		const c = this.center
		const cX = grid.dblX(c)
		const cY = grid.dblY(c)
		this.img = def.ops.map(() => new Int32Array(grid.n))
		this.rep = new Int32Array(grid.n)
		this.inside = new Uint8Array(grid.n).fill(1)
		for (let i = 0; i < grid.n; i++) {
			if (this.hex && grid.dist(c, i) > this.radius) this.inside[i] = 0
			const p = grid.delta(c, i)
			let rep = i
			def.ops.forEach((op, k) => {
				let j = i
				if (this.inside[i]) {
					const [u, v] = op(p, grid)
					j = grid.fromDbl(cX + u, cY + v)
				}
				this.img[k][i] = j
				if (j < rep) rep = j
			})
			this.rep[i] = rep
		}
	}
	/** Alle verschiedenen Bildpunkte eines Knotens. */
	images(i) {
		return this.order === 1 ? [i] : [...new Set(this.img.map((m) => m[i]))]
	}
	/** Mittelt ein Feld über alle Symmetrien: stetig und exakt symmetrisch. */
	average(f) {
		if (this.order === 1) return f
		const out = new Float64Array(f.length)
		for (let i = 0; i < f.length; i++) {
			// immer vom Repräsentanten aus summieren, damit keine Rundungsunterschiede entstehen
			const r = this.rep[i]
			if (r < i) {
				out[i] = out[r]
				continue
			}
			let s = 0
			for (const m of this.img) s += f[m[i]]
			out[i] = s / this.order
		}
		return out
	}
}

/* ---------- Rauschen ---------- */

/** Randlos fortsetzbares fraktales Rauschen. */
S2.noise = function (grid, sym, seed, salt, feature, octaves = 4, gain = 0.5) {
	return noiseField(grid.w, grid.h, sym.key, seed, salt, feature, octaves, gain)
}
// Beim Verstellen eines Reglers bleiben die meisten Rauschfelder gleich
const noiseField = cached(24, (gw, gh, key, seed, salt, feature, octaves, gain) => {
	const sym = S2.symmetry(gw, gh, key)
	const { w, h, n } = sym.grid
	const out = new Float64Array(n)
	let amp = 1
	for (let o = 0; o < octaves; o++) {
		const size = feature / 2 ** o
		if (size < 2) break
		const cx = Math.max(1, Math.round(w / size))
		const cy = Math.max(1, Math.round((h * 0.866) / size))
		const lat = new Float64Array(cx * cy)
		for (let i = 0; i < lat.length; i++) lat[i] = S2.hash(seed, salt * 31 + o, i) * 2 - 1
		const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10)
		for (let y = 0; y < h; y++) {
			const fy = (y / h) * cy
			const y0 = Math.floor(fy)
			const ty = smooth(fy - y0)
			const r0 = (y0 % cy) * cx
			const r1 = ((y0 + 1) % cy) * cx
			for (let x = 0; x < w; x++) {
				const fx = ((x + (y & 1) / 2) / w) * cx
				const x0 = Math.floor(fx)
				const tx = smooth(fx - x0)
				const a = x0 % cx
				const b = (x0 + 1) % cx
				const top = lat[r0 + a] * (1 - tx) + lat[r0 + b] * tx
				const bot = lat[r1 + a] * (1 - tx) + lat[r1 + b] * tx
				out[y * w + x] += amp * (top * (1 - ty) + bot * ty)
			}
		}
		amp *= gain
	}
	return sym.average(out)
})

/** Ersetzt Werte durch ihren Rang in [0,1]; gleiche Werte erhalten denselben Rang. */
/** Rauschen als Rang, über das ganze Spielfeld gleichverteilt. */
S2.rankedNoise = cached(24, (w, h, key, seed, salt, feature, octaves, gain) => {
	const sym = S2.symmetry(w, h, key)
	const f = S2.noise(sym.grid, sym, seed, salt, feature, octaves, gain)
	return S2.rank(f, sym.hex && salt === 1 ? (i) => sym.inside[i] : null)
})

S2.rank = function (f, use) {
	let m = 0
	const vals = new Float64Array(f.length)
	for (let i = 0; i < f.length; i++) if (!use || use(i)) vals[m++] = f[i]
	const sorted = vals.subarray(0, m).sort()
	const n = Math.max(1, m - 1)
	return f.map((v) => {
		let lo = 0
		let hi = m
		while (lo < hi) {
			const k = (lo + hi) >> 1
			if (sorted[k] < v) lo = k + 1
			else hi = k
		}
		return Math.min(1, lo / n)
	})
}

/* ---------- Texturen ----------
 * kind: water | river | meadow | alp | arid | swamp | mine | block
 */
const T = (S2.TEX = {})
const tex = (id, kind, names, colors, rttr = true) => (T[id] = { id, kind, names, colors, rttr })
tex(0x00, 'meadow', ['Savanne', 'Dunkle Steppe', 'Taiga'], ['#6f9a2a', '#5a4a3c', '#8f99ab'])
tex(0x08, 'meadow', ['Wiese 1', 'Weide 1', 'Taiga/Tundra'], ['#4f8420', '#74583a', '#9fb0b4'])
tex(0x09, 'meadow', ['Wiese 2', 'Weide 2', 'Tundra 1'], ['#5b9026', '#7d6040', '#a9b5a8'])
tex(0x0a, 'meadow', ['Wiese 3', 'Weide 3', 'Tundra 2'], ['#467a1b', '#6b5236', '#8fa39c'])
tex(0x0e, 'meadow', ['Steppe', 'Helle Steppe', 'Tundra 3'], ['#94ac4a', '#94754c', '#b9bfa6'])
tex(0x0f, 'meadow', ['Blumenwiese', 'Blumenweide', 'Tundra 4'], ['#6a9a3e', '#87603f', '#a3a8bd'])
tex(0x12, 'alp', ['Bergwiese', 'Alpweide', 'Schnee'], ['#8c9458', '#806b58', '#e4eaf2'])
tex(0x22, 'alp', ['Bebaubarer Berg', 'Bebaubarer Berg', 'Bebaubarer Berg'], ['#a08a62', '#6e6470', '#7d8494'])
tex(0x04, 'arid', ['Wüste', 'Ödland', 'Eis'], ['#cdb182', '#a08a7a', '#9cc4dc'])
tex(0x03, 'swamp', ['Sumpf', 'Lavaboden', 'Treibeis'], ['#4d6b3f', '#6a2f22', '#5c86a8'])
tex(0x01, 'mine', ['Berg 1', 'Berg 1', 'Berg 1'], ['#937c5a', '#5f5560', '#6b7182'])
tex(0x0b, 'mine', ['Berg 2', 'Berg 2', 'Berg 2'], ['#8b7352', '#584e5a', '#626879'])
tex(0x0c, 'mine', ['Berg 3', 'Berg 3', 'Berg 3'], ['#83704f', '#665a5e', '#747a8a'])
tex(0x0d, 'mine', ['Berg 4', 'Berg 4', 'Berg 4'], ['#7a6648', '#50474f', '#5a6070'])
tex(0x02, 'block', ['Schnee', 'Lavagestein', 'Packeis'], ['#eef2f4', '#8a2f1c', '#c4dbe8'])
tex(0x10, 'block', ['Lava', 'Lava', 'Lava'], ['#c8421c', '#d8501c', '#c8421c'])
tex(0x13, 'swamp', ['Riff', 'Moor mit Riff', 'Riff'], ['#1d3f7c', '#33402c', '#22406a'])
// Nur in vorhandenen Karten: Varianten, die der Generator nicht anbietet
const old = (...a) => (tex(...a).old = true)
old(0x07, 'arid', ['Wüste 2', 'Ödland 2', 'Eis 2'], ['#c7aa7a', '#998474', '#94bdd6'])
old(0x11, 'block', ['Lava', 'Lava', 'Lava'], ['#c8421c', '#d8501c', '#c8421c'])
for (const i of [0x14, 0x15, 0x16]) old(i, 'block', ['Lava', 'Lava', 'Lava'], ['#c8421c', '#d8501c', '#c8421c'])
tex(0x05, 'water', ['Wasser', 'Moor', 'Wasser'], ['#2a58a0', '#455238', '#31578c'])
tex(0x06, 'river', ['Flachwasser', 'Flaches Moor', 'Flachwasser'], ['#4a82c4', '#5d6c4a', '#5480b4'])
// Sondertexturen: nur im Original spielbar, RTTR bricht das Laden bei unbekannten Nummern ab.
for (const i of [0x25, 0x2f, 0x36]) tex(i, 'alp', Array(3).fill(`Berg 1 bebaubar (0x${i.toString(16)})`), ['#a5906c', '#73686f', '#818899'], false)
for (const i of [0x30, 0x37, 0x38]) tex(i, 'alp', Array(3).fill(`Berg 2 bebaubar (0x${i.toString(16)})`), ['#9b8560', '#6b6068', '#7a8192'], false)
for (const i of [0x17, 0x19, 0x1a, 0x1c, 0x1e, 0x2a, 0x2c, 0x31, 0x35, 0x3c, 0x3f])
	tex(i, 'alp', Array(3).fill(`Berg 1 mit Schneerand (0x${i.toString(16)})`), ['#b3a68e', '#84666a', '#9aa3b4'], false)
for (const i of [0x1b, 0x1d, 0x29, 0x32]) tex(i, 'alp', Array(3).fill(`Berg 2 mit Schneerand (0x${i.toString(16)})`), ['#a99a80', '#7a5d62', '#8f98aa'], false)

S2.KIND_INFO = {
	meadow: 'Gebäude, Straßen, Felder und Brunnen',
	alp: 'Gebäude und Straßen, keine Felder',
	arid: 'nur Straßen und Fahnen',
	swamp: 'nicht begehbar, Rand nutzbar',
	mine: 'nur Bergwerke und Straßen',
	block: 'unpassierbar, auch der Rand',
	water: 'Schiffe und Fische',
	river: 'sieht aus wie Wasser, ist aber bebaubar',
}
S2.LANDSCAPES = ['Grünland', 'Ödland', 'Winterwelt']

const KIND = (S2.KIND = new Array(64).fill('block'))
for (const k in T) KIND[k] = T[k].kind
// Schnelle Tabellen: 1 = nass (Wasser, Sumpf), 2 = unpassierbar, 4 = unfruchtbar, 8 = Berg, 16 = Bergwiese, 32 = Wiese
const FLAGS = Uint8Array.from(KIND, (k) => ({ water: 1, swamp: 1, block: 2, arid: 4, mine: 8, alp: 16, meadow: 32 })[k] || 0)

/** Dreiecke um einen Knoten: t1 = Spitze oben am Knoten, t2 = rechts daneben. */
S2.around = function (g, t1, t2, i) {
	const nb = g.nb
	const l = nb[i * 6]
	const tl = nb[i * 6 + 1]
	const tr = nb[i * 6 + 2]
	return [t1[tl] & 63, t2[tl] & 63, t1[tr] & 63, t2[l] & 63, t1[i] & 63, t2[i] & 63]
}

/** Eigenschaften der sechs Dreiecke um einen Knoten: alle vereinigt im unteren, allen gemeinsam im oberen Byte. */
S2.flagsAround = function (g, t1, t2, i) {
	const { nb } = g
	const tl = nb[i * 6 + 1]
	const a = FLAGS[t1[i] & 63]
	const b = FLAGS[t2[i] & 63]
	const c = FLAGS[t1[tl] & 63]
	const d = FLAGS[t2[tl] & 63]
	const e = FLAGS[t1[nb[i * 6 + 2]] & 63]
	const f = FLAGS[t2[nb[i * 6]] & 63]
	return a | b | c | d | e | f | ((a & b & c & d & e & f) << 8)
}

/* ---------- Bauplätze ---------- */

const BQ = (S2.BQ = { FLAG: 1, HUT: 2, HOUSE: 3, CASTLE: 4, MINE: 5, OCC: 8, TREE: 0x68, NONE: 0x78 })
S2.isCastle = (v) => v === 4 || v === 12
S2.isBuild = (v) => (v & 0xf0) === 0 && (v & 7) >= 2 && (v & 7) <= 4
S2.isMine = (v) => v === 5 || v === 13

/** Feste Objekte ohne Durchgang (Steinbrocken, tote Bäume, Ruinen): RTTR erlaubt daneben teils nur mittlere Gebäude. */
S2.isBlocker = (type, k) => (type === 0xc8 || type === 0xc9) && (k === 0x0b || (k >= 0x15 && k <= 0x21) || (k >= 0x2c && k <= 0x35))

S2.buildSites = function (map) {
	const { g, t1, t2, objT, h } = map
	const out = new Uint8Array(g.n)
	const nb = g.nb
	const isTree = (i) => (objT[i] & 0xfc) === 0xc4
	const isRock = (i) => (objT[i] & 0xfc) === 0xcc
	const second = []
	for (let i = 0; i < g.n; i++) {
		const all = S2.flagsAround(g, t1, t2, i)
		const any = all & 255
		const every = all >> 8
		const block = any & 2
		const wet = any & 1
		const arid = any & 4
		const mine = any & 8
		const alp = any & 16
		const N = (k) => nb[i * 6 + k]
		if (every & 1 || block || isRock(i)) {
			out[i] = BQ.NONE
			continue
		}
		if (isTree(i)) {
			out[i] = BQ.TREE
			continue
		}
		let rockNear = false
		for (let k = 0; k < 6; k++) if (isRock(N(k))) rockNear = true
		if (wet || arid || rockNear) {
			out[i] = BQ.OCC | BQ.FLAG
			continue
		}
		const br = N(4)
		const blockBR = (FLAGS[t1[nb[br * 6 + 2]] & 63] | FLAGS[t2[nb[br * 6]] & 63] | FLAGS[t1[br] & 63] | FLAGS[t2[br] & 63]) & 2
		if (mine) {
			const bad = !(every & 8) || h[br] - h[i] > 3 || blockBR || isTree(br)
			out[i] = BQ.OCC | (bad ? BQ.FLAG : BQ.MINE)
			continue
		}
		const occ = alp ? BQ.OCC : 0
		let flag = isTree(br) || h[br] - h[i] > 1
		for (let k = 0; k < 6; k++) if (Math.abs(h[i] - h[N(k)]) > 3) flag = true
		if (flag) {
			out[i] = occ | BQ.FLAG
			continue
		}
		if (blockBR) {
			out[i] = BQ.OCC | BQ.FLAG
			continue
		}
		let treeNear = false
		for (let k = 0; k < 6; k++) if (isTree(N(k))) treeNear = true
		if (treeNear) {
			// Original: nur Fahne, RTTR: Hütte. Der Dateiblock folgt dem Original.
			out[i] = occ | BQ.FLAG
			second.push(i)
			continue
		}
		let steep = false
		// Die 12 Knoten im Abstand 2: von jedem Nachbarn aus geradeaus und eine Richtung weiter
		for (let k = 0; k < 6 && !steep; k++) {
			const j = nb[i * 6 + k] * 6
			if (Math.abs(h[i] - h[nb[j + k]]) > 2 || Math.abs(h[i] - h[nb[j + ((k + 1) % 6)]]) > 2) steep = true
		}
		out[i] = occ | (steep ? BQ.HUT : BQ.CASTLE)
	}
	map.hutByTree = second
	return out
}

/* ---------- Karte ---------- */

S2.GameMap = class {
	constructor(w, h) {
		const g = (this.g = S2.grid(w, h))
		const u8 = () => new Uint8Array(g.n)
		this.h = u8()
		this.t1 = u8()
		this.t2 = u8()
		this.objI = u8()
		this.objT = u8()
		this.animal = u8()
		this.bq = u8()
		this.res = u8()
		this.region = u8()
		this.regions = []
		this.hq = []
		this.harbors = []
		this.name = 'Karte'
		this.author = ''
		this.landscape = 0
	}
	setTree(i, id, step = 0) {
		this.objT[i] = 0xc4 + (id >> 2)
		this.objI[i] = 0x30 + ((id & 3) << 6) + (step & 7)
	}
	/** RTTR akzeptiert nur Mengen von 1 bis 6. */
	setGranite(i, type, q) {
		this.objT[i] = 0xcc + (type & 1)
		this.objI[i] = clamp(q, 1, 6)
	}
	isTree(i) {
		return (this.objT[i] & 0xfc) === 0xc4
	}
	isRock(i) {
		return (this.objT[i] & 0xfc) === 0xcc
	}
	isSea(i) {
		const { t1, t2 } = this
		const { nb } = this.g
		const tl = nb[i * 6 + 1]
		return (t1[i] & 63) === 5 && (t2[i] & 63) === 5 && (t1[tl] & 63) === 5 && (t2[tl] & 63) === 5 && (t1[nb[i * 6 + 2]] & 63) === 5 && (t2[nb[i * 6]] & 63) === 5
	}
	/** Betretbar für Siedler, Bäume zählen als frei. */
	walkable(i) {
		const all = S2.flagsAround(this.g, this.t1, this.t2, i)
		return !(all & 2) && !(all & 0x100)
	}
	light(i) {
		const { h, g } = this
		const l = g.nb[i * 6]
		const ll = g.nb[l * 6]
		return clamp(64 + 9 * (h[g.nb[i * 6 + 2]] - h[i]) - 6 * (h[l] - h[i]) - 3 * (h[ll] - h[i]) - 9 * (h[g.nb[l * 6 + 5]] - h[i]), 0, 128)
	}
	/** Land- und Seegebiete, die das Original im Dateikopf erwartet. */
	updateRegions() {
		const { g } = this
		const kind = new Uint8Array(g.n) // 1 Land, 2 Wasser, 0 unpassierbar
		for (let i = 0; i < g.n; i++) kind[i] = this.isSea(i) ? 2 : this.walkable(i) ? 1 : 0
		const land = g.components((i) => kind[i] === 1)
		const sea = g.components((i) => kind[i] === 2)
		const useLand = new Set()
		const useSea = new Set()
		for (const i of this.harbors) {
			useLand.add(land.id[i])
			g.disk(i, 2, (j) => kind[j] === 2 && useSea.add(sea.id[j]))
		}
		for (const i of this.hq) useLand.add(land.id[i])
		useLand.delete(-1)
		if (!useLand.size && land.list.length) useLand.add(land.list.reduce((a, b) => (b.size > a.size ? b : a)).id)
		this.regions = []
		this.region.fill(254)
		const write = (comp, use, type) => {
			const idx = new Map()
			const rest = { type, first: -1, size: 0 }
			for (const c of [...comp.list].sort((a, b) => b.size - a.size)) {
				if (use.has(c.id) && this.regions.length < 246) {
					idx.set(c.id, this.regions.length)
					this.regions.push({ type, first: c.first, size: c.size })
				} else {
					if (rest.first < 0) rest.first = c.first
					rest.size += c.size
				}
			}
			return { comp, idx, rest }
		}
		const parts = [write(land, useLand, 1), write(sea, useSea, 2)]
		for (const p of parts) {
			let r = 254
			if (p.rest.first >= 0) {
				r = this.regions.length
				this.regions.push(p.rest)
			}
			for (let i = 0; i < g.n; i++) if (p.comp.id[i] >= 0) this.region[i] = p.idx.get(p.comp.id[i]) ?? r
		}
	}
	/** Schreibt die Karte als SWD/WLD. */
	toFile() {
		const { g } = this
		const { w, h, n } = g
		const animals = []
		for (let i = 0; i < n; i++) if (this.animal[i]) animals.push(i)
		const buf = new Uint8Array(0x930 + 14 * (16 + n) + animals.length * 5 + 1)
		const v = new DataView(buf.buffer)
		const text = (at, max, s) => {
			const b = S2.cp437(s)
			buf.set(b.subarray(0, max), at)
		}
		text(0, 10, 'WORLD_V1.0')
		text(10, 19, this.name)
		v.setUint16(30, w, true)
		v.setUint16(32, h, true)
		buf[34] = this.landscape
		buf[35] = this.hq.length
		text(36, 19, this.author)
		// Der Dateikopf fasst nur 7 Startplätze. Spieler 8 steht allein in der Objektebene,
		// genau so macht es auch der Kartengenerator von RTTR.
		for (let p = 0; p < 7; p++) {
			const i = this.hq[p]
			v.setUint16(56 + p * 2, i === undefined ? 0xffff : i % w, true)
			v.setUint16(70 + p * 2, i === undefined ? 0xffff : (i / w) | 0, true)
		}
		this.regions.slice(0, 250).forEach((r, k) => {
			const at = 92 + k * 9
			buf[at] = r.type
			v.setUint16(at + 1, r.first % w, true)
			v.setUint16(at + 3, (r.first / w) | 0, true)
			v.setUint32(at + 5, r.size, true)
		})
		v.setUint16(0x926, 0x2711, true)
		v.setUint16(0x92c, w, true)
		v.setUint16(0x92e, h, true)
		const zero = new Uint8Array(n)
		const t1 = this.t1.slice()
		for (const i of this.harbors) t1[i] |= 0x40
		const objI = this.objI.slice()
		const objT = this.objT.slice()
		this.hq.forEach((i, p) => {
			objT[i] = 0x80
			objI[i] = p
		})
		const light = new Uint8Array(n)
		for (let i = 0; i < n; i++) light[i] = this.light(i)
		const blocks = [this.h, t1, this.t2, zero, objI, objT, this.animal, zero, this.bq, new Uint8Array(n).fill(7), zero, this.res, light, this.region]
		blocks.forEach((b, k) => {
			const at = 0x930 + k * (16 + n)
			v.setUint16(at, 0x2710, true)
			v.setUint16(at + 6, w, true)
			v.setUint16(at + 8, h, true)
			v.setUint16(at + 10, 1, true)
			v.setUint32(at + 12, n, true)
			buf.set(b, at + 16)
		})
		let at = 0x930 + 14 * (16 + n)
		for (const i of animals) {
			buf[at] = this.animal[i]
			v.setUint16(at + 1, i % w, true)
			v.setUint16(at + 3, (i / w) | 0, true)
			at += 5
		}
		buf[at] = 0xff
		return buf
	}
}

const CP437 = { Ä: 142, Ö: 153, Ü: 154, ä: 132, ö: 148, ü: 129, ß: 225, é: 130, è: 138, à: 133, ç: 135, ñ: 164 }
S2.cp437 = (s) => Uint8Array.from([...s], (c) => (c >= ' ' && c <= '~' ? c.charCodeAt(0) : CP437[c] || 63))

const CP437_HIGH = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ '
const fromCp437 = (b) => {
	const end = b.indexOf(0)
	return Array.from(end < 0 ? b : b.subarray(0, end), (c) => (c > 127 ? CP437_HIGH[c - 128] : c > 31 ? String.fromCharCode(c) : '')).join('').trim()
}

/** Alles, was sich aus dem Gelände ergibt und in der Datei nicht oder nur ungenau steht. */
S2.completeMap = function (map) {
	const { g } = map
	map.bq = S2.buildSites(map)
	map.walk = new Uint8Array(g.n)
	map.rockNode = new Uint8Array(g.n)
	map.arable = new Uint8Array(g.n)
	for (let i = 0; i < g.n; i++) {
		const every = S2.flagsAround(g, map.t1, map.t2, i) >> 8
		map.walk[i] = map.walkable(i) ? 1 : 0
		map.rockNode[i] = every & 8 ? 1 : 0
		map.arable[i] = every & 32 ? 1 : 0
	}
	map.paths = map.hq.map((q) => g.bfs([q], (j) => map.walk[j]))
	map.harborOwner = map.harbors.map((i) => S2.nearestPlayer(map.paths, i))
	return map
}

/** Öffnet eine vorhandene SWD oder WLD. Nachsichtiger als parseSwd, Fehlertexte gehen an den Nutzer. */
S2.readMap = function (buf) {
	const bad = (m) => {
		throw new Error(m)
	}
	const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
	if (String.fromCharCode(...buf.subarray(0, 10)) !== 'WORLD_V1.0') bad('Das ist keine Siedler-II-Karte (.swd oder .wld).')
	try {
		if (buf[34] > 2) bad('Die Karte hat eine unbekannte Landschaft.')
		let at = 0x926
		if (v.getUint16(at, true) === 0) at += 2
		if (v.getUint16(at, true) !== 0x2711) bad('Die Kartendatei hat ein unbekanntes Format.')
		at += 6
		const w = v.getUint16(at, true)
		const h = v.getUint16(at + 2, true)
		at += 4
		if (w < 8 || h < 8 || w > 1024 || h > 1024) bad(`Karten mit ${w} × ${h} Feldern werden nicht unterstützt.`)
		const n = w * h
		const layers = []
		for (let k = 0; k < 12; k++) { // die letzten beiden Ebenen (Schatten, Gebiete) werden nicht gebraucht
			// Bei AKARTE08.WLD aus dem Original hat der Kopf zwei Bytes zu viel, die der ersten Ebene fehlen
			if (v.getUint16(at, true) !== 0x2710 && v.getUint16(at - 2, true) === 0x2710) at -= 2
			if (v.getUint16(at, true) !== 0x2710) bad(`Die Kartendatei ist beschädigt (Ebene ${k + 1} von 14).`)
			const used = v.getUint16(at + 10, true)
			const len = v.getUint32(at + 12, true)
			at += 16
			if (!used) {
				layers.push(new Uint8Array(n))
				continue
			}
			if (len !== n || at + n > buf.length) bad('Die Kartendatei ist unvollständig oder beschädigt.')
			layers.push(buf.slice(at, at + n))
			at += n
		}
		const map = new S2.GameMap(w, h)
		const [alt, t1, t2, , objI, objT, animal, , , , , res] = layers
		Object.assign(map, { h: alt, t1, t2, objI, objT, animal, res, landscape: buf[34], name: fromCp437(buf.subarray(10, 30)), author: fromCp437(buf.subarray(36, 56)) })
		const hq = []
		for (let i = 0; i < n; i++) {
			if (t1[i] & 0x40) map.harbors.push(i)
			t1[i] &= 63
			t2[i] &= 63
			const t = objT[i]
			if (t === 0x80 && objI[i] < 8) hq[objI[i]] = i
			// Objekte und Tiere, die RTTR nicht kennt, und Startplätze kommen nicht in die Objektebene
			if (!((t >= 0xc4 && t <= 0xc6) || t === 0xc8 || t === 0xc9 || t === 0xcc || t === 0xcd)) objT[i] = objI[i] = 0
			if (animal[i] > 6) animal[i] = 0
			if (res[i] >= 0x80) res[i] = res[i] > 0x80 && res[i] < 0x90 ? 0x87 : 0
		}
		map.hq = hq.filter((i) => i !== undefined)
		return S2.completeMap(map)
	} catch (e) {
		if (e instanceof RangeError) bad('Die Kartendatei ist unvollständig oder beschädigt.')
		throw e
	}
}

/** Liest eine SWD streng nach den Regeln, nach denen libsiedler2 und RTTR sie laden. */
S2.parseSwd = function (buf) {
	const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
	const fail = (m) => {
		throw new Error(m)
	}
	if (String.fromCharCode(...buf.subarray(0, 10)) !== 'WORLD_V1.0') fail('Signatur')
	if (v.getUint16(0x926, true) !== 0x2711 || v.getUint32(0x928, true) !== 0) fail('Kopfkennung')
	const w = v.getUint16(0x92c, true)
	const h = v.getUint16(0x92e, true)
	if (w !== v.getUint16(30, true) || h !== v.getUint16(32, true)) fail('Größe widersprüchlich')
	const n = w * h
	const layers = []
	for (let k = 0; k < 14; k++) {
		const at = 0x930 + k * (16 + n)
		if (v.getUint16(at, true) !== 0x2710 || v.getUint32(at + 2, true) !== 0) fail(`Block ${k}: Kennung`)
		if (v.getUint16(at + 6, true) !== w || v.getUint16(at + 8, true) !== h) fail(`Block ${k}: Größe`)
		if (v.getUint16(at + 10, true) !== 1 || v.getUint32(at + 12, true) !== n) fail(`Block ${k}: Länge`)
		layers.push(buf.subarray(at + 16, at + 16 + n))
	}
	let at = 0x930 + 14 * (16 + n)
	let animals = 0
	while (buf[at] !== 0xff) {
		if (at + 5 >= buf.length) fail('Ende der Tierliste fehlt')
		at += 5
		animals++
	}
	if (at !== buf.length - 1) fail('Überzählige Daten')
	const hq = []
	const [, t1, t2, , objI, objT, , , , , , res] = layers
	const known = (t) => T[t] && T[t].rttr
	for (let i = 0; i < n; i++) {
		if (!known(t1[i] & 63) || !known(t2[i] & 63)) fail(`Textur an Knoten ${i} kennt RTTR nicht`)
		if (objT[i] === 0x80) hq[objI[i]] = i
		else if (objT[i] >= 0xc4 && objT[i] <= 0xc6) {
			if ((objI[i] & 0x3f) < 0x30 || (objI[i] & 0x3f) > 0x3d) fail(`Baum an Knoten ${i}`)
		} else if (objT[i] === 0xcc || objT[i] === 0xcd) {
			if (objI[i] < 1 || objI[i] > 6) fail(`Granit an Knoten ${i}`)
		} else if (objT[i] === 0xc8) {
			if (objI[i] > 0x35) fail(`Objekt an Knoten ${i}`)
		} else if (objT[i]) fail(`Objekttyp an Knoten ${i}`)
		const r = res[i]
		if (r && r !== 0x21 && r !== 0x87 && !(r > 0x40 && r < 0x60 && r & 7)) fail(`Rohstoff an Knoten ${i}`)
	}
	const players = buf[35]
	if (players < 1 || players > 8) fail('Spielerzahl')
	for (let p = 0; p < players; p++) if (hq[p] === undefined) fail(`Spieler ${p + 1} hat keinen Startplatz`)
	return { w, h, players, hq, layers, animals, landscape: buf[34] }
}
})
S2_PARTS.at(-1)()
