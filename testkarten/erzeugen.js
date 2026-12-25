/*
 * Erzeugt den festen Kartensatz, auf dem die Siegquote der KI gemessen wird.
 *
 *   node testkarten/erzeugen.js             Karten, Listen und Übersicht neu schreiben
 *   node testkarten/erzeugen.js --pruefen   nur vergleichen, ob dieselben Dateien entstehen
 *   node testkarten/erzeugen.js --suchen    für jeden Kartentyp die ersten passenden Seeds suchen
 *
 * Die endgültigen Seeds stammen aus spielprobe.js --waehlen: Grenzen aus TYPES, dazu ausgeglichene Partien gleicher KIs.
 */
'use strict'
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const crypto = require('crypto')

const root = path.join(__dirname, '..')
const ctx = vm.createContext({ console })
for (const f of ['core', 'photo', 'plan', 'generate', 'analyze', 'code']) vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' })
const S2 = vm.runInContext('S2', ctx)

/** Gilt für alle: feste alte Standardwerte, damit neue Voreinstellungen den Kartensatz nicht ändern. Punktsymmetrie bildet das Dreiecksgitter exakt ab, ohne Häfen entscheidet sich alles an Land. */
const BASE = { ...S2.OLD_DEFAULTS, symmetry: 'r2', layout: 'auto', harbors: false, author: 'rttr-ngen-bot', width: 128, height: 128, enemy: 68, players: 2 }

/** Zusätzlich für die Seekarten */
const SEA = { harbors: true, harborMax: 2, harborSpacing: 25, width: 160, height: 160 }

/*
 * cfg: Abweichungen von BASE. want: erlaubte Bereiche der Messwerte aus measure().
 * seeds: [Abstimmung, Kontrolle], das Ergebnis von spielprobe.js --waehlen.
 */
const TYPES = {
	referenz: {
		about: 'Mittlere Größe, mittlerer Abstand, übliche Rohstoffe. Vergleichspunkt für alle anderen.',
		cfg: {}, want: { sites: [1800, 2600], ore: [2500, 4500], stone: [300, 700], trees: [350, 700] }, seeds: [18, 28],
	},
	nah: {
		about: 'Kleine Karte, Gegner nah. Früher Druck und frühe Verteidigung.',
		cfg: { width: 96, height: 96, enemy: 44 }, want: { ore: [1200, 3000] }, seeds: [15, 22],
	},
	weit: {
		about: 'Große Karte, Gegner weit weg. Land nehmen und Wirtschaft aufbauen.',
		cfg: { width: 192, height: 192, enemy: 112 }, want: { ore: [5000, 9500] }, seeds: [9, 10],
	},
	erzarm: {
		about: 'Wenig Kohle, Eisen und Gold. Wenige Soldaten, jeder Bergbauplatz zählt.',
		cfg: { mountain: 9, richness: 35, gold: 5 }, want: { ore: [500, 1250], sites: [1800, 3200] }, seeds: [9, 40],
	},
	erzreich: {
		about: 'Viel Erz und Gold. Waffenproduktion und Beförderung lohnen sich.',
		cfg: { mountain: 30, richness: 95, gold: 22 }, want: { ore: [5000, 9000], gold: [800, 2000] }, seeds: [1, 6],
	},
	baustoffarm: {
		about: 'Wenig Bäume und Steine. Förster und sparsames Bauen sind nötig.',
		cfg: { trees: 12, rocks: 12, startKit: false }, want: { trees: [80, 260], stone: [40, 160] }, seeds: [1, 21],
	},
	engpass: {
		about: 'Gebirge zwischen den Spielern, nur schmale Durchgänge. Wenige Stellen sind zu halten oder zu brechen.',
		cfg: { mode: 'players', border: 'passes', contested: 'none', mountain: 24, edge: 'mountain' }, want: { gap: [4, 30] }, seeds: [10, 17],
	},
	huegelig: {
		about: 'Unebenes Gelände mit wenigen großen Bauplätzen. Platz ist knapp, die Wahl des Bauplatzes zählt.',
		cfg: { relief: 60, steep: 5, flat: 5, rough: 70 }, want: { sites: [700, 1200] }, seeds: [1, 14],
	},
	kueste: {
		about: 'Langer Landweg um das Meer herum, kurzer Seeweg. Schiffe sparen Zeit, die Partie bleibt aber auch an Land zu entscheiden.',
		cfg: { ...SEA, sea: 62, enemy: 48 }, want: { way: [80, 220], front: [1, 130], sail: [1, 50], port: [10, 26] }, seeds: [21, 85], sea: true,
	},
	kolonien: {
		about: 'Über Land verbunden, aber fast ohne Gold am Start. Gold liegt auf unbewohnten Inseln, die nur eine Expedition erreicht.',
		cfg: { ...SEA, sea: 50, enemy: 72, islands: 4, islandReward: 'gold', gold: 0, iron: 20, mountain: 14 }, want: { gold: [0, 200], isleGold: [150, 9999], port: [10, 26] }, seeds: [9, 33], sea: true,
	},
	inseln: {
		about: 'Jeder Spieler hat eine eigene Insel. Angriffe gehen nur per Schiff und nur mit dem Addon für Seeangriffe.',
		cfg: { ...SEA, oneLand: false, mode: 'players', border: 'water', contested: 'none', sea: 40, enemy: 72, mountain: 22 }, want: { way: [0, 0], sail: [15, 130], port: [10, 26] }, seeds: [17, 37], sea: true,
	},
	vier: {
		about: 'Vier Spieler, jeder gegen jeden. Zusatzkarte, nicht für die Siegquote im Duell.',
		cfg: { players: 4, symmetry: 'm4', width: 192, height: 192, enemy: 80 }, want: {}, seeds: [17, 20], extra: true,
	},
}
/** Mindestanforderungen an jede Karte, damit eine Partie überhaupt zu gewinnen ist. */
const ALWAYS = { spread: [0, 4], startSites: [100, 999], startDiff: [0, 4], coalWay: [1, 45], ironWay: [1, 45] }
const PARTS = ['abstimmung', 'kontrolle']

