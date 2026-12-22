/* Geplante Spieldauer: Wann treffen sich die Spieler, und wie viele Rohstoffe brauchen sie bis zum Ende? */
// Als Funktion abgelegt, damit js/jobs.js denselben Code im Worker ausführen kann.
S2_PARTS.push(function () {
'use strict'
;(() => {
	const { clamp } = S2

	/*
	 * Gemessen an einer Partie mit fünf erfahrenen Spielern (Goldisland, 288 × 288, 5:14 h, RTTR 8.4),
	 * Auswertung: https://s25.y1r.nl/j/X6_AG0kIB5nf-wGMjJguzg/report/0
	 * Mittel je Spieler: [Minute, Wert]. FRONT ist der Laufweg vom Hauptquartier bis zur eigenen Grenze,
	 * die übrigen Kurven sind die bis dahin geförderten Mengen.
	 */
	const FRONT = [[0, 9], [15, 25], [30, 35], [45, 45], [60, 59], [75, 77], [90, 87], [105, 104], [120, 118]]
	const DEMAND = {
		stone: [[0, 0], [10, 4], [20, 24], [30, 61], [45, 148], [60, 256], [90, 400], [120, 612], [150, 857], [180, 1071], [240, 1251], [300, 1426]],
		coal: [[0, 0], [10, 0], [20, 10], [30, 34], [45, 108], [60, 216], [90, 638], [120, 1191], [180, 2071], [240, 3027], [300, 4007]],
		iron: [[0, 0], [10, 1], [20, 11], [30, 37], [45, 100], [60, 188], [90, 462], [120, 722], [180, 1206], [240, 1577], [300, 1994]],
		gold: [[0, 0], [45, 0], [60, 5], [75, 17], [90, 59], [120, 236], [180, 724], [240, 1332], [300, 1850]],
	}
	/** Anteil der Vorkommen im Gebiet, den die Spieler wirklich abgebaut haben. Gold war dort im Überfluss, der Wert ist geschätzt. */
	const USED = { stone: 0.85, coal: 0.75, iron: 0.7, gold: 0.6 }
	const KINDS = Object.keys(DEMAND)
	/** Tempo gegenüber dem Profi. Nur der Profi ist gemessen, die anderen sind Schätzwerte. */
	S2.LEVELS_OF_PLAY = { beginner: { label: 'Anfänger', pace: 0.45 }, advanced: { label: 'Fortgeschritten', pace: 0.7 }, pro: { label: 'Profi', pace: 1 } }

	/** Lineare Zwischenwerte, hinter dem letzten Punkt geht es mit dessen Steigung weiter. */
	const at = (curve, x) => {
		let k = 1
		while (k < curve.length - 1 && x > curve[k][0]) k++
		const [x0, y0] = curve[k - 1]
		const [x1, y1] = curve[k]
		return y0 + ((x - x0) * (y1 - y0)) / (x1 - x0)
	}
	/** Zeitpunkt, zu dem eine Kurve den Wert erreicht. */
	const when = (curve, y) => {
		let k = 1
		while (k < curve.length - 1 && y > curve[k][1]) k++
		const [x0, y0] = curve[k - 1]
		const [x1, y1] = curve[k]
		return y1 === y0 ? x1 : Math.max(0, x0 + ((y - y0) * (x1 - x0)) / (y1 - y0))
	}

	/** Rechnet Dauer und Spielstärke in Wege und Mengen um. Intern zählen Profi-Minuten. */
	S2.planOf = function (cfg) {
		if (!cfg.duration) return null
		const { pace, label } = S2.LEVELS_OF_PLAY[cfg.level]
		const end = cfg.duration * pace
		// In der gemessenen Partie kam der erste Kontakt nach rund 90 von 314 Minuten.
		// Kurze Partien brauchen anteilig mehr Zeit für den Aufbau.
		const meet = end / (0.9 + 0.008 * end)
		const need = {}
		for (const k of KINDS) need[k] = Math.ceil(at(DEMAND[k], end) / USED[k])
		return {
			minutes: cfg.duration, label, pace, end, need,
			meetAt: meet / pace, // angestrebter erster Kontakt in echten Minuten
			goal: at(FRONT, meet), // Laufweg bis zum angestrebten Treffpunkt
			limit: at(FRONT, end), // Laufweg, der bis zum Ende höchstens zu schaffen ist
		}
	}
	/*
	 * Seefahrt in Profi-Minuten. Die Häfen waren in derselben Partie nach 28 bis 63 Minuten fertig, im Mittel nach 47.
	 * Schiff mit Expedition und Bau des Hafens am Ziel sind geschätzt. Schiffe brauchen in RTTR 20 Takte je Feld.
	 */
	const PORT = 47
	const SHIP = 10
	const LANDING = 8
	const SAIL = 60 // Felder je Minute
	/** Frühester Gegnerkontakt per Schiff in echten Minuten. */
	S2.seaContact = (plan) => Math.ceil((PORT + SHIP + LANDING + 1) / plan.pace)

	/**
	 * Aufwand je Spieler und Feld, ausgedrückt als Laufweg der eigenen Grenze. Sind Spieler durch Wasser getrennt,
	 * zählen auch Landungen: eigener Hafen, Überfahrt, neuer Hafen und von dort die übliche Ausbreitung.
	 */
	S2.ways = function (map, paths) {
		const { g, hq, harbors } = map
		const { n } = g
		const out = paths.map((d) => Float32Array.from(d, (v) => (v < 0 ? 1e9 : v)))
		if (!harbors.length || hq.every((q) => paths[0][q] >= 0)) return out
		const isSea = new Uint8Array(n)
		for (let i = 0; i < n; i++) isSea[i] = map.isSea(i) ? 1 : 0
		const pier = harbors.map((h) => {
			const list = []
			g.disk(h, 2, (j) => isSea[j] && list.push(j))
			return list
		})
		const sail = pier.map((list) => (list.length ? g.bfs(list, (j) => isSea[j]) : null))
		const inland = harbors.map((h) => g.bfs([h], (j) => map.walk[j]))
		paths.forEach((d, p) => {
			harbors.forEach((to, b) => {
				if (d[to] >= 0) return
				let t = Infinity
				harbors.forEach((from, a) => {
					if (d[from] < 0 || !sail[a]) return
					const way = Math.min(...pier[b].map((j) => (sail[a][j] < 0 ? Infinity : sail[a][j])))
					t = Math.min(t, Math.max(PORT, when(FRONT, d[from]) + LANDING) + SHIP + way / SAIL + LANDING)
				})
				if (t === Infinity) return
				for (let i = 0; i < n; i++)
					if (inland[b][i] >= 0) out[p][i] = Math.min(out[p][i], Math.round(at(FRONT, t + when(FRONT, inland[b][i])) * 100) / 100)
			})
		})
		return out
	}

	const DETOUR = 1.15 // üblicher Umweg des Laufwegs gegenüber der Luftlinie
	S2.planDistance = (plan) => Math.round((2 * plan.goal) / DETOUR)

	/** Bergknoten, die ein Spieler für seine Erze braucht. */
	const rockNeed = (plan) => ((plan.need.coal + plan.need.iron + plan.need.gold) / 6) * 1.15

	/** Kartengröße, bei der Abstand und Bodenschätze zur Dauer passen. Das Seitenverhältnis bleibt. */
	S2.planSize = function (cfg) {
		const plan = S2.planOf(cfg)
		const dry = 1 - Math.min(cfg.sea, 70) / 100
		const each = Math.max(S2.planDistance(plan) ** 2 * 1.3, (rockNeed(plan) * 1.7) / 0.3 / dry)
		const ratio = clamp(cfg.width / cfg.height, 0.5, 2)
		const max = cfg.target === 'rttr' ? 512 : 256
		const step = (v) => clamp(Math.ceil(v / 16) * 16, 96, max)
		const hex = S2.SYMMETRIES[cfg.symmetry].hex ? 1.35 : 1 // dort ist nur ein Sechseck in der Mitte spielbar
		const n = each * cfg.players * hex
		return { width: step(Math.sqrt(n * ratio)), height: step(Math.sqrt(n / ratio)) }
	}

	/** Gebirgsanteil am Land in Prozent, der für die Erze nötig ist. */
	S2.planMountain = function (plan, cfg) {
		const land = Math.min((cfg.width * cfg.height * (1 - cfg.sea / 100) * 0.9) / cfg.players, 3 * plan.limit ** 2 * 0.6)
		return clamp(Math.ceil((rockNeed(plan) * 170) / land), 0, 45)
	}

	/**
	 * Laufweg je Spieler bis zum Treffpunkt mit dem ersten Gegner, Infinity ohne Kontakt.
	 * Gezählt wird nur Gelände, das sich mit einer Kette von Militärgebäuden erobern lässt.
	 */
	S2.contacts = function (map, paths, site, ways) {
		const { g, hq } = map
		const REACH = 8 // Radius der kleinsten Militärgebäude
		const group = new Int16Array(g.n).fill(-1)
		const seen = new Uint8Array(g.n)
		const id = hq.map(() => -1)
		const lands = g.components((i) => map.walk[i])
		;[...hq, ...map.harbors].forEach((q, p) => {
			if (group[q] >= 0) return (id[p] = group[q])
			id[p] = p
			seen[q] = 1
			const stack = [q]
			while (stack.length) {
				const i = stack.pop()
				g.disk(i, REACH, (j, d) => {
					if (lands.id[j] !== lands.id[q]) return
					if (group[j] < 0) group[j] = p
					if (!seen[j] && site[j] && d < REACH) {
						seen[j] = 1
						stack.push(j)
					}
				})
			}
		})
		const out = hq.map(() => Infinity)
		for (let a = 0; a < hq.length; a++)
			for (let b = a + 1; b < hq.length; b++) {
				let m = Infinity
				const x = ways[a]
				const y = ways[b]
				// Zu Fuß zählt nur das vom Hauptquartier aus eroberbare Gebiet, sonst das um einen Hafen
				for (let i = 0; i < g.n; i++)
					if (group[i] >= 0 && (paths[a][i] < 0 || group[i] === id[a]) && (paths[b][i] < 0 || group[i] === id[b])) m = Math.min(m, Math.max(x[i], y[i]))
				if (m >= 1e9) continue
				out[a] = Math.min(out[a], m)
				out[b] = Math.min(out[b], m)
			}
		return out
	}

	/** Feld für Feld: nächster Spieler und Laufweg dorthin. Gleich weit entfernte Felder gehören niemandem. */
	const territory = (map) => {
		const { n } = map.g
		const who = new Int8Array(n).fill(-1)
		const way = new Float32Array(n).fill(1e9)
		map.ways.forEach((d, p) => {
			for (let i = 0; i < n; i++)
				if (d[i] < way[i]) {
					way[i] = d[i]
					who[i] = p
				} else if (d[i] < 1e9 && d[i] === way[i]) who[i] = -1
		})
		return { who, way }
	}
	const amount = (map, k, i) => (k === 'stone' ? (map.isRock(i) ? map.objI[i] : 0) : map.rockNode[i] && (map.res[i] & 0xf8) === S2.MINERALS[k] ? map.res[i] & 7 : 0)

	/**
	 * Bringt Granitblöcke und Erze auf den Bedarf. An drei Zeitpunkten muss das bis dahin erreichbare Gebiet
	 * schon den Vorrat für die nächste Phase enthalten, damit Rohstoffe nicht erst am Kartenende liegen.
	 * Mit outer bleiben die ausgeglichenen Startgebiete unberührt.
	 */
	S2.supply = function ({ map, cfg, plan, sym, keep, river, R, outer = false }) {
		const { g } = map
		const inner = outer ? 30 : -1
		const { who, way } = territory(map)
		const M = S2.MINERALS
		const ores = ['coal', 'iron', 'gold'].filter((k) => cfg[k] > 0)
		const leads = [...new Set(map.hq.map((q) => map.hq.findIndex((r) => sym.rep[r] === sym.rep[q])))]
		const free = (i, trees) => (!map.objT[i] || (trees && map.isTree(i))) && map.arable[i] && !keep[i] && !river[i]
		for (const p of leads) {
			const mine = []
			for (let i = 0; i < g.n; i++) if (who[i] === p && way[i] <= plan.limit) mine.push(i)
			mine.sort((a, b) => R(80, a) - R(80, b) || a - b)
			let from = 0
			for (const part of [0.3, 0.55, 1]) {
				const t = plan.end * part
				const reach = at(FRONT, t)
				const zone = mine.filter((i) => way[i] <= reach)
				const inZone = (i) => who[i] === p && way[i] <= reach
				/** So oft zählt eine Änderung an i, weil symmetrische Knoten im selben Gebiet liegen können. */
				const times = (i) => sym.images(i).filter(inZone).length
				// Etwas Reserve, weil die Gebiete symmetrischer Spieler am Rand leicht abweichen können
				const want = (k) => (at(DEMAND[k], Math.min(plan.end, t * 1.35)) / USED[k]) * 1.06
				const have = (k) => zone.reduce((s, i) => s + amount(map, k, i), 0)

				/* Steine: erst vorhandene Haufen vergrößern, dann neue Steinfelder anlegen */
				let lack = want('stone') - have('stone')
				for (const i of zone) {
					if (lack <= 0) break
					if (way[i] <= inner) continue
					const q = amount(map, 'stone', i)
					if (!q || q > 5) continue
					const more = Math.min(6 - q, Math.ceil(lack))
					for (const j of sym.images(i)) map.objI[j] = q + more
					lack -= more * times(i)
				}
				// Reicht der Platz am Rand des Gebiets nicht, folgen Waldstücke und dann das nähere Umland
				for (const [trees, wide, space] of [[false, false, 4], [true, false, 4], [true, true, 3]]) {
					for (const c of zone) {
						if (lack <= 0) break
						if (way[c] < 11 || way[c] <= inner + 2 || (!wide && way[c] < from - 6) || !free(c, trees)) continue
						// Nur auf offenem Land, damit kein Durchgang zugestellt wird
						let open = true
						g.disk(c, space, (j) => (open &&= !!map.walk[j]))
						if (!open) continue
						g.disk(c, 2, (j, d) => {
							if (lack <= 0 || !free(j, trees) || R(81, j) < d * 0.12) return
							const q = 6 - d - Math.floor(R(82, j) * 2)
							const count = times(j)
							for (const x of sym.images(j)) map.setGranite(x, R(83, j) < 0.5 ? 0 : 1, q)
							lack -= q * count
						})
					}
				}

				/* Erze: Vorkommen anreichern, leeren Fels füllen, zuletzt Überschüsse umwandeln */
				const total = Object.fromEntries([...ores, 'granite'].map((k) => [k, zone.reduce((s, i) => s + amount(map, k, i), 0)]))
				const rock = zone.filter((i) => map.rockNode[i] && way[i] > inner)
				const set = (i, k, q) => sym.images(i).forEach((j) => (map.res[j] = q ? M[k] + q : 0))
				const beside = (i, k) => {
					let c = 0
					for (let d = 0; d < 6; d++) if ((map.res[g.nb[i * 6 + d]] & 0xf8) === M[k]) c++
					return c
				}
				for (const k of ores) {
					const target = want(k)
					for (const i of rock) {
						if (total[k] >= target) break
						const q = amount(map, k, i)
						if (!q || q === 7) continue
						const add = Math.min(7 - q, Math.ceil(target - total[k]))
						set(i, k, q + add)
						total[k] += add * times(i)
					}
					// Adern wachsen am Rand, damit gleiche Erze beisammen bleiben
					for (let near = 2; near >= 0; near--)
						for (let again = true; again && total[k] < target; ) {
							again = false
							for (const i of rock) {
								if (total[k] >= target) break
								const old = Object.keys(total).find((m) => (map.res[i] & 0xf8) === M[m] && map.res[i] & 7)
								if (old === k || beside(i, k) < near) continue
								const loss = old ? amount(map, old, i) * times(i) : 0
								if (old && old !== 'granite' && total[old] - loss < want(old) * 1.02) continue
								if (old) total[old] -= loss
								const q = 6 + Math.round(R(84, i))
								set(i, k, q)
								total[k] += q * times(i)
								again = true
							}
						}
				}
				from = reach
			}

			/* Weit mehr als nötig wird ausgedünnt. Der Puffer reicht für mindestens 45 Profi-Minuten Verlängerung. */
			for (const k of outer ? [] : ['stone', ...ores]) {
				const cap = Math.max(plan.need[k] * 1.5, at(DEMAND[k], plan.end + 45) / USED[k])
				const sum = mine.reduce((s, i) => s + amount(map, k, i), 0)
				if (sum <= cap) continue
				for (const i of mine) {
					const q = amount(map, k, i)
					if (!q) continue
					const less = clamp(Math.floor((q * cap) / sum + R(85, i)), 1, q)
					for (const j of sym.images(i)) k === 'stone' ? (map.objI[j] = less) : (map.res[j] = M[k] + less)
				}
			}
		}
	}

	/** Was die fertige Karte je Spieler hergibt, in echten Minuten. */
	S2.planReport = function ({ map, plan, contact, cfg }) {
		const { who, way } = territory(map)
		const kinds = KINDS.filter((k) => k === 'stone' || cfg[k] > 0)
		const have = map.hq.map(() => Object.fromEntries(kinds.map((k) => [k, 0])))
		for (let i = 0; i < map.g.n; i++) if (who[i] >= 0 && way[i] <= plan.limit) for (const k of kinds) have[who[i]][k] += amount(map, k, i)
		const players = have.map((h, p) => ({
			contact: Number.isFinite(contact[p]) ? Math.round(when(FRONT, contact[p]) / plan.pace) : null,
			have: h,
			lasts: Object.fromEntries(kinds.map((k) => [k, h[k] >= plan.need[k] ? plan.minutes : Math.min(plan.minutes, Math.floor(when(DEMAND[k], h[k] * USED[k]) / plan.pace))])),
		}))
		const cover = Math.min(1, ...have.flatMap((h) => kinds.map((k) => (plan.need[k] ? h[k] / plan.need[k] : 1))))
		return {
			...plan, kinds, players, cover,
			sea: map.hq.some((q) => map.paths[0][q] < 0),
			met: players.length < 2 || players.every((x) => x.contact !== null && x.contact <= plan.minutes),
			enough: cover >= 0.98,
		}
	}
})()
})
S2_PARTS.at(-1)()
