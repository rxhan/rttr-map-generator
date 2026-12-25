/* Auswertung: Balance-Bericht, Ausbreitungs-Simulation, Prüfung und Begleitskripte. */
// Als Funktion abgelegt, damit js/jobs.js denselben Code im Worker ausführen kann.
S2_PARTS.push(function () {
'use strict'
;(() => {
	const M = S2.MINERALS
	const ROUNDS = 24

	/** Bauplatz für die Auswertung: neben Bäumen erlaubt RTTR noch Hütten. */
	function siteLevels(map) {
		const lv = new Uint8Array(map.g.n)
		for (let i = 0; i < map.g.n; i++) if (S2.isBuild(map.bq[i])) lv[i] = map.bq[i] & 7
		for (const i of map.hutByTree) lv[i] = 2
		const { nb } = map.g
		for (let i = 0; i < map.g.n; i++) {
			if (!S2.isBlocker(map.objT[i], map.objI[i])) continue
			lv[i] = lv[nb[i * 6 + 1]] = 0 // dort steht das Objekt, beim Nachbarn oben links die Fahne im Weg
			for (const d of [3, 4, 5]) lv[nb[i * 6 + d]] = Math.min(lv[nb[i * 6 + d]], 3)
		}
		return lv
	}

	/**
	 * Vereinfachte Ausbreitung: Alle Spieler setzen reihum Militärgebäude an die Stelle,
	 * die am meisten neues Land bringt. Holz und Stein im eigenen Gebiet bestimmen das Tempo.
	 */
	function simulate(map, lv) {
		const { g, hq } = map
		const n = g.n
		const P = hq.length
		const owner = new Int8Array(n).fill(-1)
		const area = hq.map(() => 0)
		const have = hq.map(() => ({ tree: 0, rock: 0, coal: 0, iron: 0, gold: 0, granite: 0 }))
		const first = hq.map(() => ({ coal: null, iron: null, gold: null, contact: null }))
		const posts = hq.map((q) => [q])
		const stock = hq.map(() => 3)
		const growth = hq.map(() => [])
		const touch = (p, i) => {
			owner[i] = p
			area[p]++
			const s = have[p]
			if (map.isTree(i)) s.tree++
			if (map.isRock(i)) s.rock += map.objI[i]
			const q = map.res[i] & 7
			const k = map.res[i] & 0xf8
			if (map.rockNode[i] && q) for (const m in M) if (M[m] === k) s[m] += q
		}
		// Landgewinn je Bauplatz wird zwischengespeichert und nur in der Nähe neuer Gebiete neu berechnet
		const gain = new Float32Array(n).fill(-1)
		const own = hq.map(() => [])
		const met = hq.map(() => false)
		const claim = (p, at, r) => {
			// Feindkontakt: Militärgebäude zweier Spieler in Reichweite
			posts.forEach((list, o) => {
				if (o !== p && !(met[p] && met[o]) && list.some((x) => g.dist(x, at) <= 19)) met[p] = met[o] = true
			})
			g.disk(at, r, (j) => {
				if (owner[j] >= 0) return
				touch(p, j)
				if (lv[j] >= 2 && map.paths[p][j] >= 0) own[p].push(j)
			})
			g.disk(at, r + 9, (j) => (gain[j] = -1))
		}
		const gainAt = (i) => {
			if (gain[i] < 0) {
				let v = 0
				g.disk(i, lv[i] >= 3 ? 9 : 8, (j) => {
					if (owner[j] < 0 && map.walk[j]) v += map.rockNode[j] ? 1.6 : 1
				})
				gain[i] = v
			}
			return gain[i]
		}
		hq.forEach((q, p) => claim(p, q, 9))
		for (let t = 1; t <= ROUNDS; t++) {
			const order = hq.map((_, p) => (p + t) % P)
			for (const p of order) {
				const s = have[p]
				// Tempo: Grundproduktion durch Förster, dazu Bäume und Steine
				stock[p] += 0.35 + Math.min(0.5, s.tree / 220) + Math.min(0.5, s.rock / 110)
				while (stock[p] >= 1) {
					let best = -1
					let bv = 6
					// Plätze ohne nennenswerten Gewinn scheiden dauerhaft aus, freies Land wird nie mehr
					own[p] = own[p].filter((i) => gainAt(i) > 6)
					for (const i of own[p]) {
						const v = gain[i] - map.paths[p][i] * 0.15
						if (v > bv) {
							bv = v
							best = i
						}
					}
					if (best < 0) {
						stock[p] = 0
						break
					}
					posts[p].push(best)
					claim(p, best, lv[best] >= 3 ? 9 : 8)
					stock[p]--
				}
				for (const m of ['coal', 'iron', 'gold']) if (first[p][m] === null && s[m] >= 25) first[p][m] = t
				if (first[p].contact === null && met[p]) first[p].contact = t
			}
			area.forEach((a, p) => growth[p].push(a))
		}
		return { owner, area, first, posts, growth }
	}

	S2.analyze = function (result) {
		const { map } = result
		const { g, hq } = map
		const lv = siteLevels(map)
		const zone = S2.homeZone(map)
		const stats = hq.map((q, p) => ({
			player: p + 1,
			castle: 0,
			house: 0,
			hut: 0,
			mine: 0,
			farm: 0,
			tree: 0,
			rock: 0,
			coal: 0,
			iron: 0,
			gold: 0,
			granite: 0,
			fish: 0,
			game: 0,
			harbor: 0,
			enemy: Infinity,
		}))
		for (let i = 0; i < g.n; i++) {
			// Fische liegen im Wasser, zählen also zum nächsten Ufer
			let p = zone[i]
			if (p < 0 && map.res[i] === 0x87) for (let k = 0; k < 6 && p < 0; k++) p = zone[g.nb[i * 6 + k]]
			if (p < 0) continue
			const s = stats[p]
			if (lv[i] === 4) s.castle++
			else if (lv[i] === 3) s.house++
			else if (lv[i] === 2) s.hut++
			if (S2.isMine(map.bq[i])) s.mine++
			if (map.arable[i] && !map.objT[i]) s.farm++
			if (map.isTree(i)) s.tree++
			if (map.isRock(i)) s.rock += map.objI[i]
			if (map.res[i] === 0x87) s.fish += 4 // RTTR rechnet je Knoten mit 4 Fischen
			if (map.animal[i] && map.animal[i] !== 5) s.game++
			const k = map.res[i] & 0xf8
			if (map.rockNode[i]) for (const m in M) if (M[m] === k) s[m] += map.res[i] & 7
		}
		map.harbors.forEach((i) => {
			const p = S2.nearestPlayer(map.paths, i)
			if (p >= 0) stats[p].harbor++
		})
		hq.forEach((q, p) => {
			hq.forEach((r, o) => {
				if (o === p) return
				const d = map.paths[p][r]
				if (d > 0) stats[p].enemy = Math.min(stats[p].enemy, d)
			})
		})
		const sim = simulate(map, lv)
		const rel = (f) => {
			const v = stats.map(f)
			const mean = v.reduce((a, b) => a + b, 0) / v.length
			return v.map((x) => (mean ? Math.min(2, x / mean) : 1))
		}
		// Gewichtete Einzelwertungen, jeweils im Verhältnis zum Durchschnitt aller Spieler
		const parts = [
			['Bauland', 0.22, rel((s) => s.castle + s.house * 0.7 + s.hut * 0.35)],
			['Ausbreitung', 0.28, rel((s) => sim.area[s.player - 1])],
			['Erze', 0.22, rel((s) => s.coal + s.iron + s.gold * 2 + s.granite * 0.5)],
			['Holz', 0.1, rel((s) => s.tree + 30)],
			['Stein', 0.08, rel((s) => s.rock + 20)],
			['Nahrung', 0.1, rel((s) => s.farm + s.fish * 0.5 + s.game * 4 + 20)],
		]
		stats.forEach((s, p) => {
			s.score = Math.round(parts.reduce((a, [, w, v]) => a + w * v[p], 0) * 100)
			s.parts = Object.fromEntries(parts.map(([k, , v]) => [k, Math.round(v[p] * 100)]))
			s.first = sim.first[p]
			s.area = sim.area[p]
		})
		const scores = stats.map((s) => s.score)
		const spread = scores.length ? Math.max(...scores) - Math.min(...scores) : 0
		const grade = spread <= 6 ? 'sehr ausgewogen' : spread <= 14 ? 'ausgewogen' : spread <= 28 ? 'leicht unausgewogen' : 'unausgewogen'
		const report = S2.mapReport(result)
		return { stats, sim, spread, grade, zone, rounds: ROUNDS, report, plan: result.plan, checks: S2.checklist(result, report, spread) }
	}

	/* ---------- Ausbreitung nach Gebäudetyp ---------- */

	/** Radius, kleinster Bauplatz, Kosten und Besatzung wie in RTTR. */
	S2.MILITARY = {
		barracks: { label: 'Baracke', many: 'Baracken', radius: 8, site: 2, boards: 2, stones: 0, men: 2 },
		guardhouse: { label: 'Wachstube', many: 'Wachstuben', radius: 9, site: 2, boards: 2, stones: 3, men: 3 },
		watchtower: { label: 'Wachturm', many: 'Wachtürme', radius: 10, site: 3, boards: 3, stones: 5, men: 6 },
		fortress: { label: 'Wachburg', many: 'Wachburgen', radius: 11, site: 4, boards: 4, stones: 7, men: 9 },
	}

	/**
	 * Wie viele Militärgebäude braucht es, um das Land zu besetzen? Alle Spieler setzen reihum ein Gebäude dorthin,
	 * wo es am meisten freies Land gewinnt, bis sich keines mehr lohnt. type 'mixed' nimmt das größte, das auf den
	 * Bauplatz passt. Ist ein Hafen erobert, folgen freie Inseln am selben Meer. Mit geplanter Dauer zählt nur
	 * Gelände, das bis zum Ende zu schaffen ist.
	 */
	S2.expansion = function ({ map, plan }, type = 'mixed') {
		const { g, hq, harbors } = map
		const { n } = g
		const LEAST = 25 // weniger neue Felder lohnen kein Gebäude
		const lv = siteLevels(map)
		const kinds = Object.entries(S2.MILITARY).map(([key, k]) => ({ key, ...k }))
		const big = [...kinds].reverse()
		const kindAt = (i) => (type === 'mixed' ? big.find((k) => lv[i] >= k.site) : lv[i] >= S2.MILITARY[type].site ? kinds.find((k) => k.key === type) : null)
		const owner = new Int8Array(n).fill(-1)
		const land = g.components((i) => map.walk[i])
		const seas = harbors.length ? g.components((i) => map.isSea(i)) : null
		const seaOf = harbors.map((h) => {
			const s = new Set()
			g.disk(h, 2, (j) => seas.id[j] >= 0 && seas.list[seas.id[j]].size >= 128 && s.add(seas.id[j]))
			return s
		})
		const portAt = new Map(harbors.map((h, k) => [h, k]))
		const inTime = (p, i) => !plan || !map.ways || map.ways[p][i] <= plan.limit
		const players = hq.map((q) => ({
			posts: [], ports: [], used: Object.fromEntries(kinds.map((k) => [k.key, 0])), area: 0, boards: 0, stones: 0, men: 0, contact: null,
			lands: new Set([land.id[q]]), seas: new Set(), queue: [],
		}))
		const mil = new Uint8Array(n) // RTTR verlangt Abstand zwischen Militärgebäuden
		const gain = (i, r) => {
			let v = 0
			g.disk(i, r, (j) => (v += owner[j] < 0 && map.walk[j] ? 1 : 0))
			return v
		}
		// Nach Gewinn sortierte Fächer: Ein alter Wert ist nie zu klein und wird erst beim Herausnehmen neu berechnet
		const push = (s, i, v) => (s.queue[v] ??= []).push(i)
		const claim = (p, at, r) => {
			const s = players[p]
			let met = false
			mil[at] = 1
			g.disk(at, r, (j, d) => {
				if (owner[j] >= 0) {
					met ||= owner[j] !== p
					return
				}
				owner[j] = p
				if (map.walk[j]) s.area++
				if (portAt.has(j)) for (const x of seaOf[portAt.get(j)]) s.seas.add(x)
			})
			g.disk(at, r - 1, (j) => {
				if (owner[j] !== p || !s.lands.has(land.id[j]) || !inTime(p, j)) return
				const k = kindAt(j)
				if (k) push(s, j, 3 * k.radius * (k.radius + 1) + 1)
			})
			if (met)
				g.disk(at, r, (j) => {
					const o = owner[j]
					if (o < 0 || o === p) return
					s.contact ??= s.posts.length
					players[o].contact ??= players[o].posts.length
				})
		}
		const turn = (p) => {
			const s = players[p]
			for (let v = s.queue.length - 1; v >= LEAST; v--) {
				const box = s.queue[v]
				while (box?.length) {
					const i = box.pop()
					const k = kindAt(i)
					const now = gain(i, k.radius)
					if (now < v) {
						if (now >= LEAST) push(s, i, now)
						continue
					}
					let near = false
					g.disk(i, 4, (j) => (near ||= mil[j] === 1))
					if (near) continue
					s.posts.push(i)
					s.used[k.key]++
					s.boards += k.boards
					s.stones += k.stones
					s.men += k.men
					claim(p, i, k.radius)
					return true
				}
				s.queue.length = v
			}
			let best = -1
			let bv = LEAST - 1
			harbors.forEach((h, k) => {
				if (owner[h] >= 0 || s.lands.has(land.id[h]) || !inTime(p, h) || ![...seaOf[k]].some((x) => s.seas.has(x))) return
				const v = gain(h, 8)
				if (v > bv) {
					bv = v
					best = h
				}
			})
			if (best < 0) return false
			s.ports.push(best)
			s.lands.add(land.id[best])
			claim(p, best, 8)
			return true
		}
		hq.forEach((q, p) => claim(p, q, 9))
		for (let again = true; again; ) {
			again = false
			for (let p = 0; p < hq.length; p++) if (turn(p)) again = true
		}
		let all = 0
		let held = 0
		for (let i = 0; i < n; i++) {
			if (!map.walk[i] || !players.some((s, p) => s.lands.has(land.id[i]) && inTime(p, i))) continue
			all++
			if (owner[i] >= 0) held++
		}
		return {
			type, owner, limited: !!plan, cover: all ? held / all : 0,
			posts: players.map((s) => s.posts), ports: players.map((s) => s.ports),
			players: players.map(({ posts, ports, used, area, boards, stones, men, contact }) => ({ count: posts.length, ports: ports.length, used, area, boards, stones, men, contact })),
		}
	}

	/* ---------- Kartenanalyse ----------
	 * Nach map-analysis/rttr_map.py aus https://github.com/rxhan/rttr-replay-analyzer, mit Erlaubnis des Autors.
	 */

	const SITE = { NONE: 0, FLAG: 1, HUT: 2, HOUSE: 3, CASTLE: 4, MINE: 5 }
	const TREE = 1
	const STONE = 2
	const SINGLE = 3
	const BUILDING = 4
	const FLAG = 5
	const [W, NW, NE, E, SE, SW] = [0, 1, 2, 3, 4, 5]

	/** Bauplätze wie in RTTR, einschließlich der gesetzten Hauptquartiere. */
	S2.rttrSites = function (map) {
		const { g, h, objT, objI, t1, t2 } = map
		const { nb, n } = g
		const block = new Uint8Array(n)
		for (let i = 0; i < n; i++) {
			const t = objT[i]
			const k = objI[i]
			if (t >= 0xc4 && t <= 0xc6) block[i] = TREE
			else if (t === 0xcc || t === 0xcd) block[i] = STONE
			else if (t === 0xc8 || t === 0xc9) {
				if (S2.isBlocker(t, k)) block[i] = SINGLE
				if (k >= 0x2c && k <= 0x30) for (const d of [W, NW, NE]) block[nb[i * 6 + d]] = SINGLE
			}
		}
		for (const q of map.hq) {
			block[q] = BUILDING
			for (const d of [W, NW, NE]) block[nb[q * 6 + d]] = SINGLE
			block[nb[q * 6 + SE]] = FLAG
		}
		const B = (i, d) => block[nb[i * 6 + d]]
		const flagNear = (i) => {
			for (let d = 0; d < 6; d++) if (B(i, d) === FLAG) return true
			return false
		}
		// 1 = nass, 2 = unpassierbar, 4 = unfruchtbar, 8 = Berg
		const flags = new Uint16Array(n)
		for (let i = 0; i < n; i++) flags[i] = S2.flagsAround(g, t1, t2, i)
		const canFlag = (i) => !block[i] && !(flags[i] & 2) && !(flags[i] & 0x100) && !flagNear(i)
		const out = new Uint8Array(n)
		for (let i = 0; i < n; i++) {
			if (block[i] || flags[i] & 2 || flags[i] & 0x100) continue
			let cur = flags[i] & 0x800 ? SITE.MINE : flags[i] & (1 | 4 | 8) ? SITE.FLAG : SITE.CASTLE
			const down = h[nb[i * 6 + SE]] - h[i]
			if (cur === SITE.CASTLE) {
				let near = 0
				let ring = 0
				for (let d = 0; d < 6; d++) {
					const j = nb[i * 6 + d]
					near = Math.max(near, Math.abs(h[i] - h[j]))
					ring = Math.max(ring, Math.abs(h[i] - h[nb[j * 6 + d]]), Math.abs(h[i] - h[nb[j * 6 + ((d + 1) % 6)]]))
				}
				if (down > 1 || near > 3) cur = SITE.FLAG
				else if (ring > 2) cur = SITE.HUT
			} else if (cur === SITE.MINE && down > 3) cur = SITE.FLAG
			if (B(i, E) === FLAG || B(i, SW) === FLAG) continue
			let tree = false
			let stone = false
			let house = false
			for (let d = 0; d < 6; d++) {
				const b = B(i, d)
				if (b === TREE) tree = true
				if (b === STONE) stone = true
				const j = nb[i * 6 + d]
				if (block[nb[j * 6 + d]] === BUILDING || block[nb[j * 6 + ((d + 1) % 6)]] === BUILDING) house = true
			}
			if (stone) cur = SITE.FLAG
			else if (cur === SITE.CASTLE && tree) cur = SITE.HUT
			else if (cur === SITE.CASTLE && (B(i, W) || B(i, NW) || B(i, NE) || house)) cur = SITE.HOUSE
			if (cur === SITE.FLAG || (B(i, SE) !== FLAG && !canFlag(nb[i * 6 + SE]))) out[i] = flagNear(i) ? SITE.NONE : SITE.FLAG
			else out[i] = cur
		}
		return out
	}

	const ORE = Object.entries({ coal: 0x40, iron: 0x48, gold: 0x50, granite: 0x58 })
	const RADII = [15, 30, 50]

	S2.mapReport = function ({ map }) {
		const { g, h, hq, paths, walk } = map
		const { nb, n } = g
		const site = S2.rttrSites(map)
		const big = (i) => site[i] === SITE.HOUSE || site[i] === SITE.CASTLE
		// Wasser im Sinne der Fischer: auch Flachwasser, Riffe und in der Winterwelt Treibeis
		const wet = [5, 6, 0x13, ...(map.landscape === 2 ? [3] : [])]
		const isWater = (i) => S2.around(g, map.t1, map.t2, i).every((t) => wet.includes(t))
		const kind = new Int8Array(n).fill(-1)
		const fish = new Uint8Array(n)
		for (let i = 0; i < n; i++) {
			const k = ORE.findIndex(([, b]) => (map.res[i] & 0xf8) === b)
			if (k >= 0 && map.res[i] & 7) kind[i] = k
			if (map.res[i] > 0x80 && map.res[i] < 0x90 && isWater(i)) for (let d = 0; d < 6 && !fish[i]; d++) if (isWater(nb[i * 6 + d])) fish[i] = 1
		}
		const totals = { walkable: 0, trees: 0, stones: 0, stoneAmount: 0, fish: 0, deco: 0, harbors: map.harbors.length, low: 255, high: 0, ore: [0, 0, 0, 0], orePoints: [0, 0, 0, 0], animals: {} }
		for (let i = 0; i < n; i++) {
			if (walk[i]) totals.walkable++
			if (map.isTree(i)) totals.trees++
			if (map.isRock(i)) {
				totals.stones++
				totals.stoneAmount += map.objI[i]
			}
			if (map.objT[i] === 0xc8) totals.deco++
			totals.fish += fish[i]
			totals.low = Math.min(totals.low, h[i])
			totals.high = Math.max(totals.high, h[i])
			if (map.animal[i]) totals.animals[map.animal[i]] = (totals.animals[map.animal[i]] || 0) + 1
			if (kind[i] >= 0) {
				totals.ore[kind[i]] += map.res[i] & 7
				totals.orePoints[kind[i]]++
			}
		}

		const block = () => ({ land: 0, sites: 0, farms: 0, trees: 0, stone: 0, game: 0, ore: [0, 0, 0, 0] })
		const add = (b, i) => {
			b.land++
			if (big(i)) b.sites++
			if (site[i] === SITE.CASTLE && map.arable[i]) b.farms++
			if (map.isTree(i)) b.trees++
			if (map.isRock(i)) b.stone += map.objI[i]
			if (map.animal[i] && map.animal[i] !== 5) b.game++
			if (kind[i] >= 0) b.ore[kind[i]] += map.res[i] & 7
		}

		// Landmassen ab 30 Punkten
		const comp = g.components((i) => walk[i])
		const lands = comp.list.filter((c) => c.size >= 30).sort((a, b) => b.size - a.size).slice(0, 25).map((c) => ({ id: c.id, size: c.size, players: [], harbors: 0, ...block() }))
		const byId = new Map(lands.map((l) => [l.id, l]))
		for (let i = 0; i < n; i++) {
			const l = walk[i] && byId.get(comp.id[i])
			if (l) add(l, i)
		}
		hq.forEach((q, p) => byId.get(comp.id[q])?.players.push(p + 1))
		map.harbors.forEach((i) => byId.get(comp.id[i]) && byId.get(comp.id[i]).harbors++)

		const owners = new Uint8Array(n)
		const owner = new Int8Array(n).fill(-1)
		hq.forEach((q, p) => g.disk(q, 9, (j) => {
			owners[j]++
			owner[j] = p
		}))
		const own = (i, p) => owners[i] === 1 && owner[i] === p
		const inside = (i, p) => {
			if (!own(i, p)) return false
			for (let d = 0; d < 6; d++) if (!own(nb[i * 6 + d], p)) return false
			return true
		}
		const starts = hq.map((q, p) => {
			const d = paths[p]
			const s = { x: q % g.w, y: (q / g.w) | 0, ore: [null, null, null, null], mine: [null, null, null, null], fish: null, sites: 0, level: 0, radius: RADII.map(block), closest: block() }
			s.enemies = hq.map((r, o) => ({ player: o + 1, steps: d[r] })).filter((x, o) => o !== p && x.steps > 0).sort((a, b) => a.steps - b.steps).slice(0, 3)
			const least = (list, k, v) => {
				if (list[k] === null || v < list[k]) list[k] = v
			}
			g.disk(q, 9, (i) => {
				if (!big(i) || !inside(i, p) || !inside(nb[i * 6 + SE], p)) return
				s.sites++
				for (let k = 0; k < 6; k++) if (k !== SE && h[nb[i * 6 + k]] !== h[i]) return
				s.level++
			})
			for (let i = 0; i < n; i++) {
				const v = d[i]
				if (v < 0) continue
				RADII.forEach((r, k) => v <= r && add(s.radius[k], i))
				if (kind[i] >= 0) {
					least(s.ore, kind[i], v)
					if (site[i] === SITE.MINE) least(s.mine, kind[i], v)
				}
				if (s.fish === null || v < s.fish) for (let k = 0; k < 6; k++) if (fish[nb[i * 6 + k]]) s.fish = v
				if (paths.every((o, k) => k === p || o[i] < 0 || o[i] > v)) add(s.closest, i)
			}
			return s
		})
		return { totals, lands, starts, radii: RADII, size: [g.w, g.h], landscape: map.landscape }
	}

	/** Prüfliste: Was eine gute Karte ausmacht, jeweils mit gemessenem Wert. */
	S2.checklist = function ({ map, cfg, plan }, report, spread) {
		const { g } = map
		const out = []
		const add = (ok, label, value) => out.push({ ok, label, value })
		const span = (v) => (Math.min(...v) === Math.max(...v) ? `${v[0]}` : `${Math.min(...v)} bis ${Math.max(...v)}`)
		const { starts, totals, lands } = report
		const near = (k) => starts.map((s) => s.radius[1][k])
		if (plan) {
			const met = plan.players.map((p) => p.contact)
			if (met.length > 1) add(plan.met, 'Gegnerkontakt in der Spielzeit', met.includes(null) ? 'nicht für alle Spieler' : `nach etwa ${span(met)} von ${plan.minutes} Minuten${plan.sea ? ', teils per Schiff' : ''}`)
			const least = (k) => Math.min(...plan.players.map((p) => p.lasts[k]))
			const until = (list) => (list.every((k) => least(k) >= plan.minutes) ? `für ${plan.minutes} Minuten` : `nur für etwa ${Math.min(...list.map(least))} Minuten`)
			const ores = plan.kinds.filter((k) => k !== 'stone')
			add(least('stone') >= plan.minutes, 'Genug Steine', until(['stone']))
			if (ores.length) add(ores.every((k) => least(k) >= plan.minutes), 'Genug Erz für Bergwerke', until(ores))
		}
		if (starts.length > 1) {
			add(spread <= 14, 'Faire Startplätze', `${spread} Punkte Unterschied`)
			const d = starts.map((s) => s.enemies[0]?.steps).filter(Boolean)
			if (d.length === starts.length) add(Math.max(...d) <= Math.min(...d) * 1.2, 'Gegner gleich weit entfernt', `${span(d)} Schritte`)
			else add(null, 'Gegner gleich weit entfernt', 'teils nur per Schiff')
			const ore = starts.map((s) => s.radius[1].ore.reduce((a, b) => a + b, 0))
			add(Math.min(...ore) >= Math.max(...ore) * 0.75 && Math.min(...ore) > 0, 'Rohstoffe ähnlich verteilt', `${span(ore)} Erz in 30 Schritten`)
			const way = [0, 1, 2, 3].map((k) => starts.map((s) => s.mine[k] ?? s.ore[k])).filter((v) => v.some((x) => x !== null))
			const gap = way.length ? Math.max(...way.map((v) => (v.includes(null) ? 99 : Math.max(...v) - Math.min(...v)))) : 99
			add(gap <= 10, 'Rohstoffe ähnlich weit weg', gap === 99 ? 'nicht für alle erreichbar' : `höchstens ${gap} Schritte Unterschied`)
		}
		const farms = near('farms')
		if (farms.length) add(Math.min(...farms) >= 150, 'Platz für Bauernhöfe', `${span(farms)} große Plätze in 30 Schritten`)
		const woods = g.components((i) => map.isTree(i))
		const inWood = woods.list.reduce((s, c) => s + (c.size >= 5 ? c.size : 0), 0)
		if (totals.trees) add(inWood >= totals.trees * 0.85, 'Zusammenhängender Wald', `${Math.round((100 * inWood) / totals.trees)} % der Bäume in Gruppen`)
		let onRock = 0
		for (let i = 0; i < g.n; i++) if (map.rockNode[i] && map.isTree(i)) onRock++
		add(!onRock, 'Bergwerke frei von Bäumen', onRock ? `${onRock} Bäume im Weg` : 'keine Bäume')
		const share = lands.length ? Math.round((100 * lands[0].size) / totals.walkable) : 0
		add(share >= 60 ? true : cfg.oneLand ? false : null, 'Große Landmassen', `größte hat ${share} % des Landes`)
		const animals = Object.values(totals.animals).reduce((a, b) => a + b, 0)
		add(animals > 0, 'Tiere', `${animals}`)
		add(totals.deco > 0, 'Verzierungen', `${totals.deco}`)
		return out
	}

	/* ---------- Prüfung ---------- */

	/** Hinweise zu einer geöffneten Karte. */
	S2.inspect = function (map) {
		const out = []
		const { g, hq } = map
		const add = (level, text) => out.push({ level, text })
		if (!hq.length) add('warn', 'Die Karte hat keine Startplätze. Die Auswertung je Spieler entfällt.')
		const odd = new Set()
		for (let i = 0; i < g.n; i++) for (const t of [map.t1[i], map.t2[i]]) if (!S2.TEX[t]?.rttr) odd.add(t)
		if (odd.size) add('warn', `Texturen, die RTTR nicht kennt: ${[...odd].map((t) => '0x' + t.toString(16).padStart(2, '0')).join(', ')}. Sie zählen hier als unpassierbar.`)
		if (hq.length > 1 && hq.some((q) => map.paths[0][q] < 0)) add('info', 'Nicht alle Spieler sind über Land verbunden. Angriffe brauchen dann Schiffe.')
		return out
	}

	S2.validate = function ({ map, cfg }) {
		const out = []
		const file = map.toFile()
		if (cfg.target !== 's2') {
			try {
				S2.parseSwd(file)
				out.push({ level: 'ok', text: 'Datei entspricht den Laderegeln von RTTR.' })
			} catch (e) {
				out.push({ level: 'error', text: `RTTR würde diese Karte ablehnen: ${e.message}` })
			}
		}
		if (cfg.target !== 'rttr') {
			let steep = 0
			let high = 0
			for (let i = 0; i < map.g.n; i++) {
				if (map.h[i] > 60) high++
				for (let k = 0; k < 6; k++) if (Math.abs(map.h[i] - map.h[map.g.nb[i * 6 + k]]) > 5) steep++
			}
			if (high || steep) out.push({ level: 'error', text: 'Das Original verträgt nur Höhen bis 60 und Höhensprünge bis 5.' })
			const land = new Set(map.hq.map((i) => map.region[i]))
			if (land.size > 1) out.push({ level: 'warn', text: 'Im Original sind Karten mit Spielern auf verschiedenen Landmassen nur als Kampagne spielbar.' })
		}
		return out
	}

	/* ---------- Begleitskripte ---------- */

	const ascii = (s) => s.replace(/[^\x20-\x7e]/g, '').replace(/[\\"]/g, '')

	/** Lua-Skript für RTTR: hält die KI von Hafenplätzen fern. */
	S2.luaScript = function ({ map, cfg }) {
		const w = map.g.w
		const list = map.harbors.map((i) => `    {${i % w}, ${(i / w) | 0}}`).join(',\n')
		return `-- ${ascii(cfg.name)} (Seed ${cfg.seed})
-- Diese Datei muss genauso heissen wie die Karte und im selben Ordner liegen.

local harbors = {
${list}
}
local radius = ${cfg.barrierRadius}

function getRequiredLuaVersion()
    return 1
end

-- Ohne diese Angaben waeren die Einstellungen im Spielmenue gesperrt.
function getAllowedChanges()
    return {
        general = true, addonsAll = true, swapping = true, playerState = true,
        ownNation = true, ownColor = true, ownTeam = true,
        aiNation = true, aiColor = true, aiTeam = true
    }
end

-- Die KI baut in diesem Umkreis keine Militaergebaeude, Hafenplaetze bleiben frei.
function onStart(isFirstStart)
    local world = rttr:GetWorld()
    for _, pos in ipairs(harbors) do
        world:SetComputerBarrier(radius, pos[1], pos[2])
    end
end
`
	}

	/** Missionstext für die Original-Kampagne (MIS_00xx.RTX). */
	S2.missionScript = function ({ map }, slot = 0) {
		const w = map.g.w
		const L = ['[GLOBAL_MAP_SETTINGS]', `!GLOBAL_SET_MAP ${200 + slot}`]
		for (let p = 1; p < map.hq.length; p++) L.push(`!GLOBAL_ADD_COMPUTER_PLAYER ${p} ${[1, 2, 6, 9, 3, 10][p - 1]}`)
		for (const i of map.harbors) L.push(`!GLOBAL_SET_COMPUTER_BARRIER 10 ${i % w} ${(i / w) | 0}`)
		L.push(`!LOAD_MISSION_TEXTS ${slot + 1}`, '[MAPCOMMANDS]', '!ENABLE_ALL_HOUSES')
		const wares = [[0, 24], [1, 44], [2, 68], [3, 4], [6, 6], [8, 8], [11, 16], [12, 16], [18, 2], [17, 6], [19, 2], [20, 16], [21, 4]]
		// Gehilfen, Bauarbeiter, Planierer, Handwerker, Schützen
		const people = [[0, 26], [19, 5], [20, 3], [1, 4], [2, 1], [3, 2], [4, 1], [5, 2], [6, 1], [11, 5], [15, 2], [18, 1], [17, 1], [27, 3], [21, 3], [22, 46]]
		map.hq.forEach((i, p) => {
			L.push(`!SET_ACT_PLAYER ${p}`, `!SET_HOUSE 24 ${i % w} ${(i / w) | 0}`)
			for (const [a, b] of wares) L.push(`!ADD_WARE ${a} ${b}`)
			for (const [a, b] of people) L.push(`!ADD_PEOPLE ${a} ${b}`)
		})
		L.push('[ENDE]')
		return L.join('\r\n') + '\r\n'
	}
})()
})
S2_PARTS.at(-1)()