/** Breite der Landverbindung: so viele Knoten müsste man sperren, um zwei Startgebiete zu trennen. */
function gapBetween(map, a, b) {
	const { g, walk } = map
	const n = g.n
	const free = (i) => walk[i] || i === a || i === b
	const endA = new Uint8Array(n)
	const endB = new Uint8Array(n)
	g.disk(a, 9, (j) => (endA[j] = 1))
	g.disk(b, 9, (j) => (endB[j] = 1))
	// Jeder Knoten hat Eingang (2i) und Ausgang (2i+1), dazwischen passt ein Weg
	const next = new Int32Array(n).fill(-1)
	const prev = new Int32Array(n).fill(-1)
	const from = new Int32Array(2 * n)
	for (let flow = 0; ; flow++) {
		from.fill(-2)
		const queue = []
		for (let i = 0; i < n; i++) if (endA[i] && free(i)) { from[2 * i + 1] = -1; queue.push(2 * i + 1) }
		let end = -1
		for (let q = 0; q < queue.length && end < 0; q++) {
			const v = queue[q]
			const i = v >> 1
			const go = (w) => { if (from[w] === -2) { from[w] = v; queue.push(w) } }
			if (v & 1) {
				for (let d = 0; d < 6; d++) {
					const j = g.nb[i * 6 + d]
					if (!free(j) || endA[j] || next[i] === j) continue
					if (endB[j]) { end = v; break }
					go(2 * j)
				}
				if (!endA[i] && prev[i] >= 0) go(2 * i) // Fluss durch den Knoten zurücknehmen
			} else if (prev[i] >= 0) go(2 * prev[i] + 1)
			else go(2 * i + 1)
		}
		if (end < 0) return flow
		// Weg rückwärts eintragen, erst alte Kanten lösen, dann neue setzen
		const steps = []
		for (let v = end; v !== -1; v = from[v]) steps.push(v)
		steps.reverse()
		const add = []
		for (let k = 1; k < steps.length; k++) {
			const [u, v] = [steps[k - 1], steps[k]]
			if (u >> 1 === v >> 1) continue
			if (u & 1) add.push([u >> 1, v >> 1])
			else { next[v >> 1] = -1; prev[u >> 1] = -1 }
		}
		for (const [u, v] of add) { next[u] = v; prev[v] = u }
		next[end >> 1] = n // führt ins Zielgebiet
	}
}

/** Laufweg bis zum Treffpunkt der Gebiete, wenn beide Seiten Militärgebäude an Militärgebäude reihen. 0 = so kein Kontakt.
 * Vorsichtig geschätzt mit den kleinsten Gebäuden: Auch Karten mit 0 können an Land zu entscheiden sein. */
