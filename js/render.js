/* Kartendarstellung ohne Originalgrafiken, in zwei Stilen: Standard und Mapanalyzer. */
'use strict'
;(() => {
	const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16))
	/** Farben der Bauplätze. Sie unterscheiden sich in Farbton und Helligkeit, das Gelände darunter wird grau. */
	S2.SITE_COLORS = { 4: '#0f7a35', 3: '#ffe23d', 2: '#f0641e', 5: '#2f6bff', 1: '#c9ccd2' }
	const siteCache = new WeakMap()
	S2.sitesOf = (map) => {
		if (!siteCache.has(map)) siteCache.set(map, S2.rttrSites(map))
		return siteCache.get(map)
	}
	const FISH = 0x80

	/* Minimap-Farben aus RTTR (data/RTTR/gamedata/world), je Landschaft */
	const MINIMAP = [
		{ 0: '#649014', 1: '#9c8058', 2: '#ffffff', 3: '#649014', 4: '#c09c7c', 5: '#1038a4', 6: '#1038a4', 7: '#c09c7c', 8: '#48780c', 9: '#649014', 10: '#407008', 11: '#9c8058', 12: '#9c8058', 13: '#8c7048', 14: '#88b028', 15: '#48780c', 16: '#c02020', 18: '#9c8058', 19: '#1038a4', 20: '#c02020', 21: '#c02020', 22: '#c02020', 34: '#9c8058' },
		{ 0: '#444850', 1: '#706c54', 2: '#860000', 3: '#001820', 4: '#9c7c64', 5: '#454520', 6: '#454520', 7: '#9c7c64', 8: '#5c5840', 9: '#646048', 10: '#646048', 11: '#706454', 12: '#684c24', 13: '#684c24', 14: '#88b028', 15: '#444850', 16: '#c32020', 17: '#c32020', 18: '#001820', 19: '#454520', 20: '#c32020', 21: '#c32020', 22: '#c32020', 34: '#706454' },
		{ 0: '#a0accc', 1: '#54586c', 2: '#00286c', 3: '#00286c', 4: '#0070b0', 5: '#1038a4', 6: '#1038a4', 7: '#0070b0', 8: '#b0a494', 9: '#88a874', 10: '#a0accc', 11: '#60607c', 12: '#686c8c', 13: '#686c8c', 14: '#88b15e', 15: '#7c84ac', 16: '#c02020', 18: '#94a0c0', 19: '#1038a4', 20: '#c02020', 21: '#c02020', 22: '#c02020', 34: '#60607c' },
	]

	/**
	 * Darstellungsstile. "analyzer" folgt der Kartenübersicht aus
	 * https://github.com/rxhan/rttr-replay-analyzer (map-analysis), mit Erlaubnis des Autors.
	 */
	S2.STYLES = {
		classic: {
			label: 'Standard',
			players: ['#2f6fd6', '#e8c21c', '#d63a2f', '#8b45b8', '#3a3f47', '#35a04a', '#ee8a1f', '#f1f1f1'],
			res: { 0x40: '#19191c', 0x48: '#c85a28', 0x50: '#facd1e', 0x58: '#bebec8', 0x80: '#78d2e6' },
			tree: '#1f4a14',
			rock: '#d9d7d0',
			rockRes: '#d9d7d0',
			harbor: '#0f3d5c',
		},
		analyzer: {
			label: 'Mapanalyzer',
			players: ['#dc2828', '#285ae6', '#f0dc1e', '#a03cc8', '#f08c14', '#1ec8c8', '#ffffff', '#fa6eb4'],
			res: { 0x40: '#141414', 0x48: '#c87533', 0x50: '#ffd700', 0x58: '#ebebeb', 0x80: '#78e6ff' },
			animals: { 1: '#ff78c8', 2: '#f06e14', 3: '#96501e', 4: '#d2a064', 5: '#28c878', 6: '#ffffff' },
			tree: '#0a320a',
			rock: '#bebebe',
			rockRes: '#969696',
			harbor: '#c800c8',
		},
	}
	S2.ANIMALS = { 1: 'Hase', 2: 'Fuchs', 3: 'Hirsch', 4: 'Reh', 5: 'Ente', 6: 'Schaf' }

	/* Ecken je Knoten: 0 oben, 1 unten links, 2 unten rechts (Dreieck t1); 3 links, 4 rechts, 5 unten (Dreieck t2) */
	const CORNERS = 6

	/** Geländefarben: im Standard je Ecke schattiert, im Mapanalyzer-Stil je Dreieck nach Höhe. */
	function terrain(map, style, muted, colors) {
		const { g, h, t1, t2, landscape } = map
		const { nb, n } = g
		const out = new Uint8ClampedArray(n * CORNERS * 4)
		const table = Array(64).fill([90, 90, 90]) // unbekannte Texturen grau
		for (const k in S2.TEX) {
			let c = rgb(colors[k] || (style === 'analyzer' && MINIMAP[landscape][k]) || S2.TEX[k].colors[landscape])
			if (muted) {
				const grey = (c[0] + c[1] + c[2]) / 3
				c = c.map((v) => (v * (1 - muted) + grey * muted) * 0.85)
			}
			table[k] = c
		}
		const put = (at, c, l) => {
			at *= 4
			out[at] = c[0] * l
			out[at + 1] = c[1] * l
			out[at + 2] = c[2] * l
			out[at + 3] = 255
		}
		if (style === 'analyzer') {
			let lo = 255
			let hi = 0
			for (const v of h) {
				if (v < lo) lo = v
				if (v > hi) hi = v
			}
			const f = 0.45 / Math.max(1, hi - lo) / 3
			for (let i = 0; i < n; i++) {
				const low = h[i] + h[nb[i * 6 + 4]] - 3 * lo
				const a = 0.7 + f * (low + h[nb[i * 6 + 5]])
				const b = 0.7 + f * (low + h[nb[i * 6 + 3]])
				for (let k = 0; k < 3; k++) {
					put(i * CORNERS + k, table[t1[i] & 63], a)
					put(i * CORNERS + 3 + k, table[t2[i] & 63], b)
				}
			}
			return out
		}
		const light = new Float32Array(n)
		for (let i = 0; i < n; i++) light[i] = 0.62 + (map.light(i) / 128) * 0.76
		const flat = []
		for (const k in S2.TEX) flat[k] = S2.KIND[k] === 'water' || S2.KIND[k] === 'river' || +k === 0x13 || +k === 0x10
		for (let i = 0; i < n; i++) {
			const at = i * CORNERS
			const r = nb[i * 6 + 3]
			const br = nb[i * 6 + 4]
			const a = t1[i] & 63
			const b = t2[i] & 63
			put(at, table[a], flat[a] ? 1 : light[i])
			put(at + 1, table[a], flat[a] ? 1 : light[nb[i * 6 + 5]])
			put(at + 2, table[a], flat[a] ? 1 : light[br])
			put(at + 3, table[b], flat[b] ? 1 : light[i])
			put(at + 4, table[b], flat[b] ? 1 : light[r])
			put(at + 5, table[b], flat[b] ? 1 : light[br])
		}
		return out
	}

	/** Überlagerung je Knoten einblenden: node(i, set) ruft set(r, g, b, Deckkraft). */
	function overlay(px, g, node) {
		const over = new Float32Array(g.n * 4)
		let at = 0
		const set = (r, gr, b, a) => {
			over[at] = r * a
			over[at + 1] = gr * a
			over[at + 2] = b * a
			over[at + 3] = a
		}
		for (let i = 0; i < g.n; i++, at += 4) node(i, set)
		for (let i = 0; i < g.n; i++) {
			const br = g.nb[i * 6 + 4]
			const at = [i, g.nb[i * 6 + 5], br, i, g.nb[i * 6 + 3], br]
			for (let k = 0; k < CORNERS; k++) {
				const o = at[k] * 4
				const a = over[o + 3]
				if (!a) continue
				const p = (i * CORNERS + k) * 4
				for (let c = 0; c < 3; c++) px[p + c] = px[p + c] * (1 - a) + over[o + c]
			}
		}
	}

	/** Überträgt die Eckfarben auf die Bildpunkte. */
	function paint(ctx, g, corners, W, H, scale, row) {
		const { w } = g
		const src = new Uint32Array(corners.buffer)
		const img = ctx.createImageData(W, H)
		const dst = new Uint32Array(img.data.buffer)
		// Spalte und Lage im Knotenabstand hängen nur davon ab, ob die Zeile gerade ist
		const cols = [0, 1].map((odd) => {
			const node = new Int32Array(W)
			const frac = new Float32Array(W)
			for (let x = 0; x < W; x++) {
				const u = x / scale - odd / 2
				const x0 = Math.floor(u)
				node[x] = S2.mod(x0, w)
				frac[x] = u - x0
			}
			return { node, frac }
		})
		for (let y = 0, at = 0; y < H; y++) {
			const v = y / row
			const y0 = Math.floor(v)
			const f = v - y0
			const low = f > 0.5
			const left = f / 2
			const right = 1 - left
			const { node, frac } = cols[y0 & 1]
			const base = (y0 % g.h) * w
			for (let x = 0; x < W; x++, at++) {
				const fu = frac[x]
				const nx = node[x]
				let c
				if (fu < left) c = (base + nx) * CORNERS + (low ? 2 : 0)
				else if (fu > right) c = (base + (nx + 1 === w ? 0 : nx + 1)) * CORNERS + (low ? 1 : 0)
				else c = (base + nx) * CORNERS + (low ? 5 : fu > 0.5 ? 4 : 3)
				dst[at] = src[c]
			}
		}
		ctx.putImageData(img, 0, 0)
	}

	S2.render = function (canvas, result, { scale = 4, view = 'map', style = 'classic', colors = {}, report = null } = {}) {
		const { map } = result
		const { g } = map
		const { w, h, n } = g
		const look = S2.STYLES[style]
		const analyzer = style === 'analyzer'
		const row = scale * 0.866
		const W = Math.round(w * scale)
		const H = Math.round(h * row)
		if (canvas.width !== W) canvas.width = W
		if (canvas.height !== H) canvas.height = H
		const ctx = canvas.getContext('2d')
		const px = terrain(map, style, view === 'build' ? 0.85 : analyzer && view !== 'map' ? 0.35 : 0, colors)
		const player = look.players.map(rgb)
		if (view === 'height') {
			let lo = 255
			let hi = 0
			for (const v of map.h) {
				if (v < lo) lo = v
				if (v > hi) hi = v
			}
			overlay(px, g, (i, set) => {
				const t = (map.h[i] - lo) / Math.max(1, hi - lo)
				set(40 + 210 * t, 60 + 170 * t, 90 + 110 * t, 0.85)
			})
		} else if (view === 'build') {
			const site = S2.sitesOf(map)
			const table = {}
			for (const k in S2.SITE_COLORS) table[k] = rgb(S2.SITE_COLORS[k])
			overlay(px, g, (i, set) => {
				const c = table[site[i]]
				if (c) set(c[0], c[1], c[2], site[i] === 1 ? 0.55 : 0.92)
			})
		} else if (view === 'res' && !analyzer) {
			const table = {}
			for (const k in look.res) table[k] = rgb(look.res[k])
			overlay(px, g, (i, set) => {
				const c = table[map.res[i] & 0xf8]
				if (c) set(c[0], c[1], c[2], 0.35 + 0.08 * (map.res[i] & 7))
			})
		} else if (view === 'land' && report)
			overlay(px, g, (i, set) => {
				const c = player[report.sim.owner[i]]
				if (c) set(c[0], c[1], c[2], 0.5)
			})
		paint(ctx, g, px, W, H, scale, row)

		const posX = (i) => ((i % w) + (((i / w) | 0) & 1) / 2) * scale
		const posY = (i) => ((i / w) | 0) * row
		/** Viele gleichfarbige Punkte in einem Zug, das ist deutlich schneller als einzeln. */
		const dots = (list, fill, radius, line) => {
			if (!list.length) return
			ctx.beginPath()
			for (const i of list) {
				const x = posX(i)
				const y = posY(i)
				const r = typeof radius === 'function' ? radius(i) : radius
				if (r < 1.1) ctx.rect(x - r, y - r, 2 * r, 2 * r)
				else {
					ctx.moveTo(x + r, y)
					ctx.arc(x, y, r, 0, 7)
				}
			}
			ctx.fillStyle = fill
			ctx.fill()
			if (line && scale > 3) {
				ctx.lineWidth = Math.max(0.5, scale / 8)
				ctx.strokeStyle = line
				ctx.stroke()
			}
		}
		const squares = (list, fill, x0, y0, sw, sh) => {
			ctx.fillStyle = fill
			for (const i of list) ctx.fillRect(posX(i) + x0, posY(i) + y0, sw, sh)
		}
		const trees = []
		const rocks = []
		if (view === 'map' || view === 'res')
			for (let i = 0; i < n; i++) {
				if (map.isTree(i)) trees.push(i)
				else if (map.isRock(i)) rocks.push(i)
			}

		if (analyzer) drawAnalyzer()
		else drawClassic()

		function drawClassic() {
			const r = Math.max(0.8, scale * 0.34)
			dots(trees, ['#1f4a14', '#3d2a22', '#4a5f55'][map.landscape], r)
			squares(rocks, '#d9d7d0', -r, -r, r * 2, r * 2)
			squares(rocks, '#77746c', -r, r * 0.3, r * 2, r * 0.7)
			if (scale >= 4 && (view === 'map' || view === 'res'))
				for (let i = 0; i < n; i++) if (map.animal[i] && !map.isTree(i) && !map.isRock(i)) squares([i], map.animal[i] === 5 ? '#fff' : '#7a4a1e', -1, -1, 2.5, 2)
			drawPosts()
			const badge = (i, fill, text, ink, rad) => {
				const x = posX(i)
				const y = posY(i)
				ctx.beginPath()
				ctx.arc(x, y, rad, 0, 7)
				ctx.fillStyle = fill
				ctx.fill()
				ctx.lineWidth = 2
				ctx.strokeStyle = 'rgba(255,255,255,.95)'
				ctx.stroke()
				ctx.fillStyle = ink
				ctx.font = `600 ${Math.round(rad * 1.25)}px system-ui, sans-serif`
				ctx.textAlign = 'center'
				ctx.textBaseline = 'middle'
				ctx.fillText(text, x, y + 1)
			}
			map.harbors.forEach((i) => badge(i, look.harbor, '⚓', '#fff', 8))
			map.hq.forEach((i, p) => badge(i, look.players[p], p + 1, p === 1 || p === 7 || p === 6 ? '#1c1c1c' : '#fff', 11))
		}

		function drawPosts() {
			if (view !== 'land' || !report) return
			report.sim.posts.forEach((list, p) => dots(list, look.players[p], 3, '#fff'))
			report.sim.ports.forEach((list, p) => {
				dots(list, '#fff', 5)
				dots(list, look.players[p], 3)
			})
		}

		function drawAnalyzer() {
			// Maße der Vorlage gelten für 6 Bildpunkte je Knoten
			const u = scale / 6
			const res = view === 'res'
			dots(trees, look.tree, Math.max(0.7, (res ? 1.5 : 2.1) * u))
			dots(rocks, res ? look.rockRes : look.rock, Math.max(0.7, (res ? 1.5 : 2.1) * u))
			if (res) {
				const ore = { 0x40: [], 0x48: [], 0x50: [], 0x58: [], [FISH]: [] }
				const game = {}
				for (let i = 0; i < n; i++) {
					ore[map.res[i] & 0xf8]?.push(i)
					if (map.animal[i]) (game[map.animal[i]] ??= []).push(i)
				}
				for (const k of [0x40, 0x48, 0x50, 0x58]) dots(ore[k], look.res[k], (i) => (0.8 + (map.res[i] & 7) * 0.32) * u, k === 0x40 ? '#c8c8c8' : '#000')
				dots(ore[FISH], look.res[FISH], Math.max(0.6, 1.3 * u))
				const s = Math.max(0.7, u)
				for (const a in game) {
					ctx.beginPath()
					for (const i of game[a]) {
						const x = posX(i)
						const y = posY(i)
						ctx.moveTo(x, y - 5 * s)
						ctx.lineTo(x + 4.5 * s, y + 3 * s)
						ctx.lineTo(x - 4.5 * s, y + 3 * s)
						ctx.closePath()
					}
					ctx.fillStyle = look.animals[a]
					ctx.strokeStyle = '#000'
					ctx.lineWidth = Math.max(0.6, s)
					ctx.fill()
					ctx.stroke()
				}
			}
			drawPosts()
			// Punktlinie um das Startgebiet (Radius 9)
			const b = Math.max(1, 1.5 * u)
			map.hq.forEach((q, p) => {
				const rim = []
				g.disk(q, 9, (j, d) => d === 9 && rim.push(j))
				squares(rim, look.players[p], -b, -b, 2 * b, 2 * b)
			})
			ctx.textBaseline = 'middle'
			const box = (i, fill, r, line, width) => {
				ctx.fillStyle = fill
				ctx.strokeStyle = line
				ctx.lineWidth = width
				ctx.fillRect(posX(i) - r, posY(i) - r, 2 * r, 2 * r)
				ctx.strokeRect(posX(i) - r, posY(i) - r, 2 * r, 2 * r)
			}
			const hr = Math.max(5, 6 * u)
			ctx.textAlign = 'center'
			for (const i of map.harbors) {
				box(i, look.harbor, hr, '#fff', 1)
				ctx.font = `700 ${Math.round(hr * 1.8)}px system-ui, sans-serif`
				ctx.fillStyle = '#fff'
				ctx.fillText('H', posX(i), posY(i) + 0.5)
			}
			const pr = Math.max(5, 7 * u)
			const size = Math.round(Math.max(13, 18 * u))
			ctx.font = `700 ${size}px system-ui, sans-serif`
			ctx.lineJoin = 'round'
			map.hq.forEach((i, p) => {
				box(i, look.players[p], pr, '#000', 2)
				// am rechten Rand steht die Beschriftung links
				const end = posX(i) + pr + 4 + size * 1.3 > W
				ctx.textAlign = end ? 'right' : 'left'
				const x = posX(i) + (end ? -pr - 4 : pr + 4)
				ctx.lineWidth = 4
				ctx.strokeStyle = '#000'
				ctx.strokeText(`P${p + 1}`, x, posY(i))
				ctx.fillStyle = look.players[p]
				ctx.fillText(`P${p + 1}`, x, posY(i))
			})
		}
	}

	/** Bildpunkt -> Knoten. */
	S2.nodeAt = function (g, x, y, scale) {
		const yy = Math.round(y / (scale * 0.866))
		return g.at(Math.round(x / scale - (S2.mod(yy, g.h) & 1) / 2), yy)
	}

	/* ---------- Farben aus einer eigenen Texturdatei ---------- */

	const POS = {
		0: [18, 111], 1: [18, 63], 2: [18, 15], 3: [114, 15], 4: [66, 15], 5: [219, 74], 6: [219, 74], 8: [66, 111], 9: [114, 111], 10: [162, 111],
		11: [66, 63], 12: [114, 63], 13: [162, 63], 14: [18, 159], 15: [162, 15], 16: [219, 131], 18: [66, 159], 19: [219, 74], 34: [66, 63],
	}

	/** Liest TEX5/6/7.LBM (IFF PBM, 256 Farben). */
	function readLbm(buf) {
		const v = new DataView(buf)
		const id = (o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3))
		if (buf.byteLength < 12 || id(0) !== 'FORM' || id(8) !== 'PBM ') throw new Error('Keine LBM-Texturdatei im PBM-Format.')
		let w = 0
		let h = 0
		let packed = 0
		let pal = null
		let out = null
		for (let o = 12; o + 8 <= buf.byteLength; ) {
			const name = id(o)
			const len = v.getUint32(o + 4)
			const s = o + 8
			if (name === 'BMHD') {
				w = v.getUint16(s)
				h = v.getUint16(s + 2)
				packed = v.getUint8(s + 10)
			} else if (name === 'CMAP') pal = new Uint8Array(buf, s, len)
			else if (name === 'BODY') {
				const src = new Uint8Array(buf, s, Math.min(len, buf.byteLength - s))
				const line = w + (w & 1)
				out = new Uint8Array(line * h)
				if (!packed) out.set(src.subarray(0, out.length))
				else
					for (let p = 0, q = 0; p < src.length && q < out.length; ) {
						const c = src[p++]
						if (c < 128) for (let k = 0; k <= c && q < out.length; k++) out[q++] = src[p++]
						else if (c > 128) {
							const b = src[p++]
							for (let k = 0; k < 257 - c && q < out.length; k++) out[q++] = b
						}
					}
				w = line
			}
			o = s + len + (len & 1)
		}
		if (!pal || !out) throw new Error('Die LBM-Datei ist unvollständig.')
		return { w, h, get: (x, y) => [0, 1, 2].map((k) => pal[out[y * w + x] * 3 + k]) }
	}

	S2.colorsFromTexture = async function (file) {
		let img
		if (/\.(lbm|bbm)$/i.test(file.name)) img = readLbm(await file.arrayBuffer())
		else {
			const bmp = await createImageBitmap(file)
			const c = new OffscreenCanvas(bmp.width, bmp.height)
			const ctx = c.getContext('2d')
			ctx.drawImage(bmp, 0, 0)
			const d = ctx.getImageData(0, 0, bmp.width, bmp.height)
			img = { w: bmp.width, h: bmp.height, get: (x, y) => d.data.slice((y * d.width + x) * 4, (y * d.width + x) * 4 + 3) }
		}
		if (img.w < 256 || img.h < 256) throw new Error('Eine Texturdatei muss mindestens 256×256 Pixel groß sein.')
		const out = {}
		for (const t in POS) {
			const [cx, cy] = POS[t]
			const sum = [0, 0, 0]
			let c = 0
			for (let y = cy - 6; y <= cy + 6; y++)
				for (let x = cx - 7; x <= cx + 7; x++) {
					const p = img.get(x, y)
					for (let k = 0; k < 3; k++) sum[k] += p[k]
					c++
				}
			out[t] = '#' + sum.map((s) => Math.round(s / c).toString(16).padStart(2, '0')).join('')
		}
		return out
	}
})()
