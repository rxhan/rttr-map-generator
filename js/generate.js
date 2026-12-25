/* Kartengenerator: baut aus einer Konfiguration eine vollständige Karte. */
// Als Funktion abgelegt, damit js/jobs.js denselben Code im Worker ausführen kann.
S2_PARTS.push(function () {
'use strict'
;(() => {
	const { clamp, hash, noise, rank, KIND } = S2

	/** Passende Texturen je Höhenstufe und Landschaft. */
	S2.PALETTES = [
		{ sea: [5], coast: [4, 14], low: [0, 14], land: [8, 9, 10, 0], hill: [18], high: [1, 11, 12, 13], peak: [2] },
		{ sea: [5], coast: [4, 14], low: [0, 14], land: [8, 9, 10, 0], hill: [18], high: [1, 11, 12, 13], peak: [16] },
		{ sea: [5], coast: [4, 14], low: [14, 0], land: [8, 9, 10, 15], hill: [18], high: [1, 11, 12, 13], peak: [2] },
	]
	S2.LEVELS = {
		sea: 'Meer',
		coast: 'Küste',
		low: 'Tiefland',
		land: 'Land',
		hill: 'Bergfuß',
		high: 'Hochland',
		peak: 'Gipfel',
	}
	/** Welche Texturarten auf einer Stufe sinnvoll sind. */
	S2.LEVEL_KINDS = {
		sea: ['water', 'swamp', 'block'],
		coast: ['arid', 'meadow', 'swamp', 'alp'],
		low: ['meadow', 'arid', 'river'],
		land: ['meadow', 'arid', 'alp'],
		hill: ['alp', 'meadow', 'arid'],
		high: ['mine', 'alp'],
		peak: ['block', 'alp', 'arid', 'mine'],
	}

	S2.DEFAULTS = {
		target: 'rttr',
		seed: 1234,
		name: 'Neue Karte',
		author: 'S2 Kartengenerator',
		landscape: 0,
		width: 160,
		height: 160,
		players: 4,
		mode: 'elevation',
		symmetry: 'none',
		layout: 'auto',
		enemy: 0, // gewünschter Abstand zum nächsten Gegner, 0 = so weit wie möglich
		distance: 65,
		custom: [],
		oneLand: true,
		edge: 'wrap',
		// Gelände
		sea: 28,
		mountain: 18,
		peak: 8,
		feature: 40,
		rough: 35,
		relief: 34,
		steep: 3,
		flat: 50,
		coastVariety: 60,
		// Teilgebiete
		forest: 14,
		flowers: 8,
		desert: 0,
		swamp: 4,
		cold: 0,
		// Gewässer
		rivers: 3,
		riverType: 'deep',
		riverLakes: true,
		lakes: 2,
		// Bergbau
		access: 2,
		mountTrees: 0,
		mountRocks: 2,
		coal: 72, // je Eisenerz zwei (Schmelze, Schmiede) und je Gold eine (Münzprägerei)
		iron: 30,
		gold: 12,
		granite: 0,
		richness: 100,
		// Bewuchs
		trees: 45,
		groves: 80,
		rocks: 40,
		animals: 40,
		deco: 40,
		// Spielerbasiertes Gelände
		border: 'passes',
		contested: 'gold',
		// Fairness
		startKit: true,
		balance: true,
		// Seefahrt
		harbors: true,
		harborMax: 4,
		harborSpacing: 20,
		harborHq: 12,
		harborFirst: true,
		privateSeas: false,
		islands: 0,
		islandReward: 'gold',
		barrier: true,
		barrierRadius: 10,
		palette: null,
		// Geplante Spieldauer in Minuten, 0 = ohne Vorgabe
		duration: 0,
		level: 'pro',
		bumpy: 0, // Anteil des freien Landes, auf dem nur kleine und mittlere Gebäude passen
		classic: false, // Regeln vor Fassung 2 des Kartencodes, damit alte Codes dieselbe Karte ergeben
	}
	/** Standardwerte, auf die sich Kartencodes der Fassung 1 beziehen. Nicht ändern. */
	S2.OLD_DEFAULTS = { ...S2.DEFAULTS, riverType: 'shallow', coal: 40, iron: 30, gold: 12, granite: 18, richness: 75, rocks: 40, animals: 40, classic: true }

	const SEA = 0
	const LAND = 1
	const MOUNT = 2
	const PEAK = 3
	const LEVEL = 10 // Höhe des Meeresspiegels
	const MIN = { coal: 0x40, iron: 0x48, gold: 0x50, granite: 0x58 }
	S2.MINERALS = MIN

	S2.normalize = function (input) {
		const c = { ...S2.DEFAULTS, ...input }
		const s2 = c.target !== 'rttr'
		const max = s2 ? 256 : 512
		c.width = clamp(Math.round(c.width / 8) * 8, 48, max)
		c.height = clamp(Math.round(c.height / 8) * 8, 48, max)
		c.players = clamp(c.players | 0, 1, s2 ? 7 : 8)
		if (!S2.SYMMETRIES[c.symmetry]) c.symmetry = 'none'
		if (S2.SYMMETRIES[c.symmetry].torus) {
			if (s2) c.symmetry = 'm4'
			else c.edge = 'wrap'
		}
		if (s2 && c.edge === 'wrap') c.edge = 'sea' // das Original kann nicht über den Kartenrand bauen
		if (S2.SYMMETRIES[c.symmetry].hex && c.edge === 'wrap') c.edge = 'sea'
		c.landscape = clamp(c.landscape | 0, 0, 2)
		if (!Object.hasOwn(S2.LEVELS_OF_PLAY, c.level)) c.level = 'pro'
		if (c.duration) {
			c.duration = clamp(Math.round(c.duration), 30, 360)
		}
		c.seed = c.seed >>> 0
		if (!c.harbors) c.privateSeas = false // ohne Häfen wäre die Insel darin unerreichbar
		// Im Farbmodus bestimmt allein das Bild, was Meer und Gebirge ist. Die Werte sind dann nur Rechengrößen.
		if (c.photo && c.photo.pMode === 'colors') Object.assign(c, { sea: 30, mountain: 25, peak: 20 })
		const base = S2.PALETTES[c.landscape]
		const pal = {}
		for (const k in base) {
			const list = (c.palette?.[k] || []).filter((t) => S2.TEX[t] && (S2.TEX[t].rttr || c.target === 's2'))
			pal[k] = list.length ? list : base[k]
		}
		c.pal = pal
		return c
	}

	/** Dichte von Steinen und Tieren: bis 40 % wie bisher, darüber steigt sie steiler bis auf das top-Fache. */
	const density = (cfg, k, top) => (cfg.classic || cfg[k] <= 40 ? cfg[k] / 100 : 0.4 + ((cfg[k] - 40) / 60) * (top - 0.4))

	/** Sortiert nach einem Schlüssel, der je Eintrag nur einmal berechnet wird. */
	const sortBy = (list, key) => {
		const keyed = list.map((v) => ({ v, k: key(v) }))
		keyed.sort((a, b) => a.k - b.k)
		return keyed.map((x) => x.v)
	}

	/* ---------- Startplätze ---------- */

	function seamDistance(g, sym, cfg, i) {
		if (sym.hex) return sym.radius - g.dist(sym.center, i)
		if (cfg.edge === 'wrap') return 1e6
		const X = g.dblX(i)
		const y = g.dblY(i)
		return Math.min(Math.min(X, 2 * g.w - X) / 2, Math.min(y, g.h - y))
	}

	function placePlayers(ctx) {
		const { g, sym, cfg, warn, e, photo } = ctx
		const p = cfg.players
		const rnd = S2.rng(cfg.seed ^ 0x51ab)
		const margin = Math.min(15, Math.min(g.w, g.h) * 0.14)
		const free = (i) => seamDistance(g, sym, cfg, i) >= margin
		const minPair = (a, b) => {
			let m = 1e9
			for (let x = 0; x < a.length; x++) {
				for (let y = x + 1; y < a.length; y++) m = Math.min(m, g.dist(a[x], a[y]))
				for (const q of b) m = Math.min(m, g.dist(a[x], q))
			}
			return m
		}
		// Anteil brauchbaren Landes im Umkreis, an 60 Stichproben gemessen: Startplätze gehören nicht ins Meer
		const shares = new Map()
		const share = (i) => {
			if (!shares.has(i)) {
				let s = 0
				for (const [r, k] of [[8, 12], [17, 20], [26, 28]])
					for (let a = 0; a < k; a++) {
						const j = g.polar(i, (2 * Math.PI * a) / k, r)
						if (sym.inside[j] && e[j] > cfg.sea / 100) s += photo?.tone?.[j] === 3 ? 0.3 : e[j] > 1 - (cfg.mountain / 100) * (1 - cfg.sea / 100) ? (photo ? 0.2 : 0.5) : 1
					}
				shares.set(i, s / 60)
			}
			return shares.get(i)
		}
		const penalty = (i) => Math.max(0, 0.8 - share(i)) * 70 + (photo && e[i] <= cfg.sea / 100 ? 60 : 0)
		const aim = p < 2 ? 0 : ctx.aim ?? (cfg.layout === 'auto' ? cfg.enemy : 0)
		/** Wie gut alle Spieler den Wunschabstand treffen; auch der zweitnächste Gegner soll ähnlich weit weg sein. */
		const hits = (list) => {
			let off = 0
			let lo = 1e9
			let hi = 0
			for (const a of list) {
				const d = list.filter((b) => b !== a).map((b) => g.dist(a, b)).sort((x, y) => x - y)
				off += Math.abs(d[0] - aim)
				const second = d[1] ?? d[0]
				lo = Math.min(lo, second)
				hi = Math.max(hi, second)
			}
			return 1e6 - off - (hi - lo) * 0.3
		}
		const spread = (fixed) => {
			let best = null
			let bestScore = -1e9
			for (let run = 0; run < (aim ? 40 : 14); run++) {
				const list = [...fixed]
				let ok = true
				while (list.length < p && ok) {
					const need = Math.min(sym.order, p - list.length)
					let pick = null
					let ps = -1e9
					for (let t = 0; t < (photo ? 400 : 160); t++) {
						const i = (rnd() * g.n) | 0
						if (!free(i)) continue
						let o = sym.images(i)
						if (o.length < sym.order) continue
						if (need < o.length) o = thin(o, need)
						// Bei einem einzelnen Platz zählt sonst nur der Zufall
						const near = Math.min(minPair(o, list), 1e6)
						const s = (aim && near < 1e6 ? 1e6 - Math.abs(near - aim) : near) + rnd() * 2 - penalty(i)
						if (s > ps) {
							ps = s
							pick = o
						}
					}
					if (!pick) ok = false
					else list.push(...pick)
				}
				if (!ok) continue
				const use = list.map(share)
				const s = (aim ? hits(list) : minPair(list, [])) - Math.max(...list.map(penalty)) - (Math.max(...use) - Math.min(...use)) * 30
				if (s > bestScore) {
					bestScore = s
					best = list
				}
			}
			return best
		}
		// Wählt aus einem Orbit m möglichst weit entfernte Plätze.
		const thin = (o, m) => {
			let best = o.slice(0, m)
			let bs = -1
			for (let mask = 0; mask < 1 << o.length; mask++) {
				const sub = o.filter((_, k) => mask & (1 << k))
				if (sub.length !== m) continue
				const s = m === 1 ? 0 : minPair(sub, [])
				if (s > bs) {
					bs = s
					best = sub
				}
			}
			return best
		}
		if (sym.order > 1 && p % sym.order) {
			warn('warn', `${p} Spieler lassen sich nicht gleichmäßig auf eine ${sym.order}-fache Symmetrie verteilen. Nicht alle Startplätze sind gleichwertig.`)
		}
		let list = null
		if (cfg.layout === 'custom') {
			list = []
			for (const [x, y] of cfg.custom) {
				const i = g.at(x, y)
				const o = sym.images(i).filter((j) => list.every((q) => g.dist(q, j) >= 12))
				for (const j of o) if (list.length < p) list.push(j)
			}
			if (list.length < p) list = spread(list)
		} else if (cfg.layout !== 'auto' && sym.order === 1) {
			list = layoutPoints(cfg, p).map(([fx, fy]) => {
				const y = Math.round(fy * g.h)
				let i = g.at(Math.round(fx * g.w - (y & 1) / 2), y)
				if (!free(i)) {
					let bd = 1e9
					let bi = i
					for (let j = 0; j < g.n; j++) {
						const d = g.dist(i, j)
						if (d < bd && free(j)) {
							bd = d
							bi = j
						}
					}
					i = bi
				}
				return i
			})
		} else list = spread([])
		if (!list) throw new Error('Für so viele Spieler ist die Karte zu klein.')
		const m = p > 1 ? minPair(list, []) : 99
		if (m < 20) warn('error', `Zwei Startplätze liegen nur ${m} Felder auseinander, ihre Gebiete würden sich überschneiden. Größere Karte oder weniger Spieler wählen.`)
		else if (m < 30) warn('warn', `Geringster Abstand zweier Spieler: ${m} Felder. Das wird sehr eng.`)
		if (aim && ctx.aim === undefined) {
			const d = list.map((a) => Math.min(...list.filter((b) => b !== a).map((b) => g.dist(a, b))))
			const lo = Math.min(...d)
			const hi = Math.max(...d)
			if (lo < aim * 0.88 || hi > aim * 1.12) warn('info', `Der Gegnerabstand von ${aim} Feldern ist hier nicht genau möglich, erreicht werden ${lo === hi ? lo : `${lo} bis ${hi}`}.`)
		}
		if (cfg.layout !== 'custom') {
			const c = sym.center
			const ang = (i) => {
				const [u, v] = g.delta(c, i)
				return Math.atan2(v * 0.866, u / 2)
			}
			list.sort((a, b) => ang(a) - ang(b))
		}
		return list
	}

	/** Regelmäßige Anordnungen als Anteil von Breite und Höhe. */
	function layoutPoints(cfg, p) {
		const r = (cfg.distance / 100) * 0.5
		// kürzere Kante bestimmt den Radius, damit Kreise rund bleiben
		const hw = cfg.width
		const hh = cfg.height * 0.866
		const s = Math.min(hw, hh)
		const rx = (r * s) / hw
		const ry = (r * s) / hh
		const ring = (n, off = -Math.PI / 2) =>
			Array.from({ length: n }, (_, k) => {
				const a = off + (2 * Math.PI * k) / n
				return [0.5 + rx * Math.cos(a), 0.5 + ry * Math.sin(a)]
			})
		const along = (pts, n) => {
			const seg = pts.map((a, k) => {
				const b = pts[(k + 1) % pts.length]
				return { a, b, l: Math.hypot((b[0] - a[0]) * hw, (b[1] - a[1]) * hh) }
			})
			const total = seg.reduce((x, y) => x + y.l, 0)
			return Array.from({ length: n }, (_, k) => {
				let t = (k / n) * total
				let q = 0
				while (q < seg.length - 1 && t > seg[q].l) t -= seg[q++].l
				const f = t / seg[q].l
				const { a, b } = seg[q]
				return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
			})
		}
		if (p === 1) return [[0.5, 0.5]]
		switch (cfg.layout) {
			case 'hex':
				if (p === 5 || p === 7) return [[0.5, 0.5], ...ring(p - 1, 0)]
				return ring(p, 0)
			case 'rect': {
				return along([[0.5 - r, 0.5 - r], [0.5 + r, 0.5 - r], [0.5 + r, 0.5 + r], [0.5 - r, 0.5 + r]], p)
			}
			case 'triangle':
				return along(ring(3), p)
			case 'line':
				return Array.from({ length: p }, (_, k) => {
					const span = Math.min(2 * r, 1 - 1 / p)
					const t = 0.5 - span / 2 + (span * k) / (p - 1)
					return hw >= hh ? [t, 0.5] : [0.5, t]
				})
			default:
				return ring(p)
		}
	}

	/* ---------- Hauptablauf ---------- */

	S2.generate = function (input) {
		const cfg = S2.normalize(input)
		const plan = S2.planOf(cfg)
		return plan ? planned(cfg, plan) : build(cfg)
	}

	/** Passt Gegnerabstand und Gebirge an, bis die Karte zur geplanten Spieldauer passt. */
	function planned(cfg, plan) {
		const fixed = cfg.photo?.pMode === 'colors' // dort bestimmt das Bild die Berge
		const least = fixed ? 0 : S2.planMountain(plan, cfg)
		let mountain = Math.max(cfg.mountain, least)
		const solo = cfg.players < 2
		// Mit Symmetrie verteilt der Generator die Plätze immer selbst, feste Anordnungen lassen sich nur stauchen
		const auto = cfg.layout === 'auto' || (cfg.symmetry !== 'none' && cfg.layout !== 'custom')
		let aim = S2.planDistance(plan)
		let distance = cfg.distance
		let link = false
		let gate = !solo && auto
		let bestAim = aim
		let bestOff = Infinity
		let best = null
		for (let t = 0; t < 10; t++) {
			const r = build({ ...cfg, mountain, distance }, { plan, aim: auto ? aim : undefined, link, gate })
			if (r.gated) {
				// Zu weit entfernt wiegt schwerer als zu nah
				const off = r.far > plan.goal ? r.far / plan.goal : 1 + (plan.goal / r.far - 1) * 0.4
				if (off < bestOff) {
					bestOff = off
					bestAim = aim
				}
				const full = r.gap < aim * 0.9 && r.far <= plan.goal // mehr Abstand gibt die Karte nicht her
				if (off < 1.12 || (full && !r.split) || t >= 5) {
					gate = false
					aim = bestAim
				} else if (r.split) {
					// Inseln: Der Abstand spielt kaum eine Rolle, solange das Schiff rechtzeitig ankommt
					if (r.far <= plan.limit) gate = false
					else if (r.far === Infinity && t < 2 && S2.seaContact(plan) <= plan.minutes) aim = Math.max(24, Math.round(aim * 0.88))
					else {
						link = true
						bestOff = Infinity
						aim = S2.planDistance(plan)
					}
				} else if (r.far === Infinity) link = true
				else aim = Math.max(24, Math.round(aim * clamp(plan.goal / r.far, 0.6, 1.35)))
				continue
			}
			const rank = (r.plan.met ? 1 : 0) + r.plan.cover
			if (!best || rank > best.rank) best = { r, rank }
			if (!r.plan.met && !solo) {
				const f = r.far === Infinity ? (link ? 0.8 : 1) : clamp((plan.limit / r.far) * 0.93, 0.5, 0.95)
				link = true
				aim = Math.max(24, Math.round(aim * f))
				distance = Math.max(12, distance * f)
			} else if (!r.plan.enough && !fixed && mountain < 45) mountain = Math.min(45, Math.ceil(mountain * 1.35))
			else break
		}
		const { r } = best
		const say = (level, text) => r.warnings.push({ level, text })
		if (!r.plan.met) say('warn', `Nicht alle Spieler treffen in ${plan.minutes} Minuten auf einen Gegner. Eine kleinere Karte, weniger Meer oder automatisch verteilte Startplätze helfen.`)
		if (!r.plan.enough) {
			const names = { stone: 'Steine', coal: 'Kohle', iron: 'Eisenerz', gold: 'Gold' }
			const short = r.plan.kinds.map((k) => [names[k], Math.min(...r.plan.players.map((p) => p.lasts[k]))]).filter(([, m]) => m < plan.minutes)
			say('warn', `Rohstoffe reichen nicht für alle Spieler bis zum Ende: ${short.map(([k, m]) => `${k} etwa ${m} Minuten`).join(', ')}. Eine größere Karte oder mehr Gebirge schafft Platz.`)
		}
		if (r.linked && !cfg.oneLand) {
			const first = S2.seaContact(plan)
			say('info', first > plan.minutes
				? `Per Schiff trifft man sich frühestens nach etwa ${first} Minuten. Für ${plan.minutes} Minuten wurden die Spieler daher über Land verbunden.`
				: 'Nicht jede Insel ließ sich rechtzeitig per Schiff erreichen, Spieler wurden daher über Land verbunden.')
		}
		if (r.cfg.mountain > cfg.mountain) say('info', `Gebirge für den Erzbedarf auf ${r.cfg.mountain} % des Landes erhöht.`)
		return r
	}

	function build(cfg, wish) {
		const map = new S2.GameMap(cfg.width, cfg.height)
		const g = map.g
		const n = g.n
		const sym = S2.symmetry(cfg.width, cfg.height, cfg.symmetry)
		const warnings = []
		const warn = (level, text) => warnings.push({ level, text })
		const rep = sym.rep
		/** Zufallswert je Knoten, für symmetrische Knoten identisch. */
		const R = (salt, i) => hash(cfg.seed, salt, rep[i])
		const field = (salt, feature, oct = 3) => noise(g, sym, cfg.seed, salt, feature, oct)
		const ranked = (salt, feature, oct) => S2.rankedNoise(g.w, g.h, cfg.symmetry, cfg.seed, salt, feature, oct, 0.5)
		const sync = (a) => {
			if (sym.order > 1) for (let i = 0; i < n; i++) a[i] = a[rep[i]]
		}
		const plain = S2.rankedNoise(g.w, g.h, cfg.symmetry, cfg.seed, 1, cfg.feature, 5, 0.32 + cfg.rough / 250)
		const photo = cfg.photo ? S2.photoField(cfg.photo, cfg, g, sym, plain) : null
		const tone = photo?.tone
		const e = photo ? photo.e : plain
		const ctx = { cfg, g, sym, warn, e, photo, aim: wish?.aim }
		map.name = cfg.name
		map.author = cfg.author
		map.landscape = cfg.landscape

		const hq = placePlayers(ctx)
		const hqReps = [...new Set(hq.map((i) => rep[i]))].map((r) => hq.find((i) => rep[i] === r))
		// Unbesetzte Bildpunkte einer Symmetrie werden wie Startplätze geformt, sonst wäre die Karte nicht symmetrisch
		const sites = [...hq, ...new Set(hqReps.flatMap((q) => sym.images(q)).filter((i) => !hq.includes(i)))]
		const seam = new Float64Array(n)
		for (let i = 0; i < n; i++) seam[i] = seamDistance(g, sym, cfg, i)
		const inside = sym.inside

		// Abstand zum nächsten und zweitnächsten Spieler (Luftlinie)
		const d1 = new Int32Array(n).fill(9999)
		const d2 = new Int32Array(n).fill(9999)
		const near = new Int8Array(n).fill(-1)
		const near2 = new Int8Array(n).fill(-1)
		sites.forEach((q, p) => {
			for (let i = 0; i < n; i++) {
				const d = g.dist(q, i)
				if (d < d1[i]) {
					d2[i] = d1[i]
					near2[i] = near[i]
					d1[i] = d
					near[i] = p
				} else if (d < d2[i]) {
					d2[i] = d
					near2[i] = p
				}
			}
		})

		/* 1. Grundform: Rauschen, danach exakte Flächenanteile über den Rang */
		const wob = ranked(2, 9, 2) // unregelmäßige Ränder für alle gesetzten Formen
		const seaQ = cfg.sea / 100
		const mThr = 1 - cfg.mountain / 100
		const pThr = 1 - (cfg.mountain / 100) * (cfg.peak / 100)
		const kind = new Uint8Array(n)
		const alt = new Float64Array(n)
		const forced = new Uint8Array(n) // 1 = bewusst gesetzte Fläche, nicht mehr verändern
		const mineral = new Uint8Array(n) // vorgegebenes Erz
		const wood = new Uint8Array(n) // garantierter Wald
		const rockAt = []
		const upper = Math.max(0.001, 1 - mThr)
		// Zum Ausgleich ungleicher Startplätze wird ein größerer Umkreis ähnlich geformt
		const reach = photo ? 30 - 18 * photo.trust : cfg.balance && hqReps.length > 1 ? 30 : 22
		for (let i = 0; i < n; i++) {
			let l = (e[i] - seaQ) / (1 - seaQ)
			// Startgebiete zum bebaubaren Mittelland hin ziehen
			const w = clamp((reach - d1[i] + (wob[i] - 0.5) * 8) / 10, 0, 1)
			if (w) l = l * (1 - w) + Math.min(0.3, mThr * 0.5) * w
			kind[i] = l < 0 ? SEA : l <= mThr ? LAND : l <= pThr ? MOUNT : PEAK
			alt[i] =
				kind[i] === SEA
					? LEVEL
					: LEVEL + 1 + cfg.relief * (l <= mThr ? (0.3 * l) / mThr : 0.3 + 0.7 * ((l - mThr) / upper) ** 0.8)
		}

		/* 2. Kartenrand */
		const edgeKind = new Uint8Array(n)
		for (let i = 0; i < n; i++) {
			const s = inside[i] ? seam[i] : -1
			if (s > 1e5) continue
			const wide = 3 + wob[i] * 5
			if (s <= 1) edgeKind[i] = 1 // unpassierbar
			if (cfg.edge === 'mountain') {
				if (s < wide) {
					kind[i] = s < 2.5 ? PEAK : MOUNT
					alt[i] = Math.max(alt[i], LEVEL + 14 - s)
				}
			} else if (s < wide) {
				kind[i] = SEA
				alt[i] = LEVEL
			}
		}

		/**
		 * Unregelmäßiger Umriss um c: Abstand je Knoten, verzerrt durch Streckung und Ausbuchtungen.
		 * Die Fläche entspricht etwa der eines Kreises mit gleichem Radius.
		 */
		const outline = (c, salt, strength = 1) => {
			const r = (k) => R(salt * 100 + k, c)
			const turn = r(1) * Math.PI
			const long = 1 + r(2) * 0.55 * strength
			const waves = [2, 3, 5].map((f, k) => ({ f, a: ((0.1 + r(3 + k) * 0.2) * strength) / (k + 1), t: r(6 + k) * 2 * Math.PI }))
			const co = Math.cos(turn)
			const si = Math.sin(turn)
			return (j) => {
				const [u, v] = g.delta(c, j)
				const x = u / 2
				const y = v * 0.866
				const a = (x * co + y * si) / long
				const b = (y * co - x * si) * long
				const w = Math.atan2(b, a)
				let m = 1
				for (const q of waves) m += q.a * Math.sin(q.f * w + q.t)
				return Math.hypot(a, b) / m
			}
		}
		/** Setzt eine Form um f und alle symmetrischen Bildpunkte. */
		const stamp = (f, r, cb) => {
			const shape = outline(f, 70, 0.55)
			g.disk(f, r + 4, (j) => {
				const dd = shape(j) - (wob[j] - 0.5) * 2
				if (dd > r || !inside[j] || seam[j] < 4) return
				for (const k of sym.images(j)) cb(k, dd, j)
			})
		}
		const mountain = (f, r, pick, high = 14) =>
			stamp(f, r, (k, d, j) => {
				kind[k] = MOUNT
				alt[k] = Math.max(kind[k] === SEA ? LEVEL : alt[k] * 0.6, LEVEL + 4 + high * (1 - d / (r + 1)))
				forced[k] = 1
				mineral[k] = pick(j, d)
			})

		/* 3. Spielerbasiertes Gelände: Grenzen zwischen den Startgebieten */
		if (cfg.mode === 'players' && sites.length > 1) {
			const pair = new Map()
			const span = (a, b) => {
				const key = a * 64 + b
				if (!pair.has(key)) pair.set(key, g.dist(sites[a], sites[b]))
				return pair.get(key)
			}
			if (cfg.border !== 'open')
				for (let i = 0; i < n; i++) {
					if (!inside[i] || d1[i] < 11 || near2[i] < 0) continue
					const edge = (d2[i] - d1[i]) / 2
					if (edge > 5) continue
					// Durchgang auf der direkten Verbindung zweier Nachbarn
					const gap = d1[i] + d2[i] <= span(near[i], near2[i]) + 2
					const e2 = edge + (wob[i] - 0.5) * 2
					if (gap && cfg.border === 'passes') {
						kind[i] = LAND
						alt[i] = LEVEL + 5
						forced[i] = 1
					} else if (cfg.border === 'water') {
						if (e2 < 4) {
							kind[i] = SEA
							alt[i] = LEVEL
							forced[i] = 1
						}
					} else if (e2 < 4.5) {
						// Kern lückenlos unpassierbar, daher ohne Zufallsanteil
						const core = edge <= 1
						kind[i] = core ? PEAK : MOUNT
						alt[i] = LEVEL + 8 + (4.5 - Math.abs(edge)) * 3
						forced[i] = core ? 2 : 1
					}
				}
			if (cfg.contested !== 'none') {
				// umkämpfte Vorkommen an den Punkten, die von mehreren Spielern gleich weit entfernt sind
				const spots = []
				const cand = []
				for (let i = 0; i < n; i++)
					if (i === rep[i] && inside[i] && seam[i] > 10 && d2[i] - d1[i] <= 2 && d1[i] > 16) cand.push(i)
				cand.sort((a, b) => d1[b] - d1[a] || R(3, a) - R(3, b))
				const want = Math.max(1, Math.round(hq.length / 2))
				for (const i of cand) {
					if (spots.length >= want) break
					const o = sym.images(i)
					if (o.some((a) => spots.some((b) => g.dist(a, b) < 18))) continue
					spots.push(...o)
					mountain(i, 5, (j) => (cfg.contested === 'gold' || R(4, j) < 0.4 ? MIN.gold : R(5, j) < 0.5 ? MIN.iron : MIN.coal))
				}
				if (!spots.length) warn('info', 'Kein Platz für umkämpfte Vorkommen zwischen den Spielern.')
			}
		}

		/* 4. Garantierte Startrohstoffe: für jeden Spieler dieselbe Ausstattung */
		if (cfg.startKit) {
			// Zehntel des Startbergs für Kohle und Eisen nach den Bergbau-Reglern, von jedem Erz mindestens eines
			const ores = ['coal', 'iron', 'gold'].map((k) => cfg[k])
			const oreSum = ores.reduce((a, b) => a + b, 0)
			const [kitCoal, kitIron] = cfg.classic || !oreSum ? [5, 4] : ((part) => part.map((v) => (v * 10) / part.reduce((a, b) => a + b, 0)))(ores.map((v) => Math.max(v / oreSum, 0.1)))
			for (const q of hqReps) {
				let best = null
				let bs = -1e9
				for (let t = 0; t < 36; t++) {
					const a = ((t + R(6, q)) / 36) * 2 * Math.PI
					const f = g.polar(q, a, 20)
					const o = sym.images(f)
					if (!inside[f] || seam[f] < 11 || (sym.order > 1 && o.length < sym.order)) continue
					let s = R(7, f + t) * 4
					for (const r of sites) if (r !== q) s += Math.min(0, g.dist(r, f) - 26) * 2
					for (const b of o) if (b !== f) s += Math.min(0, g.dist(b, f) - 17) * 4
					if (forced[f]) s -= 20
					// Mit Bildvorlage möglichst dort, wo ohnehin Gebirge ist
					if (photo) s += kind[f] >= MOUNT ? 14 : kind[f] === SEA ? -14 : 0
					if (s > bs) {
						bs = s
						best = { a, f }
					}
				}
				if (!best) {
					warn('warn', 'Ein Startgebiet hat keinen Platz für garantierte Rohstoffe.')
					continue
				}
				const X0 = g.dblX(best.f)
				mountain(best.f, 7, (j) => {
					const [u, v] = g.delta(best.f, j)
					const s = mod6((Math.atan2(v, u / 2) / (2 * Math.PI)) * 10 + (X0 & 1))
					// Kein Granit: Steine liefert das Steinfeld neben dem Startplatz
					return s < kitCoal ? MIN.coal : s < kitCoal + kitIron ? MIN.iron : MIN.gold
				})
				const w = g.polar(q, best.a + 2.1, 12)
				g.disk(w, 5, (j, d) => {
					if (inside[j] && d - wob[j] * 2 < 4) for (const k of sym.images(j)) if (d1[k] > 5) wood[k] = 1
				})
				const s = g.polar(q, best.a - 1.7, 11)
				if (inside[s]) rockAt.push([s, 3, 1])
				const lake = g.polar(q, best.a + 3.4, 15)
				if (inside[lake] && seam[lake] > 5)
					stamp(lake, 3, (k) => {
						if (d1[k] < 10 || forced[k]) return
						kind[k] = SEA
						forced[k] = 1
					})
				// Land rund um das Startgebiet sichern
				g.disk(q, 13, (j) => {
					for (const k of sym.images(j))
						if (inside[k] && seam[k] > 3 && !forced[k] && kind[k] !== LAND && d1[k] < 14) {
							kind[k] = LAND
							alt[k] = LEVEL + 5
						}
				})
			}
		}

		/* 5. Eigene Binnenmeere mit Belohnungsinsel, erreichbar nur aus dem eigenen Startgebiet */
		const privateSea = []
		if (cfg.privateSeas) {
			const RS = 13
			for (const q of hqReps) {
				let best = -1
				let bs = 0
				for (let t = 0; t < 48; t++) {
					const f = g.polar(q, (t / 48) * 2 * Math.PI, RS + 15 + (t % 3) * 2)
					const o = sym.images(f)
					if (!inside[f] || seam[f] < RS + 5 || (sym.order > 1 && o.length < sym.order)) continue
					let gap = 1e9
					for (const r of sites) if (r !== q) gap = Math.min(gap, g.dist(r, f) - RS - 12)
					for (const b of o) if (b !== f) gap = Math.min(gap, g.dist(b, f) - 2 * RS - 6)
					for (const b of privateSea) gap = Math.min(gap, g.dist(b.f, f) - 2 * RS - 6)
					let hit = 0
					g.disk(f, 5, (j) => (hit += mineral[j] ? 1 : 0))
					const s = Math.min(gap, 60) - hit * 0.2 + R(8, f)
					if (gap >= 0 && s > bs) {
						bs = s
						best = f
					}
				}
				if (best < 0) {
					warn('warn', 'Für ein eigenes Binnenmeer ist die Karte je Spieler zu klein.')
					continue
				}
				for (const f of sym.images(best)) privateSea.push({ f })
				const isle = outline(best, 72, 0.8)
				g.disk(best, RS + 4, (j, d) => {
					for (const k of sym.images(j)) {
						if (!inside[k] || (mineral[k] && d > RS - 1)) continue
						const edge = RS - wob[k] * 1.5
						mineral[k] = 0
						wood[k] = 0
						forced[k] = 1
						if (isle(j) - wob[k] <= 6.2 && d <= 9) {
							const reward = cfg.islandReward !== 'farm' && d <= 2
							kind[k] = reward ? MOUNT : LAND
							alt[k] = LEVEL + 2 + (reward ? 3 - d : 0)
							if (reward) mineral[k] = cfg.islandReward === 'gold' || d < 2 ? MIN.gold : MIN.iron
							forced[k] = 3
						} else if (d <= edge) {
							kind[k] = SEA
							alt[k] = LEVEL
						} else {
							kind[k] = LAND
							alt[k] = LEVEL + 2
							forced[k] = 3
						}
					}
				})
			}
		}

		/* 6. Belohnungsinseln im offenen Meer */
		if (cfg.islands > 0) {
			const landD = g.bfs([...Array(n).keys()].filter((i) => kind[i] !== SEA || !inside[i]))
			const cand = []
			for (let i = 0; i < n; i++) if (i === rep[i] && (landD[i] >= 11 || landD[i] < 0) && seam[i] > 11) cand.push(i)
			const sizes = new Map()
			cand.sort((a, b) => R(9, a) - R(9, b))
			const used = []
			for (const i of cand) {
				if (used.length >= cfg.islands) break
				const o = sym.images(i)
				// Größe wechselt, bleibt aber so klein, dass rundum Wasser für Schiffe frei ist
				const room = Math.min(landD[i] < 0 ? 99 : landD[i], seam[i]) - 4
				const size = Math.min(4.8 + R(73, i) * 3.4, room / 1.45)
				const gap = (b) => (size + sizes.get(b)) * 1.45 + 5
				if (o.some((a, x) => used.some((b) => g.dist(a, b) < gap(b)) || o.some((b, y) => y > x && g.dist(a, b) < size * 2.9 + 5))) continue
				used.push(...o)
				for (const a of o) sizes.set(a, size)
				const shape = outline(i, 74)
				// Der Berg sitzt nicht immer in der Mitte
				const top = g.polar(i, R(75, i) * 2 * Math.PI, R(76, i) * size * 0.35)
				g.disk(i, Math.ceil(size * 1.45) + 1, (j) => {
					const d = g.dist(top, j)
					if (shape(j) - (wob[j] - 0.5) * 1.6 > size && d > 2) return
					for (const k of sym.images(j)) {
						const reward = cfg.islandReward !== 'farm' && d <= 2
						kind[k] = reward ? MOUNT : LAND
						alt[k] = LEVEL + 2 + (reward ? 3 - d : 0)
						if (reward) mineral[k] = cfg.islandReward === 'gold' || d < 2 ? MIN.gold : MIN.iron
						forced[k] = 3
					}
				})
			}
			if (used.length < cfg.islands) warn('info', `Nur ${used.length} von ${cfg.islands} Belohnungsinseln fanden Platz. Mehr Meer schafft Raum.`)
		}

		// Startplätze selbst sind immer Land
		for (const q of sites)
			g.disk(q, 8, (j) => {
				if (kind[j] !== LAND && !(forced[j] && d1[j] > 6)) {
					kind[j] = LAND
					alt[j] = LEVEL + 5
				}
			})
		sync(kind)
		sync(alt)
		sync(mineral)
		sync(wood)
		sync(forced)

		/* 7. Kleinstflächen bereinigen */
		for (const [is, size, to] of [[(k) => k === SEA, 10, LAND], [(k) => k !== SEA, 14, SEA]]) {
			const c = g.components((i) => is(kind[i]))
			for (let i = 0; i < n; i++)
				if (c.id[i] >= 0 && c.list[c.id[i]].size < size && !forced[i]) {
					kind[i] = to
					alt[i] = to === SEA ? LEVEL : LEVEL + 2
				}
		}

		/* 8. Landverbindung zwischen den Spielern */
		const blocksOnPurpose = cfg.mode === 'players' && (cfg.border === 'blocked' || cfg.border === 'water')
		if (cfg.oneLand && hq.length > 1 && !blocksOnPurpose) {
			for (let p = 1; p < hq.length; p++) {
				const { prev, end } = g.dijkstra(
					[hq[0]],
					(j) => (edgeKind[j] || !inside[j] ? 1e5 : kind[j] === SEA ? 9 : kind[j] === PEAK ? 7 : 1) + (forced[j] === 3 ? 30 : 0),
					(i) => i === hq[p]
				)
				for (let i = end; i >= 0; i = prev[i])
					if (kind[i] === SEA || kind[i] === PEAK)
						g.disk(i, 2, (j) => {
							for (const k of sym.images(j)) {
								if (!inside[k] || edgeKind[k]) continue
								if (kind[k] === SEA) {
									kind[k] = LAND
									alt[k] = LEVEL + 1
								} else if (kind[k] === PEAK) kind[k] = MOUNT
							}
						})
			}
		}

		/* Bebaubarer Korridor zum nächsten Gegner, wenn sich die Spieler sonst nicht rechtzeitig träfen */
		const road = new Uint8Array(n)
		if (wish?.link && hq.length > 1)
			for (const q of hq) {
				const { prev, end } = g.dijkstra(
					[q],
					(j) => (edgeKind[j] || !inside[j] ? 1e5 : [6, 1, 3, 5][kind[j]]) + (forced[j] === 3 ? 30 : 0) + (mineral[j] ? 6 : 0),
					(i) => i !== q && hq.includes(i)
				)
				for (let i = end; i >= 0; i = prev[i])
					g.disk(i, 3, (j) => {
						for (const k of sym.images(j)) {
							if (!inside[k] || edgeKind[k] || d1[k] <= 6 || forced[k] === 3) continue
							if (kind[k] !== LAND) {
								alt[k] = LEVEL + (kind[k] === SEA ? 1 : 5)
								kind[k] = LAND
								mineral[k] = 0
							}
							forced[k] = 1
							road[k] = 1
						}
					})
			}

		sync(kind)
		sync(alt)

		/* 8b. Anlegeplätze: Jede Insel ohne Startplatz bekommt am Ufer ebenes Bauland für einen Hafen */
		const dock = new Uint8Array(n) // 1 = Bauplatz mit Nachbarn, 2 = Umgebung
		if (cfg.harbors) {
			const open = (i) => inside[i] && !edgeKind[i]
			const land = g.components((i) => kind[i] !== SEA && open(i))
			const water = g.components((i) => kind[i] === SEA && open(i))
			const home = new Set(sites.map((q) => land.id[q]))
			const widest = Math.max(150, ...water.list.map((c) => c.size))
			const nodes = land.list.map(() => [])
			for (let i = 0; i < n; i++) if (land.id[i] >= 0) nodes[land.id[i]].push(i)
			// Auf Inselkarten mit geplanter Dauer braucht auch jedes Startgebiet einen Hafen in der Nähe
			const shores = land.list.flatMap((c) =>
				!home.has(c.id) ? [{ c, base: false, list: nodes[c.id] }]
				: wish && home.size > 1 ? sites.flatMap((q, p) => (land.id[q] === c.id ? [{ c, base: true, list: nodes[c.id].filter((i) => near[i] === p) }] : []))
				: []
			)
			for (const { c, base, list } of shores) {
				if (c.size < 12 || list.some((i) => dock[i])) continue
				let best = -1
				let bs = 1e9
				for (const i of list) {
					let ok = true
					g.disk(i, 3, (j, d) => {
						if (!open(j) || (d < 3 && kind[j] !== SEA && land.id[j] !== c.id)) ok = false
					})
					if (!ok || (base && d1[i] < Math.max(12, cfg.harborHq + 2))) continue
					let s = (base ? d1[i] * 0.15 : 0) + R(77, i) * 0.8 + (mineral[i] ? 4 : 0)
					// Auf einer Spiegelachse genügt ein Platz, daneben lägen zwei zu dicht beisammen
					if (sym.images(i).some((j) => j !== i && land.id[j] === c.id && g.dist(i, j) < 8)) s += 9
					let sea = false
					for (let k = 0; k < 6; k++) {
						const j = g.nb[i * 6 + k]
						s += kind[j] === SEA ? 1.5 : (kind[j] !== LAND ? 1 : 0) + (mineral[j] ? 4 : 0)
						if (k === S2.TL) continue // über diesen Nachbarn sucht RTTR kein Meer
						for (let m = 0; m < 6; m++) {
							const w = g.nb[j * 6 + m]
							if (kind[w] === SEA && g.dist(w, i) === 2 && water.list[water.id[w]].size >= (base ? widest * 0.5 : 150)) sea = true
						}
					}
					if (sea && s < bs) {
						bs = s
						best = i
					}
				}
				if (best < 0) continue
				for (const q of sym.images(best))
					g.disk(q, 2, (j, d) => {
						if (d < 2) {
							kind[j] = LAND
							alt[j] = LEVEL + 1
							mineral[j] = 0
							wood[j] = 0
							forced[j] = Math.max(1, forced[j])
							dock[j] = 1
						} else if (kind[j] !== SEA && !dock[j]) {
							if (kind[j] === PEAK) kind[j] = MOUNT
							dock[j] = 2
						}
					})
			}
		}

		/* 9. Flüsse und Seen */
		const river = new Uint8Array(n) // 1 flach, 2 tief, 3 Furt
		const h = map.h
		// Ebenes Land für Bauernhöfe: Hügel im Bauland glätten, Gebirge bleibt
		const flat = cfg.flat / 100
		for (let k = Math.round(flat * 8); k > 0; k--) {
			const old = alt.slice()
			for (let i = 0; i < n; i++) {
				if (kind[i] !== LAND || forced[i]) continue
				let s = old[i]
				for (let q = 0; q < 6; q++) {
					const j = g.nb[i * 6 + q]
					s += kind[j] === SEA ? LEVEL + 1 : Math.min(old[j], old[i] + 1)
				}
				alt[i] = s / 7
			}
		}
		if (flat) sync(alt)
		for (let i = 0; i < n; i++) {
			const bump = kind[i] === SEA ? 0 : (R(10, i) - 0.5) * (cfg.rough / 40) * (kind[i] === LAND ? 1 - flat : 1)
			h[i] = clamp(Math.round(alt[i] + bump), 0, 60)
		}
		const makeLake = (c, r) => {
			let low = 255
			const nodes = []
			const shape = outline(c, 71)
			g.disk(c, Math.ceil(r * 1.5) + 1, (j) => {
				if (shape(j) - (wob[j] - 0.5) * 1.6 > r || d1[j] < 12 || !inside[j] || edgeKind[j] || forced[j] || dock[j] || road[j]) return
				nodes.push(j)
				low = Math.min(low, h[j])
			})
			for (const j of nodes)
				for (const k of sym.images(j)) {
					kind[k] = SEA
					h[k] = low
				}
			return nodes.length
		}
		const pickSpots = (count, gap, salt, ok) => {
			const cand = []
			for (let i = 0; i < n; i++) if (i === rep[i] && inside[i] && ok(i)) cand.push(i)
			const out = []
			let total = 0
			for (const i of count > 0 ? sortBy(cand, (i) => R(salt, i)) : []) {
				if (total >= count) break
				if (out.some((j) => g.dist(i, j) < gap)) continue
				out.push(i)
				total += sym.images(i).length
			}
			return out
		}
		for (const i of pickSpots(cfg.lakes, 24, 11, (i) => kind[i] === LAND && d1[i] > 17 && seam[i] > 8 && !forced[i])) makeLake(i, 3 + Math.floor(R(12, i) * 3))
		if (cfg.rivers > 0) {
			let mouths = [...Array(n).keys()].filter((i) => kind[i] === SEA && h[i] <= LEVEL)
			if (!mouths.length) {
				// Karte ohne Meer: Flüsse münden in einen See an der tiefsten Stelle
				let low = -1
				for (let i = 0; i < n; i++) if (d1[i] > 18 && inside[i] && !forced[i] && (low < 0 || h[i] < h[low])) low = i
				if (low >= 0) makeLake(low, 5)
				mouths = [...Array(n).keys()].filter((i) => kind[i] === SEA)
			}
			const bend = ranked(13, 7, 2)
			const { prev, d } = g.dijkstra(mouths, (j, i) => 1 + bend[j] ** 2 * 22 + Math.max(0, h[i] - h[j]) * 3 + (d1[j] < 9 ? 60 : 0) + (forced[j] ? 25 : 0))
			const sources = pickSpots(cfg.rivers, 20, 14, (i) => kind[i] !== SEA && d1[i] > 14 && d[i] > 45 && h[i] > LEVEL + cfg.relief * 0.22 && !forced[i])
			if (!sources.length) warn('info', 'Keine geeignete Quelle für einen Fluss gefunden. Mehr Gebirge oder größere Strukturen helfen.')
			for (const s of sources) {
				let level = 60
				let step = 0
				let lakes = 0
				for (let i = s; i >= 0 && kind[i] !== SEA; i = prev[i]) {
					level = Math.min(level, h[i])
					const ford = cfg.riverType === 'deep' && step % 14 >= 11
					for (const k of sym.images(i)) {
						river[k] = cfg.riverType === 'deep' ? (ford ? 3 : 2) : 1
						h[k] = level
						if (kind[k] === PEAK) kind[k] = MOUNT
					}
					if (cfg.riverLakes && step > 12 && step % 9 === 0 && lakes < 2 && R(15, i) < 0.3) lakes += makeLake(i, 2 + Math.floor(R(16, i) * 2)) ? 1 : 0
					step++
				}
			}
			// Seen können Flussabschnitte überdecken
			for (let i = 0; i < n; i++) if (kind[i] === SEA) river[i] = 0
		}
		for (let i = 0; i < n; i++) if (road[i] && river[i] === 2) river[i] = 3 // Furt
		sync(river)
		sync(h)
		sync(kind)

		/* 10. Höhen: Startplätze einebnen, Steigungen begrenzen */
		for (const q of sites) {
			let s = 0
			let c = 0
			g.disk(q, 4, (j) => {
				s += h[j]
				c++
			})
			const mean = Math.round(s / c)
			g.disk(q, 9, (j, d) => {
				if (kind[j] === SEA) return
				const w = clamp((d - 4) / 5, 0, 1)
				h[j] = Math.round(mean * (1 - w) + h[j] * w)
			})
		}
		sync(h)
		const bump = new Uint8Array(n) // kleine Buckel für eingeschränktes Bauland
		const limit = () => {
			// Fester Rand: Höhen außerhalb des Sechsecks dürfen nicht ins Spielfeld wirken
			if (sym.hex) for (let i = 0; i < n; i++) if (edgeKind[i] || !inside[i]) h[i] = LEVEL
			// Jeder abgesenkte Knoten wird erneut geprüft, das Ergebnis ist unabhängig von der Reihenfolge
			const q = Array.from({ length: n }, (_, i) => i)
			const queued = new Uint8Array(n).fill(1)
			while (q.length) {
				const i = q.pop()
				queued[i] = 0
				for (let k = 0; k < 6; k++) {
					const j = g.nb[i * 6 + k]
					const step = kind[j] === SEA ? 0 : kind[j] >= MOUNT ? cfg.steep : bump[j] ? 2 : Math.min(2, cfg.steep)
					if (h[j] > h[i] + step) {
						h[j] = h[i] + step
						if (!queued[j]) {
							queued[j] = 1
							q.push(j)
						}
					}
				}
			}
		}
		limit()

		/* 11. Küsten, Teilgebiete und Texturen */
		const px = new Uint8Array(n)
		const pr = new Uint8Array(n)
		const paint = (i, t, p) => {
			px[i] = t
			pr[i] = p
		}
		const patch = ranked(20, 13, 3)
		const pick = (list, i) => list[Math.min(list.length - 1, Math.floor(patch[i] * list.length))]
		const PRI = { meadow: 20, alp: 30, mine: 40, arid: 60, swamp: 70, river: 78, water: 80, block: 90 }
		const byKind = (i, t) => paint(i, t, PRI[KIND[t]])
		const seaDist = g.bfs([...Array(n).keys()].filter((i) => kind[i] === SEA), null, 9)
		const mountDist = g.bfs([...Array(n).keys()].filter((i) => kind[i] >= MOUNT), null, 4)
		const coastN = ranked(21, 16, 3)
		const vary = cfg.coastVariety / 100
		const cliffs = []
		const zoneN = {}
		;['forest', 'flowers', 'desert', 'swamp', 'cold'].forEach((z, k) => (zoneN[z] = cfg[z] && photo?.mode !== 'colors' && !(tone && z === 'forest') ? ranked(30 + k, 26, 3) : null))
		const inZone = (z, i, margin = 0) => zoneN[z] && zoneN[z][i] > 1 - cfg[z] / 100 + margin
		const zone = (map.zone = new Uint8Array(n)) // 1 Wald, 2 Blumen, 3 Wüste, 4 Sumpf, 5 kalt
		const blockTex = cfg.landscape === 1 ? 0x10 : 0x02
		for (let i = 0; i < n; i++) {
			if (!inside[i] || edgeKind[i]) {
				paint(i, cfg.edge === 'mountain' ? blockTex : 0x13, 90)
				continue
			}
			const k = kind[i]
			if (k === SEA) {
				byKind(i, h[i] < LEVEL + 1 ? pick(cfg.pal.sea, i) : 5)
				continue
			}
			if (dock[i] === 1) {
				river[i] = 0
				byKind(i, pick(cfg.pal.land, i))
				continue
			}
			if (river[i]) {
				paint(i, river[i] === 2 ? 5 : 6, river[i] === 3 ? 82 : river[i] === 2 ? 80 : 78)
				continue
			}
			const free = d1[i] > 9 && !forced[i]
			if (k === PEAK) {
				byKind(i, forced[i] === 2 ? blockTex : pick(cfg.pal.peak, i))
				continue
			}
			if (k === MOUNT) {
				byKind(i, pick(cfg.pal.high, i))
				continue
			}
			const l = (e[i] - seaQ) / (1 - seaQ) / mThr
			byKind(i, l < 0.25 && d1[i] > 9 ? pick(cfg.pal.low, i) : pick(cfg.pal.land, i))
			if (tone?.[i] === 2) {
				byKind(i, 0x0a)
				if (d1[i] > 7) zone[i] = 1
			} else if (tone?.[i] === 3 && free) {
				// In der Nähe der Startplätze bebaubare Steppe statt Wüste
				zone[i] = 3
				byKind(i, d1[i] < 20 || R(22, i) < 0.06 ? 14 : 4)
			} else if (tone?.[i] === 4) byKind(i, 18)
			else if (tone?.[i] === 1) byKind(i, pick(cfg.pal.land, i))
			if (mountDist[i] === 1 && free) byKind(i, pick(cfg.pal.hill, i))
			if (free && mountDist[i] < 0) {
				if (inZone('desert', i)) {
					zone[i] = 3
					byKind(i, inZone('desert', i, 0.02) && R(22, i) > 0.06 ? 4 : 14)
				} else if (inZone('swamp', i)) {
					zone[i] = 4
					byKind(i, patch[i] > 0.45 && R(23, i) > 0.2 ? 3 : 0)
				} else if (inZone('cold', i)) {
					zone[i] = 5
					const core = inZone('cold', i, 0.03)
					byKind(i, core && patch[i] > 0.7 ? [2, 3, 4][cfg.landscape] : 18)
				} else if (inZone('flowers', i)) {
					zone[i] = 2
					byKind(i, 15)
				}
			}
			if (inZone('forest', i) && !zone[i] && d1[i] > 7) zone[i] = 1
			// Küstenformen: Strand, breiter Strand, Wiese bis ans Wasser, Steilküste, Schilf
			const sd = seaDist[i]
			if (sd > 0 && sd <= 4 && d1[i] > 6) {
				const c = coastN[i]
				if (c < 0.3 * vary) {
					if (sd <= 1 && R(24, i) < 0.5) byKind(i, 3)
				} else if (c < 0.55 * vary) {
					// Wiese reicht bis ans Ufer
				} else if (c > 1 - 0.22 * vary && forced[i] !== 3) {
					if (sd >= 2 && !dock[i] && !road[i]) cliffs.push(i)
					byKind(i, 18)
				} else {
					const wide = c > 1 - 0.45 * vary ? 3 : 1
					if (sd <= wide) byKind(i, pick(cfg.pal.coast, i))
					else if (sd <= wide + 1) byKind(i, cfg.pal.coast.find((t) => KIND[t] === 'meadow') ?? px[i])
				}
			}
		}
		for (const i of cliffs) h[i] = Math.min(60, h[i] + 3)
		// Bauplätze im Gebirge, damit Bergwerke erreichbar bleiben
		if (cfg.access > 0)
			for (let i = 0; i < n; i++) {
				if (kind[i] !== MOUNT || KIND[px[i]] !== 'mine' || mineral[i] || R(25, i) >= cfg.access / 100) continue
				paint(i, cfg.pal.hill.find((t) => KIND[t] === 'alp') ?? 18, 50)
				for (let k = 0; k < 6; k++) {
					const j = g.nb[i * 6 + k]
					if (kind[j] === MOUNT && h[j] > h[i]) h[j] = h[i]
				}
			}
		// Eingeschränktes Bauland: Um einen Buckel von 3 Stufen passen nur Hütten. Startgebiet und Häfen bleiben frei.
		if (cfg.bumpy) {
			const other = g.bfs([...Array(n).keys()].filter((i) => kind[i] !== LAND || edgeKind[i] || !inside[i] || river[i]), null, 2)
			const pier = g.bfs([...Array(n).keys()].filter((i) => dock[i]), null, 5)
			const old = h.slice()
			for (let i = 0; i < n; i++) {
				if (i !== rep[i] || d1[i] < 12 || other[i] >= 0 || pier[i] >= 0 || R(90, i) >= (cfg.bumpy / 100) * 0.12) continue
				for (const k of sym.images(i))
					g.disk(k, 1, (j, d) => {
						h[j] = Math.max(h[j], Math.min(60, old[j] + (d ? 1 : 3)))
						bump[j] = 1
					})
			}
		}
		for (let i = 0; i < n; i++) if (dock[i] && kind[i] !== SEA) h[i] = Math.min(h[i], LEVEL + dock[i])
		sync(h)
		limit()

		/* 12. Dreiecke: Die höchste Priorität der drei Eckknoten gewinnt, das ist drehsymmetrisch. */
		const resolve = () => {
			for (let i = 0; i < n; i++) {
				const v = (j) => pr[j] * 64 + px[j]
				const a = v(i)
				const br = v(g.nb[i * 6 + 4])
				map.t1[i] = Math.max(a, br, v(g.nb[i * 6 + 5])) & 63
				map.t2[i] = Math.max(a, br, v(g.nb[i * 6 + 3])) & 63
			}
		}
		resolve()
		map.bq = S2.buildSites(map)

		/* 13. Startplätze auf Schlossbauplätze legen */
		const placed = new Map()
		for (const q of hqReps) {
			let found = -1
			let fd = 99
			g.disk(q, 9, (j, d) => {
				if (d < fd && sym.images(j).length === sym.images(q).length && sym.images(j).every((k) => S2.isCastle(map.bq[k]))) {
					fd = d
					found = j
				}
			})
			if (found < 0) warn('error', 'Ein Startplatz bietet keinen Bauplatz für das Hauptquartier. Bitte anderen Seed wählen.')
			sym.img.forEach((m) => placed.set(m[q], found < 0 ? m[q] : m[found]))
		}
		map.hq = hq.map((q) => placed.get(q))

		/* 14. Häfen */
		const walk = new Uint8Array(n)
		for (let i = 0; i < n; i++) walk[i] = map.walkable(i) ? 1 : 0
		const paths = (map.paths = map.hq.map((q) => g.bfs([q], (j) => walk[j])))
		map.walk = walk
		if (cfg.harbors) placeHarbors({ map, cfg, photo, sym, walk, paths, privateSea, R, warn })
		let contact = null
		if (wish) {
			const site = Uint8Array.from(map.bq, (v) => (S2.isBuild(v) ? 1 : 0))
			map.ways = S2.ways(map, paths)
			contact = S2.contacts(map, paths, site, map.ways)
			if (wish.gate) {
				let gap = 1e9
				for (const a of map.hq) for (const b of map.hq) if (a !== b) gap = Math.min(gap, g.dist(a, b))
				return { gated: true, split: map.hq.some((q) => paths[0][q] < 0), far: Math.max(...contact), gap }
			}
		}
		map.harborOwner = map.harbors.map((i) => S2.nearestPlayer(paths, i))

		/* 15. Erz, Fisch und Wasser */
		const keep = new Uint8Array(n) // Fläche um Startplätze und Häfen frei halten
		for (const q of sites.map((i) => placed.get(i))) g.disk(q, 7, (j, d) => (keep[j] = Math.max(keep[j], d <= 3 ? 2 : 1)))
		for (const q of map.harbors) g.disk(q, 3, (j, d) => (keep[j] = Math.max(keep[j], d <= 2 ? 2 : 1)))
		const isRock = (map.rockNode = new Uint8Array(n))
		map.given = mineral
		const arable = (map.arable = new Uint8Array(n))
		const isSea = new Uint8Array(n)
		for (let i = 0; i < n; i++) {
			const every = S2.flagsAround(g, map.t1, map.t2, i) >> 8
			isRock[i] = every & 8 ? 1 : 0
			arable[i] = every & 32 ? 1 : 0
			isSea[i] = map.isSea(i) ? 1 : 0
		}
		const nearLand = g.bfs([...Array(n).keys()].filter((i) => walk[i]), null, 2)
		const vein = rank(field(40, 8, 2), (i) => isRock[i])
		const share = ['coal', 'iron', 'granite', 'gold'].map((k) => cfg[k])
		const total = share.reduce((a, b) => a + b, 0)
		const amount = (i) => clamp(Math.round((cfg.richness / 100) * 7 + (R(41, i) - 0.5) * 3), 1, 7)
		for (let i = 0; i < n; i++) {
			if (isRock[i]) {
				let base = mineral[i]
				if (!base && total) {
					let t = vein[i] * total
					let k = 0
					while (k < 3 && t > share[k]) t -= share[k++]
					base = [MIN.coal, MIN.iron, MIN.granite, MIN.gold][k]
				}
				map.res[i] = base ? base + (mineral[i] ? Math.max(4, amount(i)) : amount(i)) : 0
			} else if (isSea[i]) {
				if (nearLand[i] >= 0) map.res[i] = 0x87
			} else if (arable[i]) map.res[i] = 0x21
		}

		/* 16. Bäume, Granit, Dekoration, Tiere */
		const trees = [[0, 1, 2, 6, 7, 8], [0, 1, 7], [0, 1, 2, 6]][cfg.landscape]
		const grove = ranked(42, 12, 3)
		const td = cfg.trees / 100
		const dense = cfg.groves / 100 // 1 = nur geschlossene Wälder
		const canGrow = (i) => walk[i] && keep[i] < 2 && !river[i]
		for (let i = 0; i < n; i++) {
			if (!canGrow(i)) continue
			let p = 0
			if (arable[i]) {
				p = grove[i] > 1 - td * (0.45 - 0.1 * dense) ? 0.5 + 0.18 * dense : td * 0.02 * (1 - dense)
				// Mit Bildvorlage steht Wald dort, wo das Bild ihn zeigt
				if (tone) p *= 1 - photo.trust
				if (zone[i] === 1) p = 0.68
				if (wood[i]) p = 0.75
				if (zone[i] === 2) p *= 0.15
			} else if (isRock[i]) p = cfg.mountTrees / 100
			else if (zone[i] === 3 && cfg.landscape === 0) p = 0.03
			else if (KIND[px[i]] === 'alp' && kind[i] !== MOUNT) p = td * 0.05 * (1 - dense)
			if (keep[i] && !wood[i]) p *= 0.15
			if (R(43, i) < p) {
				const palm = zone[i] === 3
				map.setTree(i, palm ? 3 + Math.floor(R(44, i) * 2) : trees[Math.floor(((grove[i] * 7 + R(44, i)) % 1) * trees.length)], Math.floor(R(45, i) * 8))
			}
		}
		// Einzeln stehende Bäume entfernen
		if (dense) {
			const lone = []
			for (let i = 0; i < n; i++) {
				if (!map.isTree(i) || R(57, i) >= dense || zone[i] === 3) continue
				let c = 0
				for (let k = 0; k < 6; k++) if (map.isTree(g.nb[i * 6 + k])) c++
				if (!c) lone.push(i)
			}
			for (const i of lone) map.objT[i] = map.objI[i] = 0
		}
		for (let i = 0; i < n; i++)
			if (i === rep[i] && walk[i] && (arable[i] || KIND[px[i]] === 'alp') && !keep[i] && R(46, i) < density(cfg, 'rocks', 2.5) * 0.004) rockAt.push([i, 2 + Math.floor(R(47, i) * 2), 0])
		for (const [c, r, sure] of rockAt)
			g.disk(c, r, (j, d) => {
				if (!sure && R(48, j) > 0.8 - d * 0.18) return
				if (sure && R(48, j) > 0.85 - d * 0.15) return
				for (const k of sym.images(j))
					if (canGrow(k) && !isRock[k]) map.setGranite(k, R(49, k) < 0.5 ? 0 : 1, 6 - d - Math.floor(R(50, k) * 2))
			})
		for (let i = 0; i < n; i++)
			if (isRock[i] && !map.objT[i] && keep[i] < 2 && R(51, i) < cfg.mountRocks / 100) map.setGranite(i, 0, 1 + Math.floor(R(52, i) * 5))

		sync(map.objT)
		sync(map.objI)
		sync(map.res)
		const supply = (outer) => wish && S2.supply({ map, cfg, plan: wish.plan, sym, keep, river, R, outer })
		supply(false)
		if (cfg.balance && map.hq.length > 1) {
			balanceResources({ map, cfg, g, sym, walk, keep, R, warn, trees, river })
			supply(true)
		}

		// Einzelne Steinbrocken und tote Bäume: Rechts und unterhalb davon passen in RTTR nur mittlere Gebäude
		if (cfg.bumpy && cfg.target === 'rttr')
			for (let i = 0; i < n; i++) {
				if (map.objT[i] || !arable[i] || keep[i] || river[i] || dock[i] || d1[i] < 12 || R(91, i) >= (cfg.bumpy / 100) * 0.09) continue
				map.objT[i] = 0xc8
				map.objI[i] = [0x0b, 0x1f, 0x20][Math.floor(R(92, i) * 3)]
			}

		const soft = [0x00, 0x01, 0x02, 0x03, 0x04, 0x09, 0x0a, 0x0e, 0x0f, 0x10, 0x11, 0x12, 0x13, 0x14, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x29, 0x2a]
		const bloom = [0x09, 0x0a, 0x28, 0x29, 0x2a]
		const rough = [0x02, 0x03, 0x04, 0x07, 0x08, 0x23, 0x24, 0x25, 0x26, 0x27]
		if (cfg.landscape === 0) rough.push(0x0c, 0x0d)
		for (let i = 0; i < n; i++) {
			if (map.objT[i] || !walk[i] || keep[i] === 2 || river[i]) continue
			const list = arable[i] ? (zone[i] === 2 ? bloom : soft) : rough
			if (R(53, i) < (cfg.deco / 100) * (zone[i] === 2 ? 0.35 : arable[i] ? 0.1 : 0.05)) {
				map.objT[i] = 0xc8
				map.objI[i] = list[Math.floor(R(54, i) * list.length)]
			}
		}
		for (let i = 0; i < n; i++) {
			if (R(55, i) >= density(cfg, 'animals', 3) * 0.012) continue
			const r = R(56, i)
			if (isSea[i]) {
				if (map.res[i] === 0x87 && r < 0.6) map.animal[i] = 5
			} else if (arable[i] && !map.isRock(i) && keep[i] < 2) map.animal[i] = zone[i] === 1 || map.isTree(i) ? [2, 3, 4, 4][Math.floor(r * 4)] : [1, 1, 6, 4, 3][Math.floor(r * 5)]
		}

		map.bq = S2.buildSites(map)
		map.hq.forEach((i, p) => {
			if (!S2.isCastle(map.bq[i])) warn('error', `Spieler ${p + 1}: Der Startplatz ist nicht bebaubar.`)
		})
		map.updateRegions()
		map.river = river

		/* Hinweise zur Erreichbarkeit */
		if (map.hq.length > 1 && !blocksOnPurpose) {
			const cut = map.hq.findIndex((q, p) => p > 0 && paths[0][q] < 0)
			if (cut > 0)
				warn(
					cfg.harbors && map.harbors.length ? 'info' : 'warn',
					cfg.harbors && map.harbors.length
						? 'Nicht alle Spieler sind über Land verbunden. Angriffe brauchen dann Schiffe.'
						: `Spieler 1 und Spieler ${cut + 1} haben keine Landverbindung und es gibt keine Häfen.`
				)
		}
		return { cfg, map, sym, warnings, linked: !!wish?.link, far: contact && Math.max(...contact), plan: wish ? S2.planReport({ map, cfg, contact, plan: wish.plan }) : null }
	}

	const mod6 = (v) => S2.mod(v, 10)

	S2.nearestPlayer = function (paths, i) {
		let best = -1
		let bd = 1e9
		paths.forEach((d, p) => {
			if (d[i] >= 0 && d[i] < bd) {
				bd = d[i]
				best = p
			}
		})
		return best
	}

	/* ---------- Häfen ---------- */

	function placeHarbors({ map, cfg, photo, sym, walk, paths, privateSea, R, warn }) {
		const { g } = map
		const n = g.n
		const seaP = new Uint8Array(n)
		const water = new Uint8Array(n)
		for (let i = 0; i < n; i++) {
			seaP[i] = map.isSea(i) ? 1 : 0
			water[i] = S2.around(g, map.t1, map.t2, i).every((t) => t === 5 || t === 6 || t === 0x13) ? 1 : 0
		}
		const sea = g.components((i) => seaP[i])
		const land = g.components((i) => walk[i])
		/** Meere, an denen ein Hafen hier liegen würde. Entspricht der Prüfung in RTTR (Richtung NW zählt nicht). */
		const seasAt = (i) => {
			const out = new Set()
			for (let k = 0; k < 6; k++) {
				if (k === S2.TL) continue
				const c = g.nb[i * 6 + k]
				if (seaP[c] || water[c] || !walk[c]) continue
				for (let m = 0; m < 6; m++) {
					const s = sea.id[g.nb[c * 6 + m]]
					if (s >= 0 && sea.list[s].size >= 128) {
						out.add(s)
						break
					}
				}
			}
			return out
		}
		const minHq = (i) => {
			let m = 1e9
			for (const q of map.hq) m = Math.min(m, g.dist(q, i))
			return m
		}
		let cand = []
		for (let i = 0; i < n; i++) {
			if (i !== sym.rep[i] || !S2.isCastle(map.bq[i])) continue
			const o = sym.images(i)
			if (!o.every((j) => S2.isCastle(map.bq[j]) && minHq(j) >= cfg.harborHq)) continue
			const seas = o.map(seasAt)
			if (seas.some((s) => !s.size)) continue
			cand.push({ i, o, seas })
		}
		cand = sortBy(cand, (c) => R(60, c.i))
		const chosen = [] // { i, seas }
		const perLand = new Map()
		const add = (c, spacing) => {
			for (let x = 0; x < c.o.length; x++) {
				for (const h of chosen) if (g.dist(h.i, c.o[x]) < spacing) return false
				for (let y = x + 1; y < c.o.length; y++) if (g.dist(c.o[x], c.o[y]) < spacing) return false
			}
			c.o.forEach((i, k) => {
				chosen.push({ i, seas: c.seas[k] })
				const l = land.id[i]
				perLand.set(l, (perLand.get(l) || 0) + 1)
			})
			return true
		}
		const pathTo = (i) => {
			const d = paths.map((p) => p[i]).filter((v) => v >= 0)
			d.sort((a, b) => a - b)
			return d
		}
		/** Wahr, wenn ein Spieler den Platz deutlich vor allen anderen erreicht. */
		const clearOwner = (i) => {
			const d = pathTo(i)
			return d.length < 2 || d[1] - d[0] >= 8
		}
		// Binnenmeere: je ein Hafen auf der Insel und am eigenen Ufer
		const privateIds = new Set()
		for (const { f } of privateSea) {
			if (chosen.some((h) => g.dist(h.i, f) <= 8)) continue
			const isle = cand.find((c) => c.o.some((i) => g.dist(i, f) <= 7) && add(c, 6))
			const shore = cand
				.filter((c) => c.o.some((i) => g.dist(i, f) > 8 && g.dist(i, f) <= 18))
				.sort((a, b) => (pathTo(a.i)[0] ?? 999) - (pathTo(b.i)[0] ?? 999))
				.find((c) => add(c, 6))
			if (!isle || !shore) warn('warn', 'An einem Binnenmeer fand sich kein Hafenplatz.')
		}
		for (const { f } of privateSea) g.disk(f, 13, (j) => sea.id[j] >= 0 && privateIds.add(sea.id[j]))
		const open = cand.filter((c) => c.seas.some((s) => [...s].some((x) => !privateIds.has(x))))
		// Zuerst bekommt jeder Spieler seinen nächstgelegenen Hafen
		map.hq.forEach((q, p) => {
			const list = open
				.map((c) => ({ c, d: Math.min(...c.o.map((i) => (S2.nearestPlayer(paths, i) === p ? paths[p][i] : 1e9))) }))
				.filter((x) => x.d < 1e9 && (!cfg.harborFirst || x.c.o.every(clearOwner)))
				.sort((a, b) => a.d - b.d)
			if (chosen.some((h) => S2.nearestPlayer(paths, h.i) === p && ![...h.seas].every((s) => privateIds.has(s)))) return
			list.slice(0, 60).some((x) => add(x.c, Math.min(cfg.harborSpacing, 12)))
		})
		const own = new Map()
		for (const q of map.hq) own.set(land.id[q], (own.get(land.id[q]) || 0) + 1)
		// Jede Insel soll erreichbar sein, dafür dürfen Häfen dichter liegen
		for (const c of open) if (!own.has(land.id[c.i]) && !perLand.get(land.id[c.i])) add(c, 8)
		for (const c of open) {
			const l = land.id[c.i]
			const max = own.has(l) ? Math.max(cfg.harborMax, own.get(l)) : Math.min(2, cfg.harborMax)
			const onLand = c.o.filter((i) => land.id[i] === l).length
			if ((perLand.get(l) || 0) + onLand > max) continue
			if (cfg.harborFirst && !c.o.every(clearOwner)) continue
			add(c, cfg.harborSpacing)
		}
		// Jedes Meer mit einem Hafen braucht einen zweiten auf einer anderen Landmasse, sonst führt kein Schiff hin
		for (const s of new Set(chosen.flatMap((h) => [...h.seas]))) {
			const lands = new Set(chosen.filter((h) => h.seas.has(s)).map((h) => land.id[h.i]))
			if (lands.size > 1) continue
			cand
				.filter((c) => c.seas.some((x) => x.has(s)) && !lands.has(land.id[c.i]))
				.map((c) => ({ c, v: (own.has(land.id[c.i]) ? 0 : 1000) + (c.o.every(clearOwner) ? 0 : 500) + (pathTo(c.i)[0] ?? 999) }))
				.sort((a, b) => a.v - b.v)
				.some((x) => add(x.c, 8))
		}
		// Ein Hafen ohne Gegenstück am selben Meer ist nutzlos
		let list = chosen
		for (;;) {
			const count = new Map()
			for (const h of list) for (const s of h.seas) count.set(s, (count.get(s) || 0) + 1)
			const next = list.filter((h) => [...h.seas].some((s) => count.get(s) > 1))
			if (next.length === list.length) break
			list = next
		}
		map.harbors = list.map((h) => h.i)
		if (!map.harbors.length && (photo || cfg.sea > 8)) warn('info', 'Keine sinnvollen Hafenplätze gefunden, die Karte wird ohne Seefahrt gespielt.')
	}

	/* ---------- Rohstoffausgleich ---------- */

	/** Fläche, die ein Spieler früh erreicht und die ihm am nächsten liegt. */
	S2.homeZone = function (map, radius = 30) {
		const zone = new Int8Array(map.g.n).fill(-1)
		for (let i = 0; i < map.g.n; i++) {
			const p = S2.nearestPlayer(map.paths, i)
			if (p >= 0 && map.paths[p][i] <= radius) zone[i] = p
		}
		return zone
	}

	function balanceResources({ map, cfg, g, sym, keep, R, warn, trees, river }) {
		// Symmetrische Startplätze sind untereinander schon gleich. Angeglichen werden dann nur die
		// verschiedenen Gruppen, und jede Änderung gilt für alle symmetrischen Knoten zugleich.
		const lead = map.hq.map((q) => map.hq.findIndex((r) => sym.rep[r] === sym.rep[q]))
		const leads = [...new Set(lead)]
		const P = leads.length
		if (P < 2) return
		const all = S2.homeZone(map)
		const zone = all.map((p) => leads.indexOf(p))
		const each = (i, f) => sym.images(i).forEach(f)
		const clear = (i) => each(i, (k) => (map.objT[k] = map.objI[k] = 0))
		const setRes = (i, v) => each(i, (k) => (map.res[k] = v))
		const nodes = Array.from({ length: P }, () => [])
		for (let i = 0; i < g.n; i++) if (zone[i] >= 0) nodes[zone[i]].push(i)
		nodes.forEach((l) => l.sort((a, b) => R(70, a) - R(70, b)))
		const mean = (f) => Math.round(nodes.reduce((s, l) => s + f(l), 0) / P)
		const count = (l, f) => l.reduce((s, i) => s + f(i), 0)
		const isTree = (i) => (map.isTree(i) ? 1 : 0)
		const rock = (i) => (map.isRock(i) ? map.objI[i] : 0)
		const spot = (i) => !map.objT[i] && map.arable[i] && !keep[i] && !river[i]

		const tTree = mean((l) => count(l, isTree))
		const tRock = mean((l) => count(l, rock))
		nodes.forEach((l) => {
			let d = tTree - count(l, isTree)
			// Wälder wachsen oder schrumpfen am Rand, damit keine Einzelbäume entstehen
			const around = (i) => {
				let c = 0
				for (let k = 0; k < 6; k++) c += isTree(g.nb[i * 6 + k])
				return c
			}
			for (let need = 2; d && need >= 0; need--)
				for (let again = true; again && d; ) {
					again = false
					for (const i of l) {
						if (!d) break
						if (d < 0 && isTree(i) && around(i) <= 5 - 2 * need) {
							clear(i)
							d++
							again = true
						} else if (d > 0 && spot(i) && around(i) >= need) {
							each(i, (k) => map.setTree(k, trees[Math.floor(R(44, i) * trees.length)], Math.floor(R(45, i) * 8)))
							d--
							again = true
						}
					}
				}
			let r = tRock - count(l, rock)
			for (const i of l) {
				if (!r) break
				const q = rock(i)
				if (r < 0 && q) {
					const k = Math.min(q, -r)
					if (k === q) clear(i)
					else each(i, (j) => (map.objI[j] = q - k))
					r += k
				} else if (r > 0 && q) {
					const k = Math.min(6 - q, r)
					each(i, (j) => (map.objI[j] = q + k))
					r -= k
				}
			}
			for (const i of l) {
				if (r <= 0) break
				if (!spot(i)) continue
				const k = Math.min(6, r)
				each(i, (j) => map.setGranite(j, 0, k))
				r -= k
			}
		})
		const kinds = Object.values(MIN)
		const amt = (b) => (i) => (map.rockNode[i] && (map.res[i] & 0xf8) === b ? map.res[i] & 7 : 0)
		const rocks = nodes.map((l) => l.filter((i) => map.rockNode[i]))
		const least = Math.min(...rocks.map((l) => l.length))
		if (least < 12) {
			warn('warn', 'Mindestens ein Spieler hat kaum Berge in Reichweite, Erze lassen sich nicht ausgleichen. „Garantierte Startrohstoffe“ einschalten hilft.')
			return
		}
		let goal = kinds.map((b) => mean((l) => count(l, amt(b))))
		const cap = least * 5.5
		const sum = goal.reduce((a, b) => a + b, 0)
		if (sum > cap) goal = goal.map((v) => Math.floor((v * cap) / sum))
		rocks.forEach((l) => {
			const diff = kinds.map((b, k) => goal[k] - count(l, amt(b)))
			// zuerst Überschüsse abbauen, das schafft freie Knoten
			for (const i of l) {
				const k = kinds.indexOf(map.res[i] & 0xf8)
				if (k < 0 || diff[k] >= 0) continue
				const q = Math.min(map.res[i] & 7, -diff[k])
				diff[k] += q
				setRes(i, (map.res[i] & 7) === q ? 0 : map.res[i] - q)
			}
			for (const i of l) {
				if (!map.res[i]) {
					// Vorgegebene Vorkommen wie der Startberg bekommen keinen Granit
					const lack = diff.map((v, k) => (map.given[i] && kinds[k] === MIN.granite ? 0 : v))
					const k = lack.indexOf(Math.max(...lack))
					if (lack[k] <= 0) continue
					const q = Math.min(7, diff[k])
					setRes(i, kinds[k] + q)
					diff[k] -= q
				}
			}
			for (const i of l) {
				const k = kinds.indexOf(map.res[i] & 0xf8)
				if (k < 0 || diff[k] <= 0) continue
				const q = Math.min(7 - (map.res[i] & 7), diff[k])
				setRes(i, map.res[i] + q)
				diff[k] -= q
			}
		})
		// Nicht jeder hat Fels außerhalb des Startbergs, daher Granit auf den kleinsten Vorrat senken
		const granite = amt(MIN.granite)
		const low = Math.min(...rocks.map((l) => count(l, granite)))
		rocks.forEach((l) => {
			let more = count(l, granite) - low
			for (const i of l) {
				const q = Math.min(granite(i), more)
				if (q > 0) setRes(i, granite(i) === q ? 0 : map.res[i] - q)
				more -= q
			}
		})
	}
})()
})
S2_PARTS.at(-1)()