function landFront(map) {
	const site = Uint8Array.from(map.bq, (b) => (S2.isBuild(b) && (b & 7) >= 2 ? 1 : 0))
	const way = Math.max(...S2.contacts(map, map.paths, site, map.paths.map((d) => Float32Array.from(d, (v) => (v < 0 ? 1e9 : v)))))
	return Number.isFinite(way) ? way : 0
}

/** Weg zum nächsten eigenen Hafenplatz, Seeweg zwischen diesen Plätzen und Gold je Spieler auf Inseln ohne Startplatz. */
function seaWays(map) {
	const { g, hq, harbors, paths } = map
	const ports = hq.map((_, p) => harbors.filter((h) => paths[p][h] >= 0 && S2.nearestPlayer(paths, h) === p).sort((a, b) => paths[p][a] - paths[p][b])[0])
	if (ports.includes(undefined)) return { port: 999, sail: 999, isleGold: 0 }
	const from = []
	g.disk(ports[0], 3, (j) => map.isSea(j) && from.push(j))
	const way = g.bfs(from, (j) => map.isSea(j))
	let sail = 999
	g.disk(ports[1], 3, (j) => { if (way[j] >= 0) sail = Math.min(sail, way[j]) })
	const land = g.components((i) => map.walk[i])
	const home = new Set(hq.map((q) => land.id[q]))
	const served = new Set(harbors.map((h) => land.id[h]).filter((l) => !home.has(l)))
	let gold = 0
	for (let i = 0; i < g.n; i++) if (served.has(land.id[i]) && map.rockNode[i] && (map.res[i] & 0xf8) === S2.MINERALS.gold) gold += map.res[i] & 7
	return { port: Math.max(...ports.map((h, p) => paths[p][h])), sail, isleGold: Math.floor(gold / hq.length) }
}

function measure(res) {
	const { map } = res
	const a = S2.analyze(res)
	const { starts } = a.report
	const least = (f) => Math.min(...starts.map(f))
	const most = (f) => Math.max(...starts.map(f))
	const c = (k) => least((s) => s.closest[k])
	const ore = (k) => least((s) => s.closest.ore[k])
	return {
		way: least((s) => s.enemies[0]?.steps ?? 0), spread: a.spread,
		land: c('land'), sites: c('sites'), farms: c('farms'), trees: c('trees'), stone: c('stone'),
		coal: ore(0), iron: ore(1), gold: ore(2), granite: ore(3), ore: ore(0) + ore(1) + ore(2),
		coalWay: most((s) => s.mine[0] ?? 999), ironWay: most((s) => s.mine[1] ?? 999),
		startSites: least((s) => s.sites), startDiff: most((s) => s.sites) - least((s) => s.sites),
		gap: gapBetween(map, map.hq[0], map.hq[1]), front: landFront(map),
		...(res.cfg.harbors ? seaWays(map) : {}),
	}
}

/** Prüft die gespeicherte Datei Knoten für Knoten gegen ihr gedrehtes oder gespiegeltes Abbild. */
function asymmetry(file, symmetry) {
	const map = S2.readMap(new Uint8Array(file)) // Kopie, denn readMap verändert die Ebenen eines Node-Buffers
	const { img } = S2.symmetry(map.g.w, map.g.h, symmetry)
	let off = 0
	for (const im of img)
		for (let i = 0; i < map.g.n; i++) {
			const j = im[i]
			if (['h', 'objT', 'objI', 'res'].some((l) => map[l][i] !== map[l][j]) || map.walkable(i) !== map.walkable(j) || map.arable[i] !== map.arable[j]) off++
		}
	return off
}

function make(type, part, seed) {
	const t = TYPES[type]
	const cfg = { ...S2.DEFAULTS, ...BASE, ...t.cfg, seed, name: `KI ${type} ${'AB'[part]}` }
	const res = S2.generate(cfg)
	const file = Buffer.from(res.map.toFile())
	const m = measure(res)
	const bad = []
	for (const [k, [lo, hi]] of Object.entries({ ...ALWAYS, ...t.want })) if (!(m[k] >= lo && m[k] <= hi)) bad.push(`${k} ${m[k]} statt ${lo} bis ${hi}`)
	const enemy = { ...BASE, ...t.cfg }.enemy
	if (!t.want.way && Math.abs(m.way - enemy) > 4) bad.push(`Laufweg ${m.way} statt ${enemy}`)
	for (const w of [...res.warnings, ...S2.validate(res)]) if (w.level === 'warn' || w.level === 'error') bad.push(w.text)
	const off = asymmetry(file, cfg.symmetry)
	if (off) bad.push(`${off} Knoten nicht symmetrisch`)
	// Zuletzt genau die Bytes prüfen, die geschrieben werden
	try {
		const back = S2.parseSwd(new Uint8Array(file))
		if (back.players !== cfg.players || back.hq.some((q, p) => q !== res.map.hq[p])) bad.push('Startplätze in der Datei falsch')
	} catch (e) {
		bad.push(`Datei nicht ladbar: ${e.message}`)
	}
	return {
		file, bad,
		entry: {
			datei: `${PARTS[part]}/${type}.swd`, typ: type, teil: PARTS[part], spieler: cfg.players, groesse: `${cfg.width}x${cfg.height}`, seed,
			code: S2.encode(cfg), sha256: crypto.createHash('sha256').update(file).digest('hex'), start: res.map.hq.map((q) => [q % cfg.width, Math.floor(q / cfg.width)]), werte: m,
		},
	}
}

