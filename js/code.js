/*
 * Kurzer Kartencode: Seed und alle Einstellungen, die vom Standard abweichen, als eine große Zahl
 * in 64 Zeichen, die auch in Adressen erlaubt sind. Das letzte Zeichen ist eine Prüfsumme.
 *
 * Reihenfolge, Grenzen und Listen in FIELDS sowie die Werte in S2.DEFAULTS sind Teil des Formats.
 * Wer sie ändert, braucht eine neue Fassung, sonst ergeben alte Codes still eine andere Karte.
 * Fassung 2 beginnt mit einem Punkt. Fassung 1 bezieht sich auf S2.OLD_DEFAULTS und wird nur noch gelesen:
 * mit Tilde bis zum Feld level, ohne Zeichen davor bis zum Feld palette. Neue Felder gehören ans Ende.
 */
'use strict'
;(() => {
	const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
	const LETTERS = Array.from({ length: 95 }, (_, k) => String.fromCharCode(32 + k)).join('') + 'ÄÖÜäöüßéèàçñ'
	const LEVELS = ['sea', 'coast', 'low', 'land', 'hill', 'high', 'peak']
	S2.SHORT_SEEDS = 2 ** 23 // kleinere Seeds sparen ein bis zwei Zeichen

	const num = (min, max, step = 1) => ({
		size: Math.round((max - min) / step) + 1,
		to: (v) => Math.round((S2.clamp(v, min, max) - min) / step),
		from: (k) => min + k * step,
	})
	const pct = num(0, 100)
	const one = (...list) => ({ size: list.length, to: (v) => Math.max(0, list.indexOf(v)), from: (k) => list[k] })
	const flag = { flip: true }
	const text = {
		write(put, v) {
			const s = [...v].slice(0, 19)
			put(20, s.length)
			for (const c of s) put(LETTERS.length, Math.max(0, LETTERS.indexOf(c) < 0 ? LETTERS.indexOf('?') : LETTERS.indexOf(c)))
		},
		read: (get) => Array.from({ length: get(20) }, () => LETTERS[get(LETTERS.length)]).join(''),
	}
	const places = {
		write(put, v) {
			put(9, v.length)
			for (const p of v) for (const c of p) put(512, S2.clamp(c, 0, 511))
		},
		read: (get) => Array.from({ length: get(9) }, () => [get(512), get(512)]),
	}
	const palette = {
		write(put, v) {
			for (const lv of LEVELS) {
				const list = (v?.[lv] || []).slice(0, 39)
				put(40, list.length)
				for (const t of list) put(64, t)
			}
		},
		read(get) {
			const out = {}
			for (const lv of LEVELS) {
				const list = Array.from({ length: get(40) }, () => get(64))
				if (list.length) out[lv] = list
			}
			return out
		},
	}
	const FIELDS = {
		target: one('rttr', 'both', 's2'), name: text, author: text, landscape: num(0, 2), width: num(48, 512, 8), height: num(48, 512, 8), players: num(1, 8),
		mode: one('elevation', 'players'), symmetry: one('none', 'h2', 'v2', 'r2', 'd2a', 'd2b', 'r3', 'm4', 'r6', 'm6', 'm8', 'r8'),
		layout: one('auto', 'hex', 'circle', 'rect', 'triangle', 'line', 'custom'), enemy: num(0, 240, 4), distance: pct, custom: places, oneLand: flag, edge: one('wrap', 'sea', 'mountain'),
		sea: pct, mountain: pct, peak: pct, feature: pct, rough: pct, relief: num(0, 60), steep: num(1, 5), flat: pct, coastVariety: pct,
		forest: pct, flowers: pct, desert: pct, swamp: pct, cold: pct, rivers: num(0, 24), riverType: one('shallow', 'deep'), riverLakes: flag, lakes: num(0, 24),
		access: num(0, 12, 0.5), mountTrees: pct, mountRocks: pct, coal: pct, iron: pct, gold: pct, granite: pct, richness: pct,
		trees: pct, groves: pct, rocks: pct, animals: pct, deco: pct, border: one('open', 'passes', 'blocked', 'water'), contested: one('none', 'gold', 'mixed'),
		startKit: flag, balance: flag, harbors: flag, harborMax: num(1, 12), harborSpacing: num(8, 60), harborHq: num(6, 40), harborFirst: flag, privateSeas: flag,
		islands: num(0, 16), islandReward: one('gold', 'mixed', 'farm'), barrier: flag, barrierRadius: num(4, 20), palette,
		duration: num(0, 360, 5), level: one('pro', 'advanced', 'beginner'),
		bumpy: pct, classic: flag,
	}
	S2.CODE_FIELDS = FIELDS
	const ALL = Object.keys(FIELDS)
	const until = (k) => ALL.slice(0, ALL.indexOf(k))
	const FORMATS = {
		'.': { version: 2, keys: ALL, defaults: S2.DEFAULTS },
		'~': { version: 1, keys: until('bumpy'), defaults: S2.OLD_DEFAULTS },
		'': { version: 1, keys: until('duration'), defaults: S2.OLD_DEFAULTS },
	}
	/** Quadratische Karten brauchen nur eine Seitenlänge. */
	const base = (k, cfg, defaults) => (k === 'height' ? cfg.width : defaults[k])

	const choose = (n, k) => {
		let r = 1n
		for (let i = 0; i < k; i++) r = (r * BigInt(n - i)) / BigInt(i + 1)
		return k > n ? 0n : r
	}
	const checksum = (s, version) => {
		let h = 0x811c9dc5 ^ version
		for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0
		return DIGITS[(h ^ (h >>> 13)) & 63]
	}

	S2.encode = function (cfg) {
		const { version, keys: KEYS, defaults } = FORMATS['.']
		const N = KEYS.length
		const parts = []
		const put = (size, v) => parts.push([BigInt(size), BigInt(v)])
		const small = cfg.seed < S2.SHORT_SEEDS
		put(2, small ? 0 : 1)
		put(small ? S2.SHORT_SEEDS : 2 ** 32, cfg.seed)
		const diff = []
		KEYS.forEach((k, i) => JSON.stringify(cfg[k]) !== JSON.stringify(base(k, cfg, defaults)) && diff.push(i))
		// Welche Felder abweichen, steht als Nummer der Kombination da: kürzer als eine Liste oder Bitmaske
		put(N + 1, diff.length)
		put(choose(N, diff.length), diff.reduce((s, i, k) => s + choose(i, k + 1), 0n))
		for (const i of diff) {
			const f = FIELDS[KEYS[i]]
			if (f.write) f.write(put, cfg[KEYS[i]])
			else if (!f.flip) put(f.size, f.to(cfg[KEYS[i]]))
		}
		let x = 0n
		for (const [size, v] of parts.reverse()) x = x * size + v
		let s = ''
		for (; x; x >>= 6n) s += DIGITS[Number(x & 63n)]
		return '.' + s + checksum(s, version)
	}

	/** Liefert die Einstellungen oder null, wenn der Code unvollständig oder vertippt ist. */
	S2.decode = function (code) {
		const mark = FORMATS[code[0]] ? code[0] : ''
		const { version, keys: KEYS, defaults } = FORMATS[mark]
		const N = KEYS.length
		code = code.slice(mark.length)
		const s = code.slice(0, -1)
		if (!code || code.length > 2000 || [...code].some((c) => !DIGITS.includes(c)) || checksum(s, version) !== code.at(-1)) return null
		let x = 0n
		for (const c of [...s].reverse()) x = (x << 6n) | BigInt(DIGITS.indexOf(c))
		const big = (size) => {
			const v = x % size
			x /= size
			return v
		}
		const get = (size) => Number(big(BigInt(size)))
		const cfg = { ...defaults }
		cfg.seed = get(2) ? get(2 ** 32) : get(S2.SHORT_SEEDS)
		const count = get(N + 1)
		let rank = big(choose(N, count))
		const diff = []
		for (let k = count, i = N - 1; k > 0; i--) {
			const c = choose(i, k)
			if (c <= rank) {
				rank -= c
				diff.unshift(i)
				k--
			}
		}
		const has = new Set(diff.map((i) => KEYS[i]))
		for (const k of KEYS) {
			const f = FIELDS[k]
			if (!has.has(k)) cfg[k] = base(k, cfg, defaults)
			else cfg[k] = f.read ? f.read(get) : f.flip ? !defaults[k] : f.from(get(f.size))
		}
		return cfg
	}
})()
