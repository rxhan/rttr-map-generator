/*
 * Spielt gleiche KIs gegeneinander und zählt, wie oft welcher Startplatz vorn liegt. Auch auf exakt symmetrischem
 * Gelände kann ein Platz im Vorteil sein, weil die KI Bauplätze in fester Richtung sucht.
 *
 *   node testkarten/spielprobe.js <ai-battle>             Satz nachprüfen, schreibt spielprobe.json [Typ …]
 *   node testkarten/spielprobe.js <ai-battle> --waehlen   Seeds suchen, die auch diese Probe bestehen [Typ …]
 *
 * <ai-battle> ist das Programm aus s25client (extras/ai-battle). Beide Läufe nutzen verschiedene Zufallszahlen,
 * damit die Nachprüfung unabhängig von der Auswahl ist.
 */
'use strict'
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFile } = require('child_process')
const { TYPES, PARTS, make } = require('./erzeugen.js')

const GAMES = 24
const FRAMES = 120000
const LEAST = 7 // so oft muss jeder Startplatz mindestens vorn liegen; bei 24 fairen Partien misslingt das in 2 % der Fälle
const [program, ...rest] = process.argv.slice(2)
const mode = rest[0] === '--waehlen' ? rest.shift() : ''
const only = rest
if (!program) throw new Error('Pfad zu ai-battle fehlt')
const battle = path.resolve(program)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spielprobe-'))

let running = 0
const waiting = []
const slot = () => new Promise((ok) => (running < Math.max(1, os.cpus().length - 1) ? (running++, ok()) : waiting.push(ok)))
const done = () => (waiting.length ? waiting.shift()() : running--)

/** Land beider Spieler am Ende einer Partie JH gegen JH. */
async function play(map, seed) {
	await slot()
	try {
		const args = ['--map', map, '--ai', 'aijh', '--ai', 'aijh', '--maxGF', FRAMES, '--random_init', seed, '--random_ai_init', seed + 1000].map(String)
		const out = await new Promise((ok, fail) => execFile(battle, args, { cwd: tmp, maxBuffer: 1 << 28 }, (e, text) => (e ? fail(e) : ok(text))))
		const last = out.replace(/\x1b\[\d*[a-zA-Z]/g, '').split('\n').filter((l) => l.includes('AIJH')).slice(-2)
		const land = last.map((l) => +l.split('│')[2].replace(/\D/g, ''))
		if (land.length !== 2 || !(land[0] + land[1] > 0)) throw new Error(`Ergebnis von ${map} nicht lesbar`)
		return land
	} finally {
		done()
	}
}

async function probe(map, first) {
	const r = { partien: 0, platz1vorn: 0, landanteil1: 0 }
	const miss = () => r.partien - r.platz1vorn > GAMES - LEAST || r.platz1vorn > GAMES - LEAST
	// In Gruppen, damit klar schiefe Karten früh ausscheiden
	for (let k = 0; k < GAMES && !(mode && miss()); k += 6)
		for (const [a, b] of await Promise.all(Array.from({ length: 6 }, (_, j) => play(map, first + k + j)))) {
			r.partien++
			if (a > b) r.platz1vorn++
			r.landanteil1 += a / (a + b)
		}
	r.landanteil1 = Math.round((100 * r.landanteil1) / r.partien) / 100
	return { ...r, ok: !miss() }
}

async function main() {
	const types = Object.keys(TYPES).filter((t) => !TYPES[t].extra && (!only.length || only.includes(t)))
	if (mode === '--waehlen') {
		await Promise.all(types.map(async (type) => {
			const hit = []
			for (let seed = 1; seed <= 200 && hit.length < 2; seed++) {
				const { file, bad } = make(type, 0, seed)
				if (bad.length) continue
				const map = path.join(tmp, `${type}-${seed}.swd`)
				fs.writeFileSync(map, file)
				const r = await probe(map, 1)
				if (r.ok) hit.push(seed)
				console.log(type, seed, r.ok ? 'passt' : 'schief', `${r.platz1vorn} von ${r.partien}`, r.landanteil1)
			}
			console.log(type, 'Seeds', JSON.stringify(hit))
		}))
	} else {
		// Werte nicht geprüfter Karten bleiben stehen
		const target = path.join(__dirname, 'spielprobe.json')
		const all = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, 'utf8')) : {}
		await Promise.all(types.flatMap((type) => PARTS.map(async (part) => {
			const { ok, ...r } = await probe(path.join(__dirname, part, type + '.swd'), 501)
			all[`${part}/${type}.swd`] = r
			console.log(ok ? 'ok    ' : 'SCHIEF', `${part}/${type}.swd`, `${r.platz1vorn} von ${r.partien}`, r.landanteil1)
		})))
		const sorted = Object.fromEntries(Object.entries(all).sort())
		fs.writeFileSync(target, JSON.stringify(sorted, null, '\t') + '\n')
	}
}
main().finally(() => fs.rmSync(tmp, { recursive: true }))