function table(list) {
	const head = ['Karte', 'Größe', 'Laufweg', 'Engste Stelle', 'Große Bauplätze', 'Bäume', 'Steine', 'Kohle', 'Eisen', 'Gold', 'Bauplätze am Start', 'Unterschied']
	const rows = list.map(({ datei, groesse, werte: w }) => [datei, groesse, w.way, w.gap, w.sites, w.trees, w.stone, w.coal, w.iron, w.gold, w.startSites, w.startDiff])
	if (list[0].see) {
		head.push('Weg zum Hafen', 'Seeweg', 'Gold auf Inseln')
		list.forEach(({ werte: w }, k) => rows[k].push(w.port, w.sail, w.isleGold))
	}
	return [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n')
}

const mode = process.argv[2]
if (require.main !== module) module.exports = { TYPES, PARTS, make }
else if (mode === '--suchen') {
	const only = process.argv.slice(3)
	for (const type of only.length ? only : Object.keys(TYPES)) {
		const hit = []
		const why = {}
		let seed = 1
		for (; seed <= 150 && hit.length < 2; seed++) {
			const { bad } = make(type, 0, seed)
			if (!bad.length) hit.push(seed)
			for (const b of bad) why[b.split(' ')[0]] = (why[b.split(' ')[0]] || 0) + 1
		}
		console.log(type.padEnd(12), JSON.stringify(hit), `nach ${seed - 1} Seeds, Ablehnungen:`, JSON.stringify(why))
	}
} else {
	let failed = 0
	const all = []
	for (const [type, t] of Object.entries(TYPES))
		t.seeds.forEach((seed, part) => {
			const { file, bad, entry } = make(type, part, seed)
			const target = path.join(__dirname, entry.datei)
			if (mode === '--pruefen') {
				if (!fs.existsSync(target) || !fs.readFileSync(target).equals(file)) bad.push('Datei weicht ab')
			} else {
				fs.mkdirSync(path.dirname(target), { recursive: true })
				fs.writeFileSync(target, file)
			}
			all.push({ ...entry, zusatz: !!t.extra, see: !!t.sea })
			failed += bad.length ? 1 : 0
			console.log(bad.length ? 'FEHLER' : 'ok    ', entry.datei, bad.join('; '))
		})
	if (mode !== '--pruefen') {
		const duel = all.filter((e) => !e.zusatz && !e.see)
		const lines = (list) => list.map((e) => e.datei + '\n').join('')
		for (const part of PARTS) {
			fs.writeFileSync(path.join(__dirname, part + '.txt'), lines(duel.filter((e) => e.teil === part)))
			fs.writeFileSync(path.join(__dirname, `see-${part}.txt`), lines(all.filter((e) => e.see && e.teil === part)))
		}
		fs.writeFileSync(path.join(__dirname, 'vier-spieler.txt'), lines(all.filter((e) => e.zusatz)))
		fs.writeFileSync(path.join(__dirname, 'karten.json'), JSON.stringify(all, null, '\t') + '\n')
		fs.writeFileSync(path.join(__dirname, 'KARTEN.md'), `# Messwerte der Testkarten\n\nVon \`erzeugen.js\` geschrieben. Mengen gelten je Spieler für das Land, das ihm näher liegt als dem Gegner.\n\n${table(all.filter((e) => !e.see))}\n\n## Seekarten\n\n${table(all.filter((e) => e.see))}\n\n${Object.entries(TYPES).map(([k, t]) => `- **${k}:** ${t.about}`).join('\n')}\n`)
	}
	console.log(`${all.length} Karten, ${failed} mit Fehlern`)
	process.exitCode = failed ? 1 : 0
}
