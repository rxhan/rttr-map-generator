/* Bild als Vorlage: deutet ein Foto als Gelände. Das Bild verlässt den Rechner nicht. */
// Als Funktion abgelegt, damit js/jobs.js denselben Code im Worker ausführen kann.
S2_PARTS.push(function () {
'use strict'
;(() => {
	const { clamp } = S2
	S2.PHOTO_DEFAULTS = { pMode: 'colors', pZoom: 100, pX: 0, pY: 0, pDetail: 70, pTrust: 70, pBack: false, pFill: false, pInvert: false, pLevel: 50 }

	/** Farbraum OKLab: gleiche Abstände wirken für das Auge etwa gleich groß. */
	const lin = Float32Array.from({ length: 256 }, (_, k) => (k > 10 ? ((k / 255 + 0.055) / 1.055) ** 2.4 : k / 255 / 12.92))
	const lab = (r, g, b) => {
		r = lin[r]
		g = lin[g]
		b = lin[b]
		const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
		const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
		const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
		return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
	}
	const far = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 2, (a[2] - b[2]) * 2)

	/* Geländearten mit typischen Farben aus Landkarten und Satellitenbildern */
	const [WATER, MEADOW, FOREST, ROCK, DESERT, SNOW] = [0, 1, 2, 3, 4, 5]
	const TYPICAL = [
		'#1c4a8a #2a6db5 #5fa0d8 #a9cfe8 #0b2545 #8ecae6 #3fb8c8 #0a0f18 #1d5c73 #c6e2f2',
		'#7db04a #9ccc65 #5c9a35 #c5d98a #b8d8a0 #8fbf3f #a8c070',
		'#1f4a1c #2f6b2a #3b5d3a #16330f #4a6a3a #225533',
		'#8a6a48 #6b5238 #7d7468 #8c8c8c #5a5550 #b09070 #a0522d #3a3430',
		'#e4cf90 #dcb878 #f0d9a0 #e8c050 #f2e090 #d9c39a',
		'#ffffff #eef2f6 #dfe6ec',
	].map((s) => s.split(' ').map((h) => lab(...[1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)))))
	const typeOf = (c) => {
		let best = 0
		let bd = 9
		TYPICAL.forEach((list, k) => {
			for (const p of list) {
				const d = far(c, p)
				if (d < bd) {
					bd = d
					best = k
				}
			}
		})
		return best
	}
	let table = null
	const types = () => (table ??= Uint8Array.from({ length: 4096 }, (_, k) => typeOf(lab((k >> 8) * 17, ((k >> 4) & 15) * 17, (k & 15) * 17))))

	/** Merkmale, die nur vom Bild abhängen: Helligkeit, Geländeart und Abstand zur Hintergrundfarbe. */
	let known = null
	function study({ id, w, h, data }) {
		if (known?.id === id) return known
		const n = w * h
		const light = new Float32Array(n)
		const type = new Uint8Array(n)
		const clear = new Uint8Array(n)
		const diff = new Float32Array(n)
		const map = types()
		let holes = 0
		const bins = new Map()
		const colors = new Float32Array(n * 3)
		for (let i = 0; i < n; i++) {
			const r = data[i * 4]
			const g = data[i * 4 + 1]
			const b = data[i * 4 + 2]
			const c = lab(r, g, b)
			colors.set(c, i * 3)
			light[i] = c[0]
			type[i] = map[(Math.round(r / 17) << 8) | (Math.round(g / 17) << 4) | Math.round(b / 17)]
			if (data[i * 4 + 3] < 128) {
				clear[i] = 1
				holes++
				continue
			}
			const x = i % w
			if (x === 0 || x === w - 1 || i < w || i >= n - w) {
				const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
				if (!bins.has(key)) bins.set(key, [])
				bins.get(key).push(i)
			}
		}
		// Hintergrund ist die häufigste Farbe am Bildrand
		const top = [...bins.values()].sort((a, b) => b.length - a.length)[0] || []
		const bg = [0, 1, 2].map((k) => top.reduce((s, i) => s + colors[i * 3 + k], 0) / Math.max(1, top.length))
		let max = 0.01
		for (let i = 0; i < n; i++) max = Math.max(max, (diff[i] = clear[i] ? 0 : far(bg, colors.subarray(i * 3, i * 3 + 3))))
		// Schwelle nach Otsu: trennt die Abstände in zwei möglichst einheitliche Gruppen
		const hist = new Float64Array(64)
		for (let i = 0; i < n; i++) if (!clear[i]) hist[Math.min(63, Math.floor((diff[i] / max) * 64))]++
		let sum = 0
		let total = 0
		hist.forEach((v, k) => {
			sum += v * k
			total += v
		})
		let cut = 8
		let bv = -1
		for (let k = 0, w0 = 0, s0 = 0; k < 63; k++) {
			w0 += hist[k]
			s0 += hist[k] * k
			if (!w0 || w0 === total) continue
			const v = w0 * (total - w0) * (s0 / w0 - (sum - s0) / (total - w0)) ** 2
			if (v > bv) {
				bv = v
				cut = k + 1
			}
		}
		const limit = clamp((cut / 64) * max * 0.7, 0.05, 0.35)
		return (known = { id, w, h, n, light, type, clear, diff, limit, alpha: holes > n * 0.02, colors, masks: new Map() })
	}

	/** Hintergrund, also vom Bildrand aus erreichbar: 1. Eingeschlossene Flächen in derselben Farbe: 2. Motiv: 0. */
	function background(s, level) {
		if (!s.masks.has(level)) {
			const { w, h, n } = s
			const limit = s.limit * 2 ** ((50 - level) / 25)
			const out = new Uint8Array(n)
			for (let i = 0; i < n; i++) if (s.alpha ? s.clear[i] : s.diff[i] < limit) out[i] = 2
			const stack = []
			const visit = (i) => {
				if (out[i] === 2) {
					out[i] = 1
					stack.push(i)
				}
			}
			for (let x = 0; x < w; x++) {
				visit(x)
				visit(n - 1 - x)
			}
			for (let y = 0; y < h; y++) {
				visit(y * w)
				visit(y * w + w - 1)
			}
			while (stack.length) {
				const i = stack.pop()
				const x = i % w
				if (x) visit(i - 1)
				if (x < w - 1) visit(i + 1)
				if (i >= w) visit(i - w)
				if (i < n - w) visit(i + w)
			}
			if (s.masks.size > 8) s.masks.clear()
			s.masks.set(level, out)
		}
		return s.masks.get(level)
	}

	/** Schlägt nach dem Laden passende Einstellungen vor. */
	S2.photoAdvice = function (photo) {
		const s = study(photo)
		const { w, h, n } = s
		const box = [w, h, -1, -1]
		const mask = background(s, 50)
		let rim = 0
		let rimAll = 0
		const count = [0, 0, 0]
		const kinds = new Float64Array(6)
		const mean = [0, 0, 0]
		for (let i = 0; i < n; i++) {
			const x = i % w
			if (x === 0 || x === w - 1 || i < w || i >= n - w) {
				rimAll++
				if (mask[i] === 1) rim++
			}
			count[mask[i]]++
			if (mask[i]) continue
			const y = (i / w) | 0
			box[0] = Math.min(box[0], x)
			box[1] = Math.min(box[1], y)
			box[2] = Math.max(box[2], x)
			box[3] = Math.max(box[3], y)
			kinds[s.type[i]]++
			for (let k = 0; k < 3; k++) mean[k] += s.colors[i * 3 + k]
		}
		const motif = Math.max(1, count[0])
		for (let k = 0; k < 3; k++) mean[k] /= motif
		let vary = 0
		for (let i = 0; i < n; i++) if (!mask[i]) vary += far(s.colors.subarray(i * 3, i * 3 + 3), mean)
		const framed = s.alpha || rim > rimAll * 0.6
		const land = (kinds[MEADOW] + kinds[FOREST]) / motif
		const natural = land + kinds[WATER] / motif
		const lines = count[2] > count[0] * 2
		let pMode
		if (framed && count[0] > n * 0.01) pMode = !lines && vary / motif > 0.12 && land > 0.25 ? 'colors' : 'shape'
		else pMode = natural > 0.4 && land > 0.08 ? 'colors' : 'light'
		return { pMode, pBack: framed && pMode !== 'shape', pFill: lines, box: framed && box[2] > box[0] && box[3] > box[1] ? box : [0, 0, w - 1, h - 1], framed, snow: pMode === 'colors' && kinds[SNOW] > motif * 0.4 }
	}

	/**
	 * Geländefeld aus dem Bild. e hat dieselbe Bedeutung wie das Rauschfeld im Generator: bis cfg.sea Meer,
	 * die obersten cfg.mountain Prozent des Rests Gebirge. tone: 1 Wiese, 2 Wald, 3 Wüste, 4 Schnee, 0 ohne Vorgabe.
	 */
	S2.photoField = function (photo, cfg, g, sym, noise) {
		const p = { ...S2.PHOTO_DEFAULTS, ...photo }
		const s = study(p)
		const { w, h } = s
		const { n } = g
		const { pMode: mode } = p
		const mask = mode === 'shape' || p.pBack ? background(s, mode === 'shape' ? p.pLevel : 50) : null
		const loose = 1 - p.pTrust / 100
		const seaQ = cfg.sea / 100
		const mThr = 1 - cfg.mountain / 100
		const pThr = 1 - (cfg.mountain / 100) * (cfg.peak / 100)

		// Lage: 100 % zeigt das ganze Bild. Auf der Karte sind Zeilen nur 0,866 Felder hoch.
		const W = g.w
		const H = g.h * 0.866
		const scale = Math.min(W / w, H / h) * (p.pZoom / 100)
		const cx = w / 2 - (p.pX / 100) * (w / 2)
		const cy = h / 2 - (p.pY / 100) * (h / 2)
		const k = clamp(Math.ceil(1 / scale), 1, 4)
		/** Ruft cb für die Bildpunkte unter einem Feld auf, außerhalb des Bildes mit -1 oder dem nächsten Randpunkt. */
		const under = (i, stretch, cb) => {
			const y = (i / g.w) | 0
			const X = (i % g.w) + (y & 1) / 2
			for (let a = 0; a < k; a++)
				for (let b = 0; b < k; b++) {
					let u = Math.floor(cx + (X + (a + 0.5) / k - W / 2) / scale)
					let v = Math.floor(cy + ((y + (b + 0.5) / k) * 0.866 - H / 2) / scale)
					if (u < 0 || v < 0 || u >= w || v >= h) {
						if (!stretch) {
							cb(-1)
							continue
						}
						u = clamp(u, 0, w - 1)
						v = clamp(v, 0, h - 1)
					}
					cb(v * w + u)
				}
		}
		const soften = (f, times) => {
			for (let t = 0; t < times; t++) {
				const old = f.slice()
				for (let i = 0; i < n; i++) {
					let sum = old[i]
					for (let q = 0; q < 6; q++) sum += old[g.nb[i * 6 + q]]
					f[i] = sum / 7
				}
			}
		}
		const times = Math.round((1 - p.pDetail / 100) * 7)
		const e = new Float64Array(n)
		const tone = mode === 'shape' ? null : new Uint8Array(n)
		const share = 1 / (k * k)

		if (mode === 'shape') {
			const land = new Float32Array(n)
			const isLand = [1, 0, p.pFill ? 1 : 0].map((v) => (p.pInvert ? 1 - v : v))
			for (let i = 0; i < n; i++) under(i, false, (q) => (land[i] += isLand[q < 0 ? 1 : mask[q]] * share))
			soften(land, times)
			const on = (i) => land[i] + (noise[i] - 0.5) * loose * 0.9 > 0.5
			const wet = []
			for (let i = 0; i < n; i++) if (!on(i)) wet.push(i)
			const shore = g.bfs(wet, null, 14)
			// Gebirge liegt eher im Landesinneren
			const rank = S2.rank(Float64Array.from(noise, (v, i) => v + (shore[i] < 0 ? 0.3 : shore[i] * 0.02)), on)
			for (let i = 0; i < n; i++) e[i] = on(i) ? seaQ + (1 - seaQ) * Math.max(0.01, rank[i]) : seaQ - 0.1
		} else if (mode === 'light') {
			const v = new Float64Array(n)
			const out = new Float32Array(n)
			for (let i = 0; i < n; i++)
				under(i, !p.pBack, (q) => {
					if (q < 0 || (mask && mask[q] === 1)) out[i] += share
					v[i] += (q < 0 ? 0 : p.pInvert ? 1 - s.light[q] : s.light[q]) * share
				})
			soften(v, times)
			const on = (i) => out[i] < 0.5
			// Der kleine Rauschanteil verteilt einfarbige Flächen
			const order = S2.rank(Float64Array.from(v, (x, i) => x + noise[i] * 0.015), on)
			const rank = loose ? S2.rank(order.map((x, i) => x + (noise[i] - 0.5) * loose), on) : order
			for (let i = 0; i < n; i++) {
				e[i] = !on(i) ? seaQ - 0.1 : p.pBack ? seaQ + (1 - seaQ) * Math.max(0.01, rank[i]) : rank[i]
				tone[i] = (e[i] - seaQ) / (1 - seaQ) < mThr * 0.4 ? 2 : 1
			}
		} else {
			const score = Array.from({ length: 6 }, () => new Float32Array(n))
			for (let i = 0; i < n; i++) under(i, !p.pBack, (q) => (score[q < 0 || (mask && mask[q] === 1) ? WATER : s.type[q]][i] += share))
			for (const f of score) soften(f, times)
			for (let i = 0; i < n; i++) {
				let best = 0
				let bs = -1
				for (let c = 0; c < 6; c++) {
					// An den Grenzen zweier Arten entscheidet bei geringer Bildtreue der Zufall mit
					const v = score[c][i] && score[c][i] + (c & 1 ? noise[i] : 1 - noise[i]) * loose * 0.5
					if (v > bs) {
						bs = v
						best = c
					}
				}
				const white = best === SNOW && cfg.landscape === 2
				const l =
					best === WATER ? -0.1
					: best === ROCK ? mThr + (pThr - mThr) * (0.1 + noise[i] * 0.85)
					: best === SNOW && !white ? pThr + (1 - pThr) * 0.6
					: mThr * (0.3 + 0.65 * noise[i])
				e[i] = seaQ + (1 - seaQ) * l
				tone[i] = best === MEADOW ? 1 : best === FOREST ? 2 : best === DESERT ? 3 : white ? 4 : 0
			}
		}
		if (sym.order > 1)
			for (let i = 0; i < n; i++) {
				e[i] = e[sym.rep[i]]
				if (tone) tone[i] = tone[sym.rep[i]]
			}
		return { e, tone, trust: 1 - loose, mode }
	}
})()
})
S2_PARTS.at(-1)()
