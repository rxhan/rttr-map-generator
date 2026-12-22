/*
 * Rechnet Karten in Hintergrund-Threads, damit die Oberfläche flüssig bleibt.
 * Die Worker entstehen aus dem Quelltext der schon geladenen Teile (S2_PARTS), weil Browser
 * bei file:// keine eigene Worker-Datei laden. Ohne Worker wird im Hauptthread gerechnet.
 */
'use strict'
;(() => {
	/** Läuft im Worker oder im Hauptthread. */
	const makeRunner = function () {
		let key = ''
		let last = null
		const open = ({ file }) => {
			const map = S2.readMap(file)
			return { cfg: { width: map.g.w, height: map.g.h }, map, warnings: S2.inspect(map), opened: true }
		}
		// cfg ist eine Einstellung für den Generator oder { id, file } mit einer geöffneten Kartendatei
		const build = (cfg) => {
			const k = cfg.file ? 'Datei ' + cfg.id : JSON.stringify(cfg, (name, v) => (name === 'data' ? undefined : v)) // Bilder erkennt man an ihrer id
			if (k !== key) {
				key = ''
				last = cfg.file ? open(cfg) : S2.generate(cfg)
				key = k
			}
			return last
		}
		return {
			map(cfg) {
				const r = build(cfg)
				const { g, paths, ways, zone, arable, walk, river, rockNode, given, ...map } = r.map
				return { cfg: { ...r.cfg, photo: null }, map, messages: r.opened ? r.warnings : [...r.warnings, ...S2.validate(r)] }
			},
			report: (cfg) => S2.analyze(build(cfg)),
			expansion: ({ task, type }) => S2.expansion(build(task), type),
			spread(cfg) {
				const r = build(cfg)
				return r.warnings.some((w) => w.level === 'error') || (r.plan && !(r.plan.met && r.plan.enough)) ? null : S2.analyze(r).spread
			},
		}
	}
	const workerMain = function (makeRunner) {
		const run = makeRunner()
		onmessage = ({ data: { op, cfg } }) => {
			try {
				postMessage({ value: run[op](cfg) })
			} catch (e) {
				postMessage({ error: e.message })
			}
		}
	}

	const size = Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 1))
	const pool = []
	const queue = []
	let local = null
	try {
		const src = S2_PARTS.map((f) => `;(${f})()`).join('\n') + `\n;(${workerMain})(${makeRunner})`
		const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
		for (let i = 0; i < size; i++) {
			const slot = { id: i, w: new Worker(url), job: null, used: 0 }
			slot.w.onmessage = ({ data }) => {
				const { ok, fail } = slot.job
				slot.job = null
				'error' in data ? fail(new Error(data.error)) : ok({ value: data.value, slot: slot.id })
				next()
			}
			// Der Worker selbst ließ sich nicht starten
			slot.w.onerror = (e) => {
				e.preventDefault()
				pool.splice(pool.indexOf(slot), 1)
				if (slot.job) queue.unshift(slot.job)
				next()
			}
			pool.push(slot)
		}
	} catch {
		pool.length = 0
	}

	function next() {
		while (queue.length) {
			const job = queue[0]
			if (!pool.length) {
				queue.shift()
				local ??= makeRunner()
				setTimeout(() => {
					try {
						job.ok({ value: local[job.op](job.cfg), slot: 0 })
					} catch (e) {
						job.fail(e)
					}
				})
				continue
			}
			const idle = pool.filter((s) => !s.job)
			if (!idle.length) return
			// Bevorzugt der gewünschte, sonst der zuletzt genutzte Worker: dessen Zwischenspeicher ist warm
			const slot = idle.find((s) => s.id === job.prefer) || idle.reduce((a, b) => (b.used > a.used ? b : a))
			queue.shift()
			slot.job = job
			slot.used = performance.now()
			slot.w.postMessage({ op: job.op, cfg: job.cfg })
		}
	}

	S2.jobs = {
		get threads() {
			return pool.length
		},
		run: (op, cfg, prefer = -1) =>
			new Promise((ok, fail) => {
				queue.push({ op, cfg: structuredClone(cfg), prefer, ok, fail })
				next()
			}),
	}
	/** Baut aus den übertragenen Feldern wieder eine vollständige Karte. */
	S2.reviveMap = (data, w, h) => Object.assign(Object.create(S2.GameMap.prototype), data, { g: S2.grid(w, h) })
})()
