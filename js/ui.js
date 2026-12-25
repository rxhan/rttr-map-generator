/* Bedienoberfläche */
'use strict'
;(() => {
	const $ = (id) => document.getElementById(id)
	const el = (tag, props = {}, ...kids) => {
		const e = Object.assign(document.createElement(tag), props)
		e.append(...kids)
		return e
	}
	const STORE = 's2-textursets'

	let cfg = { ...S2.DEFAULTS }
	let result = null
	let photo = null // Bildvorlage: { id, name, w, h, data, pMode, … }
	let opened = null // geöffnete Kartendatei: { id, name, file }
	let report = null
	let view = 'map'
	let scale = 0 // 0 = einpassen
	let timer = 0
	let sets = []
	try {
		sets = JSON.parse(localStorage.getItem(STORE)) || []
	} catch {}
	const activeSet = () => sets.find((s) => s.name === cfg.textureSet)

	/* ---------- Einstellungen ---------- */

	const sym = () => S2.SYMMETRIES[cfg.symmetry]
	const isPlayers = () => cfg.mode === 'players'
	const range = (key, label, min, max, step = 1, hint = '', on) => ({ type: 'range', key, label, min, max, step, hint, on })
	const pct = (key, label, max, hint, on, step = 1) => ({ ...range(key, label, 0, max, step, hint, on), unit: ' %' })
	const select = (key, label, options, hint = '', on) => ({ type: 'select', key, label, options, hint, on })
	const check = (key, label, hint = '', on) => ({ type: 'check', key, label, hint, on })
	const text = (key, label, max) => ({ type: 'text', key, label, max })

	const inMode = (...m) => !!photo && m.includes(photo.pMode)
	const onPhoto = (row, ...modes) => ({ ...row, photo: true, hide: () => !photo || (modes.length > 0 && !inMode(...modes)) })
	/** Was die Worker rechnen sollen. */
	const task = () => opened || (photo ? { ...cfg, photo } : cfg)

	/** Wer Erze, Steine oder Tiere verstellt, bekommt auch bei einem alten Kartencode die heutige Verteilung. */
	const modern = () => (cfg.classic = false)

	const PRESETS = {
		'': 'Vorlage wählen …',
		duel: 'Duell (2 Spieler, gedreht)',
		fair4: 'Faire Karte (4 Spieler, gespiegelt)',
		three: 'Drei Reiche (3 Spieler, 120°)',
		forts: 'Festungen mit Pässen (6 Spieler)',
		battle8: 'Große Schlacht (8 Spieler)',
		sea: 'Inselwelt mit Häfen (4 Spieler)',
		isles: 'Eigene Insel je Spieler (4 Spieler)',
		inland: 'Eigene Binnenmeere (4 Spieler)',
		wild: 'Wildnis (5 Spieler, zufällig)',
	}
	const PRESET_CFG = {
		duel: { players: 2, symmetry: 'r2', width: 128, height: 128 },
		fair4: { players: 4, symmetry: 'm4', width: 192, height: 192 },
		three: { players: 3, symmetry: 'r3', width: 176, height: 176, edge: 'sea' },
		forts: { players: 6, symmetry: 'r6', width: 224, height: 224, mode: 'players', border: 'passes', contested: 'gold', edge: 'mountain', sea: 14 },
		battle8: { players: 8, symmetry: 'm8', width: 256, height: 256, sea: 22 },
		sea: { players: 4, symmetry: 'none', width: 224, height: 224, sea: 55, oneLand: false, islands: 6, harborMax: 5, feature: 46 },
		isles: { players: 4, symmetry: 'none', width: 256, height: 256, sea: 30, oneLand: false, islands: 4, harborMax: 5, mode: 'players', border: 'water', contested: 'none' },
		inland: { players: 4, symmetry: 'm4', width: 224, height: 224, sea: 18, privateSeas: true },
		wild: { players: 5, symmetry: 'none', width: 208, height: 208, rivers: 7, lakes: 5, desert: 8, flowers: 12, cold: 6, swamp: 6 },
	}

	const FORM = [
		['Karte', true, [
			{ type: 'preset' },
			text('name', 'Name', 19),
			text('author', 'Autor', 19),
			select('target', 'Zielspiel', { rttr: 'Return to the Roots', both: 'RTTR und Original', s2: 'Nur Original' }, 'RTTR: bis 8 Spieler und 512×512. Original: bis 7 Spieler und 256×256.'),
			select('landscape', 'Landschaft', S2.LANDSCAPES),
			{ ...range('width', 'Breite', 64, 512, 16), max: () => (cfg.target === 'rttr' ? 512 : 256) },
			{ ...range('height', 'Höhe', 64, 512, 16), max: () => (cfg.target === 'rttr' ? 512 : 256) },
			select('edge', 'Kartenrand', { wrap: 'Offen (Karte ist rundum verbunden)', sea: 'Meer', mountain: 'Unpassierbares Gebirge' }, 'Offene Ränder gibt es nur in RTTR und nicht bei Drehung um 60° oder 120°. Die 8-fache Symmetrie braucht sie.'),
		]],
		['Bild als Vorlage', false, [
			{ type: 'photo' },
			onPhoto(select('pMode', 'So wird das Bild gelesen', { shape: 'Umriss: Motiv wird Land', colors: 'Farben: wie eine Landkarte', light: 'Helligkeit: dunkel tief, hell hoch' })),
			onPhoto(pct('pTrust', 'Bildtreue', 100, 'Niedrig: Der Generator darf für bessere Startgebiete und natürlichere Küsten stärker vom Bild abweichen.')),
			onPhoto(pct('pDetail', 'Detailgrad', 100)),
			onPhoto({ ...pct('pZoom', 'Bildgröße', 400), min: 30 }),
			onPhoto(range('pX', 'Nach rechts verschieben', -100, 100)),
			onPhoto(range('pY', 'Nach unten verschieben', -100, 100)),
			onPhoto(check('pBack', 'Hintergrund ist Meer', 'Alles in der Farbe des Bildrands, das mit ihm zusammenhängt.'), 'colors', 'light'),
			onPhoto(pct('pLevel', 'Empfindlichkeit', 100, 'Hoch: Auch Farben, die dem Hintergrund ähneln, zählen zum Motiv.'), 'shape'),
			onPhoto(check('pFill', 'Innenflächen füllen', 'Für Umrisslinien: Alles innerhalb der Linie wird Land.'), 'shape'),
			onPhoto(check('pInvert', 'Umkehren', 'Tauscht Motiv und Hintergrund oder hell und dunkel.'), 'shape', 'light'),
		]],
		['Spieler und Fairness', true, [
			{ ...range('players', 'Spielerzahl', 1, 8), max: () => (cfg.target === 'rttr' ? 8 : 7) },
			{ ...range('duration', 'Geplante Spieldauer', 0, 360, 30, 'Abstände und Rohstoffe richten sich nach der Dauer: Bis zum Ende trifft jeder auf mindestens einen Gegner, Steine und Erze reichen so lange.'), show: (v) => (v ? `${v >= 60 ? Math.floor(v / 60) + ' h' : ''}${v % 60 ? ` ${v % 60} min` : ''}`.trim() : 'ohne Vorgabe'), then: fitPlan },
			{ ...select('level', 'Spielstärke', Object.fromEntries(Object.entries(S2.LEVELS_OF_PLAY).map(([k, v]) => [k, v.label])), 'Profi: gemessen an einem Replay. Fortgeschritten: 70 %, Anfänger: 45 % dieses Tempos (geschätzt).', () => cfg.duration > 0), then: fitPlan },
			{ type: 'plan' },
			{ type: 'symmetry' },
			select('layout', 'Startplätze', { auto: 'Möglichst weit verteilt', hex: 'Sechseck', circle: 'Kreis', rect: 'Rechteck', triangle: 'Dreieck', line: 'Linie', custom: 'Selbst auf der Karte setzen' }, ''),
			{ type: 'custom' },
			{
				...range('enemy', 'Abstand zum nächsten Gegner', 0, 240, 4, 'In Feldern Luftlinie, für alle Spieler möglichst gleich. Ganz links: so weit wie möglich.', () => cfg.layout === 'auto' && cfg.players > 1 && !cfg.duration),
				max: () => Math.floor((Math.max(cfg.width, cfg.height) * 0.75) / 4) * 4,
				show: (v) => (v ? `${v} Felder` : 'maximal'),
			},
			{ ...pct('distance', 'Abstand zur Mitte', 95, '', () => !['auto', 'custom'].includes(cfg.layout) && cfg.symmetry === 'none'), min: 25 },
			check('oneLand', 'Alle Spieler über Land verbinden', 'Aus: Startplätze dürfen auf eigenen Inseln liegen.'),
			check('startKit', 'Garantierte Startrohstoffe', 'Jeder Spieler erhält einen Berg mit Kohle, Eisen und Gold, dazu Wald, Steine und einen Fischteich.'),
			check('balance', 'Rohstoffe ausgleichen', 'Gleicht Holz, Granit und Erze im Umkreis jedes Startplatzes an.'),
		]],
		['Gelände', false, [
			select('mode', 'Aufbau', { elevation: 'Nach Höhenlage', players: 'Nach Startplätzen' }, 'Nach Startplätzen: Grenzen und umkämpfte Rohstoffe entstehen zwischen den Spielern.'),
			select('border', 'Grenzen zwischen Spielern', { open: 'Offen', passes: 'Gebirge mit Pässen', blocked: 'Geschlossenes Gebirge', water: 'Wasser' }, '', isPlayers),
			select('contested', 'Umkämpfte Rohstoffe', { none: 'Keine', gold: 'Gold', mixed: 'Gold, Eisen und Kohle' }, '', isPlayers),
			pct('sea', 'Meer', 85, '', () => !photo || (inMode('light') && !photo.pBack)),
			pct('mountain', 'Gebirge (Anteil am Land)', 50, '', () => !inMode('colors')),
			pct('peak', 'Unpassierbare Gipfel', 40, 'Anteil am Gebirge', () => !inMode('colors')),
			range('feature', 'Größe der Strukturen', 16, 90),
			range('rough', 'Zerklüftung', 0, 100),
			range('relief', 'Höhenunterschiede', 8, 48),
			pct('flat', 'Ebenes Bauland', 100, 'Glättet Hügel außerhalb der Berge, das schafft Platz für Bauernhöfe.'),
			pct('bumpy', 'Eingeschränktes Bauland', 100, 'Kleine Buckel und einzelne Hindernisse auf freiem Land: An mehr Stellen passen nur kleine oder mittlere Gebäude. Mittlere Plätze gibt es nur für das Zielspiel Return to the Roots. Rund um die Startplätze bleibt alles frei.'),
			range('steep', 'Größte Steigung im Gebirge', 1, 5),
			pct('coastVariety', 'Vielfalt der Küsten', 100, 'Strände, Schilf, Wiesen und Steilküsten'),
		]],
		['Teilgebiete', false, [
			pct('forest', 'Wälder', 50, '', () => !inMode('colors', 'light')),
			pct('flowers', 'Blumenwiesen', 40, '', () => !inMode('colors')),
			pct('desert', 'Wüste', 40, 'nur Straßen, keine Gebäude', () => !inMode('colors')),
			pct('swamp', 'Sumpf', 40, '', () => !inMode('colors')),
			pct('cold', 'Kalte Gebiete', 40, '', () => !inMode('colors')),
		]],
		['Flüsse und Seen', false, [
			range('rivers', 'Flüsse', 0, 24),
			select('riverType', 'Art der Flüsse', { shallow: 'Flach (überquerbar und bebaubar)', deep: 'Tief (Hindernis mit Furten)' }, '', () => cfg.rivers > 0),
			check('riverLakes', 'Seen entlang der Flüsse', '', () => cfg.rivers > 0),
			range('lakes', 'Einzelne Seen', 0, 24),
		]],
		['Bergbau', false, [
			{ ...range('coal', 'Kohle', 0, 100, 1, 'Schmelzen und Schmieden brauchen je Eisenerz zwei Kohle, Münzen je Gold eine.'), then: modern },
			{ ...range('iron', 'Eisenerz', 0, 100), then: modern },
			{ ...range('gold', 'Gold', 0, 100), then: modern },
			{ ...range('granite', 'Granit im Berg', 0, 100, 1, 'Die vier Werte zählen im Verhältnis zueinander. Bei 0 gibt es keinen Granit für Bergwerke.'), then: modern },
			pct('richness', 'Ergiebigkeit', 100),
			{ ...pct('access', 'Bauplätze im Gebirge', 12, '0 % schaltet sie ab.', null, 0.5) },
			pct('mountTrees', 'Bäume im Gebirge', 30, 'Bäume auf Bergwerksflächen verhindern dort Bergwerke.'),
			pct('mountRocks', 'Steine im Gebirge', 30),
		]],
		['Bewuchs und Tiere', false, [pct('trees', 'Bäume', 100), pct('groves', 'Zusammenhängende Wälder', 100, 'Hoch: geschlossene Wälder. Niedrig: viele Einzelbäume.'), { ...pct('rocks', 'Steine', 100), then: modern }, { ...pct('animals', 'Tiere', 100), then: modern }, pct('deco', 'Dekoration', 100)]],
		['Seefahrt', false, [
			check('harbors', 'Hafenplätze setzen'),
			range('harborMax', 'Höchstens je Landmasse', 1, 12, 1, 'Leben mehr Spieler auf einer Landmasse, zählt deren Anzahl.', () => cfg.harbors),
			range('harborSpacing', 'Mindestabstand der Häfen', 8, 60, 1, '', () => cfg.harbors),
			range('harborHq', 'Mindestabstand zum Startplatz', 6, 40, 1, '', () => cfg.harbors),
			check('harborFirst', 'Umstrittene Häfen vermeiden', 'Jeden Hafen erreicht ein Spieler klar vor allen anderen. Den nächstgelegenen bekommt so immer sein Besitzer.', () => cfg.harbors),
			check('privateSeas', 'Eigenes Binnenmeer je Spieler', 'Die Insel darin erreicht nur, wer das Startgebiet besitzt.', () => cfg.harbors),
			range('islands', 'Belohnungsinseln im Meer', 0, 16),
			select('islandReward', 'Belohnung', { gold: 'Gold', mixed: 'Gold und Eisen', farm: 'Freies Bauland' }, '', () => cfg.islands > 0 || (cfg.harbors && cfg.privateSeas)),
		]],
		['Texturen', false, [{ type: 'textures' }]],
	]

	const updaters = []
	function buildForm() {
		const form = $('form')
		form.replaceChildren()
		updaters.length = 0
		for (const [title, open, rows] of FORM) {
			const d = el('details', { open }, el('summary', { textContent: title }))
			for (const r of rows) d.append(buildRow(r))
			form.append(d)
		}
		form.onsubmit = (e) => e.preventDefault()
	}

	function buildRow(r) {
		const box = el('div', { className: 'row' })
		const id = 'f-' + (r.key || r.type)
		const small = r.hint ? el('small', { textContent: r.hint }) : ''
		const of = () => (r.photo ? photo || S2.PHOTO_DEFAULTS : cfg)
		if (r.hide) updaters.push(() => (box.hidden = r.hide()))
		if (r.on) updaters.push(() => box.classList.toggle('off', !r.on()))
		const guard = (input) => r.on && updaters.push(() => (input.disabled = !r.on()))
		if (r.type === 'range') {
			const out = el('output')
			const show = r.show || ((v) => String(v).replace('.', ',') + (r.unit || ''))
			const input = el('input', { type: 'range', id, min: r.min, step: r.step })
			box.append(el('label', { htmlFor: id }, r.label, out), input, small)
			input.oninput = () => {
				of()[r.key] = +input.value
				r.then?.()
				out.textContent = show(of()[r.key])
				changed()
			}
			updaters.push(() => {
				input.max = typeof r.max === 'function' ? r.max() : r.max
				if (of()[r.key] > +input.max) of()[r.key] = +input.max
				input.value = of()[r.key]
				out.textContent = show(of()[r.key])
			})
			guard(input)
		} else if (r.type === 'select') {
			const input = el('select', { id })
			for (const [v, t] of Object.entries(r.options)) input.append(el('option', { value: v, textContent: t }))
			box.append(el('label', { htmlFor: id }, r.label), input, small)
			input.onchange = () => {
				of()[r.key] = r.key === 'landscape' ? +input.value : input.value
				if (r.key === 'landscape' || r.key === 'target') cfg.palette = null
				if (r.key === 'landscape') cfg.textureSet = undefined
				r.then?.()
				changed()
			}
			updaters.push(() => {
				input.value = of()[r.key]
				if (r.key === 'layout')
					for (const o of input.options) o.disabled = cfg.symmetry !== 'none' && !['auto', 'custom'].includes(o.value)
				if (r.key === 'edge') for (const o of input.options) o.disabled = o.value === 'wrap' ? cfg.target !== 'rttr' || !!sym().hex : !!sym().torus
			})
			guard(input)
		} else if (r.type === 'check') {
			box.className = 'row check'
			const input = el('input', { type: 'checkbox', id })
			box.append(el('label', { htmlFor: id }, input, r.label), small)
			input.onchange = () => {
				of()[r.key] = input.checked
				changed()
			}
			updaters.push(() => (input.checked = of()[r.key]))
			guard(input)
		} else if (r.type === 'text') {
			const input = el('input', { type: 'text', id, maxLength: r.max })
			box.append(el('label', { htmlFor: id }, r.label), input)
			input.oninput = () => {
				cfg[r.key] = input.value
				changed()
			}
			updaters.push(() => document.activeElement !== input && (input.value = cfg[r.key]))
		} else if (r.type === 'preset') {
			const input = el('select', { id })
			for (const [v, t] of Object.entries(PRESETS)) input.append(el('option', { value: v, textContent: t }))
			box.append(el('label', { htmlFor: id }, 'Vorlage'), input)
			input.onchange = () => {
				if (!input.value) return
				const { seed, name, author, landscape } = cfg
				cfg = { ...S2.DEFAULTS, seed, name, author, landscape, ...PRESET_CFG[input.value] }
				input.value = ''
				changed()
			}
		} else if (r.type === 'symmetry') {
			const input = el('select', { id })
			for (const [v, s] of Object.entries(S2.SYMMETRIES)) input.append(el('option', { value: v, textContent: s.label }))
			const btn = el('button', { type: 'button', textContent: 'Passend zur Spielerzahl' })
			const hint = el('small')
			box.append(el('label', { htmlFor: id }, 'Symmetrie'), input, hint, el('div', { className: 'btns' }, btn))
			const set = (v) => {
				cfg.symmetry = v
				if (v !== 'none' && !['auto', 'custom'].includes(cfg.layout)) cfg.layout = 'auto'
				changed()
			}
			input.onchange = () => set(input.value)
			btn.onclick = () => set(S2.autoSymmetry(cfg.players))
			updaters.push(() => {
				for (const o of input.options) o.disabled = cfg.target !== 'rttr' && !!S2.SYMMETRIES[o.value].torus
				input.value = cfg.symmetry
				btn.disabled = S2.autoSymmetry(cfg.players) === cfg.symmetry
				hint.textContent =
					cfg.symmetry === 'none'
						? ''
						: sym().hex
							? 'Die spielbare Fläche ist ein Sechseck in der Kartenmitte.'
							: cfg.players > sym().order
								? `Je ${sym().order} Startgebiete sind gleich aufgebaut, die Gruppen untereinander nur ähnlich.`
								: 'Alle Startgebiete sind gleich aufgebaut.'
			})
		} else if (r.type === 'custom') {
			const btn = el('button', { type: 'button', textContent: 'Plätze zurücksetzen' })
			const note = el('small')
			box.append(note, el('div', { className: 'btns' }, btn))
			btn.onclick = () => {
				cfg.custom = []
				changed()
			}
			updaters.push(() => {
				box.hidden = cfg.layout !== 'custom'
				const need = Math.ceil(cfg.players / sym().order)
				note.textContent = `In die Karte klicken setzt den nächsten Startplatz (${Math.min(cfg.custom.length, need)} von ${need}). ${sym().order > 1 ? 'Die übrigen ergeben sich aus der Symmetrie.' : 'Fehlende Plätze werden automatisch verteilt.'}`
			})
		} else if (r.type === 'textures') buildTextures(box)
		else if (r.type === 'photo') buildPhoto(box)
		else if (r.type === 'plan') {
			const note = el('small')
			const btn = el('button', { type: 'button', textContent: 'Kartengröße passend zur Dauer' })
			box.append(note, el('div', { className: 'btns' }, btn))
			btn.onclick = () => {
				fitPlan()
				changed()
			}
			updaters.push(() => {
				box.hidden = !cfg.duration
				if (box.hidden) return
				const plan = S2.planOf(cfg)
				const size = S2.planSize(cfg)
				note.textContent = `${cfg.players > 1 ? `Angestrebter erster Gegnerkontakt: nach etwa ${Math.round(plan.meetAt)} Minuten. ` : ''}Vorrat je Spieler: ${plan.need.stone} Steine, ${plan.need.coal} Kohle, ${plan.need.iron} Eisenerz, ${plan.need.gold} Gold.${cfg.players > 1 && !cfg.oneLand ? ` Auf Inselkarten trifft man sich per Schiff frühestens nach etwa ${S2.seaContact(plan)} Minuten${S2.seaContact(plan) > plan.minutes ? ', bei dieser Dauer verbindet der Generator die Spieler deshalb über Land' : ''}.` : ''}`
				btn.disabled = size.width === cfg.width && size.height === cfg.height
			})
		}
		return box
	}

	/** Kartengröße an die geplante Dauer anpassen. */
	function fitPlan() {
		if (cfg.duration) Object.assign(cfg, S2.planSize(cfg))
	}

	/* ---------- Bild als Vorlage ---------- */

	let photos = 0
	function buildPhoto(box) {
		const file = el('input', { type: 'file', accept: 'image/*', hidden: true, id: 'f-photo' })
		const load = el('button', { type: 'button' })
		const fit = el('button', { type: 'button', textContent: 'Motiv einpassen' })
		const drop = el('button', { type: 'button', textContent: 'Bild entfernen' })
		const thumb = el('canvas', { className: 'photo' })
		const hint = el('small')
		box.append(hint, thumb, el('div', { className: 'btns' }, load, fit, drop), file)
		load.onclick = () => file.click()
		file.onchange = () => {
			loadPhoto(file.files[0])
			file.value = ''
		}
		fit.onclick = () => {
			fitPhoto()
			changed()
		}
		drop.onclick = () => {
			photo = null
			changed()
		}
		let drawn = 0
		updaters.push(() => {
			load.textContent = photo ? 'Anderes Bild' : 'Bild wählen …'
			fit.hidden = drop.hidden = thumb.hidden = !photo
			hint.textContent = photo ? photo.name : 'Landkarte, Umriss oder Foto, auch per Ziehen ins Fenster. Das Bild bleibt auf deinem Rechner.'
			if (!photo || drawn === photo.id) return
			drawn = photo.id
			thumb.width = photo.w
			thumb.height = photo.h
			thumb.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(photo.data), photo.w, photo.h), 0, 0)
		})
	}
	/** Kartenmaße im Seitenverhältnis des Motivs, bei etwa gleicher Fläche. Das Motiv füllt die Karte bis auf einen Rand. */
	function fitPhoto() {
		const { w, h, box, framed } = photo
		const bw = box[2] - box[0] + 1
		const bh = box[3] - box[1] + 1
		const ratio = S2.clamp(bw / bh, 0.25, 4)
		const area = cfg.width * cfg.height * 0.866
		const max = cfg.target === 'rttr' ? 512 : 256
		const step = (v) => S2.clamp(Math.round(v / 16) * 16, 64, max)
		cfg.width = step(Math.sqrt(area * ratio))
		cfg.height = step(Math.sqrt(area / ratio) / 0.866)
		const fill = (x, y) => Math.min(cfg.width / x, (cfg.height * 0.866) / y)
		photo.pZoom = S2.clamp(Math.round((100 * (framed ? 0.92 : 1) * fill(bw, bh)) / fill(w, h)), 30, 400)
		photo.pX = Math.round((1 - (box[0] + box[2] + 1) / w) * 100)
		photo.pY = Math.round((1 - (box[1] + box[3] + 1) / h) * 100)
	}
	async function loadPhoto(f) {
		if (!f) return
		const url = URL.createObjectURL(f)
		try {
			const img = new Image()
			img.src = url
			await img.decode().catch(() => {
				throw new Error('Dieses Bildformat kann der Browser nicht lesen. PNG, JPG oder WebP funktionieren.')
			})
			const iw = img.naturalWidth || 512
			const ih = img.naturalHeight || 512
			const s = Math.min(1, 384 / Math.max(iw, ih))
			const w = Math.max(1, Math.round(iw * s))
			const h = Math.max(1, Math.round(ih * s))
			const ctx = el('canvas', { width: w, height: h }).getContext('2d', { willReadFrequently: true })
			ctx.imageSmoothingQuality = 'high'
			ctx.drawImage(img, 0, 0, w, h)
			const next = { ...S2.PHOTO_DEFAULTS, id: ++photos, name: f.name, w, h, data: new Uint8Array(ctx.getImageData(0, 0, w, h).data.buffer) }
			const { snow, ...advice } = S2.photoAdvice(next)
			photo = Object.assign(next, advice)
			cfg.symmetry = 'none'
			if (snow) cfg.landscape = 2
			if (next.framed) cfg.edge = 'sea' // sonst könnten Landbrücken über den Kartenrand laufen
			fitPhoto()
			$('f-photo').closest('details').open = true
			changed()
		} catch (e) {
			$('info').textContent = `${f.name}: ${e.message}`
		} finally {
			URL.revokeObjectURL(url)
		}
	}

	/* ---------- Texturen je Höhenstufe ---------- */

	const colorOf = (t) => activeSet()?.colors?.[t] || S2.TEX[t].colors[cfg.landscape]
	function buildTextures(box) {
		const setSel = el('select', { id: 'f-set' })
		const file = el('input', { type: 'file', accept: '.lbm,.bbm,.png,.bmp,.json', hidden: true })
		const save = el('button', { type: 'button', textContent: 'Set speichern' })
		const load = el('button', { type: 'button', textContent: 'Textur oder Set laden' })
		const exp = el('button', { type: 'button', textContent: 'Set exportieren' })
		const del = el('button', { type: 'button', textContent: 'Set löschen' })
		const reset = el('button', { type: 'button', textContent: 'Standardtexturen' })
		const levels = el('div')
		let drawn = ''
		box.append(
			el('label', { htmlFor: 'f-set' }, 'Textur-Set'),
			setSel,
			el('small', { textContent: 'Für eigene Grafiken eine TEX5, TEX6 oder TEX7.LBM (auch PNG/BMP) laden. Die Vorschau übernimmt deren Farben, die Datei bleibt auf deinem Rechner.' }),
			el('div', { className: 'btns' }, load, save, exp, del, reset),
			file,
			levels
		)
		const store = () => localStorage.setItem(STORE, JSON.stringify(sets))
		const put = (s) => {
			sets = sets.filter((x) => x.name !== s.name)
			sets.push(s)
			store()
			cfg.textureSet = s.name
			cfg.landscape = s.landscape
			cfg.palette = s.palette || null
			changed()
		}
		const askName = (d) => (prompt(S2.t('Name des Textur-Sets:'), S2.t(d)) || '').trim().slice(0, 40)
		setSel.onchange = () => {
			const s = sets.find((x) => x.name === setSel.value)
			cfg.textureSet = s?.name
			cfg.palette = s?.palette || null
			if (s) cfg.landscape = s.landscape
			changed()
		}
		save.onclick = () => {
			const name = askName(cfg.textureSet || 'Mein Set')
			if (name) put({ name, landscape: cfg.landscape, palette: cfg.palette, colors: activeSet()?.colors || {} })
		}
		exp.onclick = () => activeSet() && download(slug(cfg.textureSet) + '.json', JSON.stringify(activeSet(), null, 2), 'application/json')
		del.onclick = () => {
			sets = sets.filter((x) => x.name !== cfg.textureSet)
			store()
			cfg.textureSet = undefined
			changed()
		}
		reset.onclick = () => {
			cfg.palette = null
			changed()
		}
		load.onclick = () => file.click()
		file.onchange = async () => {
			const f = file.files[0]
			file.value = ''
			if (!f) return
			try {
				if (/\.json$/i.test(f.name)) put(cleanSet(JSON.parse(await f.text())))
				else {
					const colors = await S2.colorsFromTexture(f)
					const m = /tex([567])/i.exec(f.name)
					put({ name: f.name.replace(/\.\w+$/, ''), landscape: m ? +m[1] - 5 : cfg.landscape, palette: cfg.palette, colors })
				}
			} catch (e) {
				$('info').textContent = `„${f.name}“ konnte nicht geladen werden: ${e.message}`
			}
		}
		updaters.push(() => {
			const state = JSON.stringify([cfg.palette, cfg.landscape, cfg.target, cfg.textureSet, sets])
			if (state === drawn) return
			drawn = state
			setSel.replaceChildren(el('option', { value: '', textContent: 'Standard' }), ...sets.map((s) => el('option', { value: s.name, textContent: s.name })))
			setSel.value = activeSet() ? cfg.textureSet : ''
			del.disabled = exp.disabled = !activeSet()
			reset.disabled = !cfg.palette
			levels.replaceChildren()
			const cur = S2.normalize(cfg).pal
			for (const [lv, label] of Object.entries(S2.LEVELS)) {
				const chips = el('div', { className: 'chips' })
				for (const t of Object.values(S2.TEX)) {
					if (t.old || !S2.LEVEL_KINDS[lv].includes(t.kind) || (!t.rttr && cfg.target !== 's2')) continue
					const on = cur[lv].includes(t.id)
					const swatch = el('i')
					swatch.style.background = colorOf(t.id)
					const b = el('button', { type: 'button', className: 'chip', title: S2.KIND_INFO[t.kind] }, swatch, t.names[cfg.landscape])
					b.setAttribute('aria-pressed', on)
					b.onclick = () => {
						const next = on ? cur[lv].filter((x) => x !== t.id) : [...cur[lv], t.id]
						if (!next.length) return
						cfg.palette = { ...cur, [lv]: next }
						changed()
					}
					chips.append(b)
				}
				levels.append(el('div', { className: 'row' }, el('div', { className: 'cap' }, label), chips))
			}
			levels.append(el('small', { textContent: 'Mehrere Texturen je Stufe wechseln sich in Flecken ab. Was sie erlauben, steht im Hinweis beim Überfahren.' + (cfg.target === 's2' ? ' Sondertexturen funktionieren nur im Original.' : '') }))
		})
	}

	/** Nur bekannte Felder und gültige Werte aus fremden Dateien und Links übernehmen. */
	const cleanPalette = (p) => {
		if (!p || typeof p !== 'object') return null
		const out = {}
		for (const lv in S2.LEVELS) if (Array.isArray(p[lv])) out[lv] = p[lv].filter((t) => Number.isInteger(t) && S2.TEX[t])
		return out
	}
	const cleanSet = (s) => {
		if (!s || typeof s.name !== 'string') throw new Error('Das ist kein Textur-Set.')
		const colors = {}
		for (const t in S2.TEX) if (/^#[0-9a-f]{6}$/i.test(s.colors?.[t])) colors[t] = s.colors[t]
		return { name: s.name.slice(0, 40), landscape: S2.clamp(s.landscape | 0, 0, 2), palette: cleanPalette(s.palette), colors }
	}
	const cleanConfig = (raw) => {
		const out = { ...S2.DEFAULTS }
		const limits = {}
		const options = {}
		for (const [, , rows] of FORM)
			for (const r of rows) {
				if (r.type === 'range') limits[r.key] = [r.min, typeof r.max === 'function' ? 512 : r.max]
				if (r.type === 'select') options[r.key] = Object.keys(r.options)
			}
		for (const k in S2.DEFAULTS) {
			const v = raw[k]
			if (k === 'palette') out[k] = cleanPalette(v)
			else if (k === 'custom') {
				if (Array.isArray(v)) out[k] = v.filter((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger)).slice(0, 8)
			} else if (typeof v !== typeof S2.DEFAULTS[k]) continue
			else if (typeof v === 'number') {
				if (Number.isFinite(v)) out[k] = limits[k] ? S2.clamp(v, ...limits[k]) : v
			} else if (typeof v === 'string') {
				if (!options[k] || options[k].includes(v)) out[k] = v.slice(0, 19)
			} else out[k] = v
		}
		if (!Object.hasOwn(S2.SYMMETRIES, out.symmetry)) out.symmetry = 'none'
		return out
	}

	/* ---------- Ablauf ---------- */

	function changed() {
		opened = null // jede Änderung führt zurück zum Generator
		if (sym().torus) {
			if (cfg.target === 'rttr') cfg.edge = 'wrap'
			else cfg.symmetry = 'm4'
		}
		if (cfg.target !== 'rttr' || sym().hex) if (cfg.edge === 'wrap') cfg.edge = 'sea'
		cfg.players = Math.min(cfg.players, cfg.target === 'rttr' ? 8 : 7)
		updaters.forEach((u) => u())
		$('seed').value = cfg.seed
		want++
		pump()
	}

	function writeLink() {
		const code = S2.encode(cfg)
		history.replaceState(null, '', '#' + code)
		if (document.activeElement !== $('code')) $('code').value = code
	}

	/*
	 * Karten entstehen im Hintergrund. Mehrere Worker rechnen versetzt am jeweils neuesten Stand der Regler,
	 * damit beim Ziehen mehr Bilder kommen. Ein älteres Ergebnis ersetzt nie ein neueres.
	 */
	let want = 0 // Nummer der neuesten Einstellung
	let sent = 0 // zuletzt in Auftrag gegeben
	let shown = 0 // zuletzt angezeigt
	let flying = 0
	let lastSent = 0
	let pace = 0
	let took = 300 // übliche Rechenzeit, bestimmt den Versatz
	const waiting = []
	const settled = () => (shown === want ? Promise.resolve() : new Promise((r) => waiting.push(r)))
	function pump() {
		clearTimeout(pace)
		if (sent === want) return
		const lanes = Math.max(1, S2.jobs.threads - 1)
		if (flying >= lanes) return // der nächste fertige Auftrag ruft wieder auf
		const wait = flying ? lastSent + took / lanes - performance.now() : 0
		if (wait > 1) {
			pace = setTimeout(pump, wait)
			return
		}
		start(want)
	}
	async function start(id) {
		sent = id
		flying++
		const t = (lastSent = performance.now())
		document.body.classList.add('busy')
		let slot = -1
		let next = null
		let messages
		try {
			const job = await S2.jobs.run('map', task())
			slot = lastSlot = job.slot
			const { value } = job
			next = { cfg: value.cfg, map: S2.reviveMap(value.map, value.cfg.width, value.cfg.height) }
			messages = value.messages
		} catch (e) {
			messages = [{ level: 'error', text: e.message }]
			console.error(e)
		}
		const ms = performance.now() - t
		took = took * 0.6 + ms * 0.4
		flying--
		pump()
		if (id < shown) return
		shown = id
		result = next
		showMap(messages, ms)
		if (id !== want) return
		document.body.classList.remove('busy')
		waiting.splice(0).forEach((r) => r())
		clearTimeout(timer)
		timer = setTimeout(finish, 150, id, slot)
	}

	async function finish(id, slot) {
		if (id !== want) return
		if (!opened) writeLink()
		if (!result) return showReport()
		try {
			const { value } = await S2.jobs.run('report', task(), slot)
			if (id !== want) return
			report = value
			showReport()
			if (view === 'land' || view === 'report') draw()
		} catch (e) {
			console.error(e)
		}
	}

	function showMap(list, ms) {
		report = null
		document.body.classList.add('stale')
		document.body.classList.toggle('opened', !!opened)
		$('form').inert = !!opened
		$('opened').hidden = !opened
		$('openedName').textContent = opened && result ? [`Geöffnet: ${opened.name}`, result.map.name && `„${result.map.name}“`, result.map.author && `von ${result.map.author}`].filter(Boolean).join(' ') : ''
		const order = ['error', 'warn', 'ok', 'info']
		list.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level))
		$('messages').replaceChildren(...list.map((m) => el('li', { className: m.level, textContent: m.text })))
		$('save').disabled = !result
		const script = result && (cfg.target !== 's2' || result.map.harbors.length)
		$('saveScript').hidden = !script
		$('saveScript').textContent = cfg.target === 's2' ? 'Missionsskript (.rtx)' : 'Begleitskript (.lua)'
		const base = slug(cfg.name)
		$('exportHint').textContent = !result
			? ''
			: cfg.target === 's2'
				? 'Für eine Kampagne die Karte als MISS200.WLD und das Skript als MIS_0000.RTX ablegen.'
				: `Karte und, falls gewünscht, Skript nach „Return To The Roots\\MAPS“ in deinem Benutzerordner kopieren. Beide müssen gleich heißen (${base}). Das Skript stellst du im Bereich „Lua-Skript“ ein.`
		$('info').textContent = result ? `${result.cfg.width} × ${result.cfg.height} Felder, ${result.map.harbors.length} Häfen, ${opened ? 'gelesen' : 'berechnet'} in ${Math.round(ms)} ms` : ''
		draw()
	}

	const SITES = { 1: 'nur Fahne', 2: 'Hütte', 3: 'Haus', 4: 'Schloss', 5: 'Bergwerk' }
	const VIEWS = {
		map: ['Karte', (s) => [[s.tree, 'Baum'], [s.rock, 'Steine'], [s.harbor, 'Hafen']]],
		height: ['Höhen', () => [['#283c5a', 'tief'], ['#fae6c8', 'hoch']]],
		build: ['Bauplätze', () => [4, 3, 2, 5, 1].map((k) => [S2.SITE_COLORS[k], SITES[k]])],
		res: ['Rohstoffe', resLegend],
		land: ['Ausbreitung', () => []],
		report: ['Analyse', () => []],
		lua: ['Lua-Skript', () => []],
	}
	const ORES = { 0x40: 'Kohle', 0x48: 'Eisen', 0x50: 'Gold', 0x58: 'Granit im Berg' }
	function resLegend(s) {
		const { map } = result
		const num = (v) => v.toLocaleString('de-DE')
		const count = {}
		const sum = {}
		const game = {}
		let stones = 0
		for (let i = 0; i < map.g.n; i++) {
			if (map.isRock(i)) stones += map.objI[i]
			const k = map.res[i] & 0xf8
			count[k] = (count[k] || 0) + 1
			sum[k] = (sum[k] || 0) + (map.res[i] & 7)
			if (map.animal[i]) game[map.animal[i]] = (game[map.animal[i]] || 0) + 1
		}
		return [
			...Object.entries(ORES).map(([k, t]) => [s.res[k], `${t}: ${num(sum[k] || 0)}`]),
			[s.rockRes, `Steine: ${num(stones)}`],
			[s.res[0x80], `Fisch: ${num(count[0x80] || 0)} Punkte`],
			...(s.animals ? Object.keys(game).map((a) => [s.animals[a], `${S2.ANIMALS[a]}: ${game[a]}`]) : []),
		]
	}

	const STYLE_STORE = 's2-stil'
	let style = 'classic'
	try {
		if (Object.hasOwn(S2.STYLES, localStorage.getItem(STYLE_STORE))) style = localStorage.getItem(STYLE_STORE)
	} catch {}
	for (const [k, { label }] of Object.entries(S2.STYLES)) {
		const b = el('button', { type: 'button', textContent: label })
		b.dataset.v = k
		b.onclick = () => {
			style = k
			try {
				localStorage.setItem(STYLE_STORE, k)
			} catch {}
			draw()
			showReport()
		}
		$('styles').append(b)
	}
	for (const [k, [label]] of Object.entries(VIEWS)) {
		const b = el('button', { type: 'button', textContent: label })
		b.onclick = () => {
			view = k
			draw()
		}
		b.dataset.v = k
		$('views').append(b)
	}

	/* Ausbreitung nach Gebäudetyp, wird erst bei Bedarf berechnet */
	const POSTS = { ...Object.fromEntries(Object.entries(S2.MILITARY).map(([k, v]) => [k, v.label])), mixed: 'Gemischt' }
	let postType = 'mixed'
	let spread = null // { key, data }
	let asked = ''
	let lastSlot = -1
	for (const [k, label] of Object.entries(POSTS)) {
		const b = el('button', { type: 'button', textContent: label })
		b.dataset.v = k
		b.onclick = () => {
			postType = k
			draw()
		}
		$('posts').append(b)
	}
	const spreadKey = () => shown + ' ' + postType
	async function loadSpread() {
		const key = spreadKey()
		if (!report || shown !== want || asked === key) return
		asked = key
		try {
			const { value } = await S2.jobs.run('expansion', { task: task(), type: postType }, lastSlot)
			if (key !== spreadKey()) return
			spread = { key, data: value }
			if (view === 'land') draw()
		} catch (e) {
			console.error(e)
		} finally {
			if (asked === key) asked = '' // auch wenn inzwischen ein anderer Gebäudetyp gewählt ist
		}
	}
	function showSpread(s) {
		const box = $('spread')
		box.replaceChildren()
		$('spreadNote').textContent = !s
			? 'Ausbreitung wird berechnet …'
			: `${s.players.reduce((a, p) => a + p.count, 0)} Militärgebäude besetzen ${Math.round(s.cover * 100)} % des ${s.limited ? 'in der geplanten Zeit ' : ''}erreichbaren Landes.${s.type === 'mixed' ? ' Gemischt heißt: jeweils das größte Gebäude, das auf den Bauplatz passt.' : ''}`
		if (!s || !s.players.length) return
		const ports = s.players.some((p) => p.ports)
		const cols = [
			['Militärgebäude', (p) => p.count],
			...(s.type === 'mixed' ? Object.entries(S2.MILITARY).filter(([k]) => s.players.some((p) => p.used[k])).map(([k, m]) => [m.many, (p) => p.used[k]]) : []),
			...(ports ? [['Häfen auf Inseln', (p) => p.ports]] : []),
			['bis Gegnerkontakt', (p) => p.contact ?? '–'], ['Land', (p) => p.area], ['Bretter', (p) => p.boards], ['Steine', (p) => p.stones], ['Soldaten voll', (p) => p.men],
		]
		// Spieler nebeneinander, höchstens vier, damit die Tabelle in die schmale Spalte passt
		for (let from = 0; from < s.players.length; from += 4) {
			const part = s.players.slice(from, from + 4)
			box.append(el('table', {},
				el('thead', {}, el('tr', {}, el('th', { textContent: 'Spieler' }), ...part.map((_, k) => {
					const dot = el('span', { className: 'dot' })
					dot.style.background = S2.STYLES[style].players[from + k]
					return el('th', {}, dot, String(from + k + 1))
				}))),
				el('tbody', {}, ...cols.map(([name, value]) => el('tr', {}, el('td', { textContent: name }), ...part.map((p) => el('td', { textContent: value(p).toLocaleString('de-DE') })))))
			))
		}
	}

	/* ---------- Lua-Skript: eigener Bereich ---------- */
	const LUA_STORE = 's2-lua'
	let lua = null
	try {
		const raw = JSON.parse(localStorage.getItem(LUA_STORE))
		if (raw) lua = S2.luaClean(raw)
	} catch {}
	lua ??= S2.luaPreset('harbor', cfg)
	const luaUpdaters = []
	const luaText = () => (result ? S2.luaScript(result, lua) : '')
	function luaChanged(custom = true) {
		if (custom) delete lua.preset
		try {
			localStorage.setItem(LUA_STORE, JSON.stringify(lua))
		} catch {}
		for (const f of luaUpdaters) f()
		if (view === 'lua') $('luaCode').textContent = luaText()
	}
	function luaRow(f) {
		const id = 'lua-' + f.key
		const box = el('div', { className: 'row' })
		const small = f.hint ? el('small', { textContent: f.hint }) : ''
		let input
		if (f.type === 'select') {
			input = el('select', { id }, ...f.options.map(([v, t]) => el('option', { value: v, textContent: t })))
			box.append(el('label', { htmlFor: id }, f.label), input, small)
			input.onchange = () => {
				const before = lua[f.key]
				lua[f.key] = input.value
				f.change?.(lua, before, result?.map.hq.length ?? 8)
				luaChanged()
			}
			luaUpdaters.push(() => (input.value = lua[f.key]))
		} else if (f.type === 'check') {
			box.className = 'row check'
			input = el('input', { type: 'checkbox', id })
			box.append(el('label', { htmlFor: id }, input, f.label), small)
			input.onchange = () => {
				lua[f.key] = input.checked
				luaChanged()
			}
			luaUpdaters.push(() => (input.checked = lua[f.key]))
		} else if (f.type === 'num') {
			const out = el('output')
			input = el('input', { type: 'range', id, min: f.min, max: f.max, step: f.step })
			box.append(el('label', { htmlFor: id }, f.label, out), input, small)
			input.oninput = () => {
				lua[f.key] = +input.value
				out.textContent = input.value
				luaChanged()
			}
			luaUpdaters.push(() => {
				input.value = lua[f.key]
				out.textContent = lua[f.key]
			})
		} else if (f.type === 'text') {
			input = el('textarea', { id, rows: 3, maxLength: 600 })
			box.append(el('label', { htmlFor: id }, f.label), input, small)
			input.oninput = () => {
				lua[f.key] = input.value
				luaChanged()
			}
			luaUpdaters.push(() => document.activeElement !== input && (input.value = lua[f.key]))
		} else if (f.type === 'multi') {
			// Immer in fester Reihenfolge, unabhängig davon, was zuerst angeklickt wurde
			const order = f.groups.flatMap(([, options]) => options.map(([v]) => v))
			const choose = (test) => {
				lua[f.key] = order.filter(test)
				luaChanged()
			}
			const has = (v) => lua[f.key].includes(v)
			box.append(el('span', { className: 'cap', textContent: f.label }), small)
			for (const [title, options] of f.groups) {
				const chips = el('div', { className: 'chips' })
				if (title) {
					const mine = options.map(([v]) => v)
					const all = el('button', { type: 'button', className: 'all', textContent: 'alle' })
					all.onclick = () => {
						const on = !mine.every(has)
						choose((v) => (mine.includes(v) ? on : has(v)))
					}
					luaUpdaters.push(() => all.setAttribute('aria-pressed', mine.every(has)))
					box.append(el('div', { className: 'chipHead' }, el('span', { textContent: title }), all))
				}
				for (const [v, t] of options) {
					const b = el('button', { type: 'button', className: 'chip', textContent: t })
					b.onclick = () => choose((x) => (x === v ? !has(v) : has(x)))
					luaUpdaters.push(() => b.setAttribute('aria-pressed', has(v)))
					chips.append(b)
				}
				box.append(chips)
			}
		} else if (f.type === 'rows') {
			// Tabelle: eine Zeile je Spieler
			const body = el('tbody')
			for (let p = 0; p < f.count; p++) {
				const tr = el('tr', {}, el('th', { scope: 'row', textContent: p + 1 }))
				f.columns.forEach((name, c) => {
					const field = el('input', { type: 'number', min: 0, max: 999, step: 1, ariaLabel: `Spieler ${p + 1}: ${name}` })
					field.oninput = () => {
						const rows = Array.from({ length: f.count }, (_, k) => [...(lua[f.key][k] || [])])
						rows[p][c] = S2.clamp(Math.floor(+field.value) || 0, 0, 999)
						lua[f.key] = S2.luaBonusRows(rows)
						luaChanged()
					}
					const show = () => (field.value = lua[f.key][p]?.[c] || 0)
					field.onblur = show
					field.onfocus = () => field.select()
					luaUpdaters.push(() => document.activeElement !== field && show())
					tr.append(el('td', {}, field))
				})
				body.append(tr)
			}
			box.append(el('span', { className: 'cap', textContent: f.label }),
				el('div', { className: 'tablewrap' }, el('table', { className: 'rows' }, el('thead', {}, el('tr', {}, el('th', { textContent: 'Nr.' }), ...f.columns.map((t) => el('th', { textContent: t })))), body)), small)
		}
		if (f.show) luaUpdaters.push(() => (box.hidden = !f.show(lua)))
		if (f.when)
			luaUpdaters.push(() => {
				box.classList.toggle('off', !f.when(lua))
				if (input) input.disabled = !f.when(lua)
				for (const b of box.querySelectorAll('button')) b.disabled = !f.when(lua)
			})
		return box
	}
	function luaAddons(box, summary, title) {
		let count = 0
		for (const [group, list] of S2.LUA_ADDONS) {
			box.append(el('h4', { textContent: group }))
			for (const [key, label, options, def] of list) {
				const id = 'lua-addon-' + key
				const names = options || ['aus', 'an']
				const input = el('select', { id },
					el('option', { value: '', textContent: `nicht festlegen (Standard: ${names[def]})` }),
					...names.map((t, k) => el('option', { value: k, textContent: t })))
				input.onchange = () => {
					if (input.value === '') delete lua.addons[key]
					else lua.addons[key] = +input.value
					luaChanged()
				}
				luaUpdaters.push(() => {
					input.value = lua.addons[key] ?? ''
					input.closest('.row').classList.toggle('set', lua.addons[key] !== undefined)
				})
				box.append(el('div', { className: 'row' }, el('label', { htmlFor: id }, label), input))
			}
		}
		luaUpdaters.push(() => {
			count = Object.keys(lua.addons).length
			summary.textContent = count ? `${title} (${count} festgelegt)` : title
		})
	}
	/** Lädt ein gespeichertes Skript in die Bedienfelder. */
	async function openScript(f) {
		if (!f) return
		await settled() // Teams und Hafenplätze werden mit der angezeigten Karte verglichen
		view = 'lua'
		draw()
		const box = $('luaNote')
		const say = (bad, ...content) => {
			box.className = bad ? 'bad' : ''
			box.replaceChildren(...content)
			box.hidden = false
		}
		const p = (text) => el('p', { textContent: text })
		try {
			if (!result) throw new Error('Noch keine Karte berechnet.')
			if (f.size > 1e6) throw new Error('Die Datei ist zu groß für ein Lua-Skript.')
			const { config, foreign, otherMap } = S2.luaRead(await f.text(), result)
			lua = config
			luaChanged(false)
			const content = [p(`Geladen: ${f.name}`)]
			if (otherMap) content.push(p('Das Skript gehört zu einer anderen Karte. Hafenplätze und Teams gelten jetzt für die angezeigte Karte.'))
			if (foreign.length)
				content.push(p('Diese Zeilen kennt der Generator nicht. Sie fehlen im neuen Skript und müssen bei Bedarf von Hand wieder hinein:'),
					el('pre', { translate: false, textContent: foreign.map((x) => `${x.line}: ${x.text}`).join('\n') }))
			say(false, ...content)
		} catch (e) {
			say(true, p(`${f.name}: ${e.message}`))
		}
	}
	function buildLua() {
		const form = $('luaForm')
		const sel = el('select', { id: 'lua-preset' },
			el('option', { value: '', textContent: 'Eigene Einstellungen' }),
			...Object.entries(S2.LUA_PRESETS).map(([k, p]) => el('option', { value: k, textContent: p.label })))
		const hint = el('small')
		sel.onchange = () => {
			if (!sel.value) return
			lua = S2.luaPreset(sel.value, cfg)
			$('luaNote').hidden = true
			luaChanged(false)
		}
		luaUpdaters.push(() => {
			const p = S2.LUA_PRESETS[lua.preset]
			sel.value = p ? lua.preset : ''
			hint.textContent = p ? p.hint : 'Angepasst. Ein Set wählen setzt alle Werte darauf zurück.'
		})
		form.append(el('div', { className: 'row' }, el('label', { htmlFor: 'lua-preset' }, 'Set'), sel, hint))
		for (const sec of S2.LUA_FORM) {
			const summary = el('summary', { textContent: sec.title })
			const d = el('details', { open: !!sec.open }, summary)
			if (sec.hint) d.append(el('p', { className: 'note', textContent: sec.hint }))
			for (const f of sec.fields) d.append(luaRow(f))
			if (sec.type === 'addons') luaAddons(d, summary, sec.title)
			form.append(d)
		}
		$('luaCopy').onclick = async () => {
			try {
				await navigator.clipboard.writeText(luaText())
				$('luaCopy').textContent = 'Kopiert'
			} catch {
				$('luaCopy').textContent = 'Nicht möglich'
			}
			setTimeout(() => ($('luaCopy').textContent = 'Kopieren'), 1500)
		}
		$('luaSave').onclick = () => $('saveScript').click()
		$('luaOpen').onclick = () => $('luaFile').click()
		$('luaFile').onchange = () => {
			openScript($('luaFile').files[0])
			$('luaFile').value = ''
		}
		luaChanged(false)
	}
	buildLua()
	S2.onLanguage?.(() => luaChanged(false))

	const fitScale = () => {
		const s = $('scroller')
		const { width, height } = result.cfg
		return S2.clamp(Math.min((s.clientWidth - 4) / width, (s.clientHeight - 4) / (height * 0.866)), 1, 12)
	}
	const curScale = () => scale || fitScale()

	function draw() {
		for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.v === view)
		for (const b of $('styles').children) b.setAttribute('aria-pressed', b.dataset.v === style)
		$('scroller').classList.toggle('dark', style === 'analyzer')
		const canvas = $('map')
		const script = view === 'lua'
		const analysis = view === 'report'
		const land = view === 'land' && !!result
		$('land').hidden = !land
		for (const b of $('posts').children) b.setAttribute('aria-pressed', b.dataset.v === postType)
		const posts = land && spread?.key === spreadKey() ? spread.data : null
		if (land) {
			showSpread(posts)
			if (!posts) loadSpread()
		}
		$('scroller').hidden = analysis || script
		$('analysis').hidden = !analysis
		$('luaPane').hidden = !script
		$('styles').hidden = document.querySelector('.zoom').hidden = analysis || script
		if (script) {
			$('legend').textContent = ''
			$('luaTarget').hidden = cfg.target !== 's2' || !!opened
			$('luaCode').textContent = luaText() || 'Noch keine Karte berechnet.'
			return
		}
		if (analysis) {
			$('legend').textContent = ''
			if (report || !result) showAnalysis()
			return
		}
		canvas.hidden = !result
		canvas.classList.toggle('place', cfg.layout === 'custom' && !opened)
		if (!result) return
		// Legende vor dem Zeichnen, weil ihre Höhe den Platz für die Karte bestimmt
		$('legend').replaceChildren(
			...VIEWS[view][1](S2.STYLES[style]).map(([c, t]) => {
				const i = el('i')
				i.style.background = c
				return el('b', {}, i, t)
			})
		)
		S2.render(canvas, result, { scale: curScale(), view, style, colors: opened ? undefined : activeSet()?.colors, report: posts && { sim: posts } })
		markPan()
	}

	/* Vergrößerte Karte mit gedrückter Maustaste verschieben. Auf dem Touchscreen schiebt der Browser selbst. */
	const markPan = () => {
		const s = $('scroller')
		$('map').classList.toggle('pan', s.scrollWidth > s.clientWidth || s.scrollHeight > s.clientHeight)
	}
	let grab = null // { x, y, left, top, moved }
	$('map').onpointerdown = (e) => {
		grab = null
		if (e.button !== 0 || e.pointerType === 'touch' || !$('map').classList.contains('pan')) return
		grab = { x: e.clientX, y: e.clientY, left: $('scroller').scrollLeft, top: $('scroller').scrollTop, moved: false }
	}
	$('map').onpointermove = (e) => {
		if (!grab || !(e.buttons & 1)) return
		const dx = e.clientX - grab.x
		const dy = e.clientY - grab.y
		if (!grab.moved) {
			if (Math.hypot(dx, dy) < 5) return // noch ein Klick
			grab.moved = true
			$('map').setPointerCapture(e.pointerId)
			$('map').classList.add('grabbing')
		}
		$('scroller').scrollTo(grab.left - dx, grab.top - dy)
	}
	$('map').onpointerup = $('map').onpointercancel = () => $('map').classList.remove('grabbing')

	const zoom = (f) => {
		if (!result) return
		scale = S2.clamp(curScale() * f, 1, Math.min(14, 7000 / Math.max(result.cfg.width, result.cfg.height)))
		draw()
	}
	$('zoomIn').onclick = () => zoom(1.4)
	$('zoomOut').onclick = () => zoom(1 / 1.4)
	$('zoomFit').onclick = () => {
		scale = 0
		if (result) draw()
	}
	addEventListener('resize', () => result && (scale ? markPan() : draw()))

	$('map').onclick = (e) => {
		if (grab?.moved) return // war ein Verschieben
		if (cfg.layout !== 'custom' || !result || opened) return
		const { g } = result.map
		const i = S2.nodeAt(g, e.offsetX, e.offsetY, curScale())
		const need = Math.ceil(cfg.players / sym().order)
		const list = cfg.custom.length >= need ? [] : [...cfg.custom]
		cfg.custom = [...list, [i % g.w, (i / g.w) | 0]]
		changed()
	}
	$('map').onmousemove = (e) => {
		if (!result || (grab?.moved && e.buttons & 1)) return
		const { map } = result
		const i = S2.nodeAt(map.g, e.offsetX, e.offsetY, curScale())
		const t = S2.TEX[map.t2[i] & 63]
		const site = map.hq.includes(i) ? `Hauptquartier ${map.hq.indexOf(i) + 1}` : SITES[S2.sitesOf(map)[i]] || 'nicht bebaubar'
		const res = { 0x40: 'Kohle', 0x48: 'Eisen', 0x50: 'Gold', 0x58: 'Granit im Berg', 0x80: 'Fisch' }[map.res[i] & 0xf8]
		$('info').textContent = [`${i % map.g.w}, ${(i / map.g.w) | 0}`, `Höhe ${map.h[i]}`, t?.names[map.landscape], site, map.isRock(i) && `Steine ${map.objI[i]}`, res && `${res} ${map.res[i] & 7}`].filter(Boolean).join(' · ')
	}

	/* ---------- Bericht ---------- */

	/** Probiert mehrere Seeds und übernimmt die ausgewogenste fehlerfreie Karte. */
	let searching = false
	function fairButton() {
		const b = el('button', { type: 'button', textContent: 'Fairste aus 20 Karten suchen' })
		b.onclick = async () => {
			if (searching || !report) return // ohne Bericht wird gerade neu gerechnet
			searching = true
			const base = cfg
			const start = JSON.stringify(cfg)
			let best = { spread: report.spread, seed: cfg.seed }
			const now = want
			const same = () => want === now && cfg === base && JSON.stringify(cfg) === start
			let k = 0
			let ready = 0
			const lane = async () => {
				// Geänderte Einstellungen brechen die Suche ab
				while (k < 20 && same()) {
					const seed = Math.floor(S2.hash(base.seed, 99, ++k) * S2.SHORT_SEEDS)
					try {
						const { value } = await S2.jobs.run('spread', { ...task(), seed })
						if (value !== null && (value < best.spread || (value === best.spread && seed < best.seed && best.seed !== base.seed))) best = { spread: value, seed }
					} catch {}
					b.textContent = `Karte ${++ready} von 20 …`
				}
			}
			b.textContent = 'Suche läuft …'
			await Promise.all(Array.from({ length: Math.max(1, S2.jobs.threads - 1) }, lane))
			searching = false
			b.textContent = 'Fairste aus 20 Karten suchen'
			if (!same()) return
			if (best.seed === cfg.seed) $('info').textContent = 'Keine der 20 Karten war ausgewogener als diese.'
			else {
				cfg.seed = best.seed
				changed()
			}
		}
		return b
	}

	function showReport() {
		// Während neu gerechnet wird, bleibt der alte Bericht abgeblendet stehen
		if (result && !report) return
		const box = $('report')
		document.body.classList.remove('stale')
		box.replaceChildren()
		if (!report) return
		const { stats, spread, grade, rounds } = report
		const table = (cols) => {
			const head = el('tr', {}, el('th', { textContent: 'Spieler' }), ...cols.map((c) => el('th', { textContent: c[0] })))
			const body = stats.map((s, p) => {
				const dot = el('span', { className: 'dot' })
				dot.style.background = S2.STYLES[style].players[p]
				return el('tr', {}, el('td', {}, dot, String(p + 1)), ...cols.map(([, f, mark]) => {
					const v = f(s)
					return el('td', { textContent: v ?? '–', className: mark && stats.length > 1 ? (v < 88 ? 'lowv' : v > 112 ? 'highv' : '') : '' })
				}))
			})
			return el('div', { className: 'tablewrap' }, el('table', {}, el('thead', {}, head), el('tbody', {}, ...body)))
		}
		box.append(
			el('h2', { textContent: 'Prüfliste' }),
			el('ul', { className: 'checks' }, ...report.checks.map((c) => el('li', { className: c.ok ? 'ok' : c.ok === null ? 'info' : 'warn' }, el('span', { textContent: c.label }), el('small', { textContent: c.value }))))
		)
		if (!stats.length) return
		const { plan } = report
		if (plan) {
			const names = { stone: 'Steine', coal: 'Kohle', iron: 'Eisen', gold: 'Gold' }
			const at = (s) => plan.players[s.player - 1]
			box.append(
				el('h2', { textContent: `Spieldauer: ${plan.minutes} Minuten, ${plan.label}` }),
				el('p', { className: 'note', textContent: `Erster Gegnerkontakt in Minuten und Vorräte im Gebiet, das ein Spieler bis zum Ende erreichen kann. Bedarf: ${plan.kinds.map((k) => `${plan.need[k]} ${names[k]}`).join(', ')}.` }),
				table([...(stats.length > 1 ? [['Kontakt', (s) => at(s).contact]] : []), ...plan.kinds.map((k) => [names[k], (s) => at(s).have[k]])])
			)
		}
		if (stats.length > 1) {
			const keys = Object.keys(stats[0].parts)
			box.append(
				el('h2', { textContent: `Balance: ${grade}` }),
				opened ? '' : el('div', { className: 'btns' }, fairButton()),
				el('p', { className: 'note', textContent: `100 ist der Durchschnitt aller Spieler. Größter Unterschied in der Gesamtwertung: ${spread} Punkte.` }),
				table([['Gesamt', (s) => s.score, true], ...keys.map((k) => [k, (s) => s.parts[k], true])])
			)
		}
		box.append(
			el('h2', { textContent: 'Startgebiet' }),
			el('p', { className: 'note', textContent: 'Vorkommen in höchstens 30 Feldern Fußweg.' }),
			table([
				['Schloss', (s) => s.castle], ['Hütte', (s) => s.hut], ['Mine', (s) => s.mine], ['Bäume', (s) => s.tree], ['Steine', (s) => s.rock],
				['Kohle', (s) => s.coal], ['Eisen', (s) => s.iron], ['Gold', (s) => s.gold], ['Fische', (s) => s.fish], ['Wild', (s) => s.game], ['Häfen', (s) => s.harbor],
			]),
			el('h2', { textContent: 'Geschätzter Spielverlauf' }),
			el('p', { className: 'note', textContent: `Vereinfachte Simulation über ${rounds} Bauphasen. Angegeben ist die Phase, in der ein Spieler Erz im Gebiet hat oder auf Gegner trifft.` }),
			table([
				['Gebiet', (s) => s.area], ['Kohle', (s) => s.first.coal], ['Eisen', (s) => s.first.iron], ['Gold', (s) => s.first.gold], ['Gegner', (s) => s.first.contact],
				['Fußweg', (s) => (Number.isFinite(s.enemy) ? s.enemy : null)],
			])
		)
	}

	/** Kartenanalyse im Aufbau des Mapanalyzers. */
	function showAnalysis() {
		const box = $('analysis')
		box.replaceChildren()
		if (!report || !result) return
		const { totals: t, lands, starts, radii, size } = report.report
		const num = (v) => (v === null || v === undefined ? '–' : typeof v === 'number' ? v.toLocaleString('de-DE') : v)
		const ores = ['Kohle', 'Eisen', 'Gold', 'Granit im Berg']
		/** best: je Spalte 1 = höchster, -1 = niedrigster Wert ist der beste */
		const table = (head, rows, best = {}) => {
			const top = {}
			for (const c in best) {
				const v = rows.map((r) => r[c]).filter((x) => typeof x === 'number')
				if (new Set(v).size > 1) top[c] = best[c] > 0 ? Math.max(...v) : Math.min(...v)
			}
			return el('div', { className: 'tablewrap' }, el('table', {},
				el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { textContent: h })))),
				el('tbody', {}, ...rows.map((r) => el('tr', {}, ...r.map((v, c) => (v instanceof Node ? el('td', {}, v) : el('td', { textContent: num(v), className: c in top && v === top[c] ? 'best' : '' }))))))
			))
		}
		const who = (p) => {
			const dot = el('span', { className: 'dot' })
			dot.style.background = S2.STYLES[style].players[p]
			return el('span', {}, dot, `P${p + 1}`)
		}
		const h2 = (s) => el('h2', { textContent: s })
		const h3 = (s) => el('h3', { textContent: s })
		const note = (s) => el('p', { className: 'note', textContent: s })
		const all = (from, to, v = 1) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, k) => [from + k, v]))
		const facts = [
			['Größe', `${size[0]} × ${size[1]}`], ['Landschaft', S2.LANDSCAPES[result.map.landscape]], ['Startplätze', starts.length],
			['Begehbar', `${Math.round((100 * t.walkable) / (size[0] * size[1]))} %`], ['Höhen', `${t.low} bis ${t.high}`], ['Bäume', t.trees], ['Steine', t.stoneAmount],
			['Fischpunkte', t.fish], ['Hafenplätze', t.harbors], ['Verzierungen', t.deco],
		]
		const zone = (b) => [b.land, b.sites, b.farms, b.trees, b.stone, b.game, ...b.ore]
		const zoneHead = ['Land', 'Bauplätze', 'davon groß', 'Bäume', 'Steine', 'Wild', ...ores]
		box.append(
			el('dl', { className: 'facts' }, ...facts.map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: num(v) })))),
			note('Tiere: ' + (Object.entries(t.animals).map(([a, c]) => `${S2.ANIMALS[a]} ${c}`).join(', ') || 'keine')),
			table(['Rohstoff', 'Punkte', 'Menge'], [['Steine', t.stones, t.stoneAmount], ...ores.map((o, k) => [o, t.orePoints[k], t.ore[k]])]),
			note('Steine sind die Granitblöcke auf dem Land für den Steinbruch. Granit im Berg fördern nur Granitbergwerke.'),
		)
		if (starts.length) box.append(
			h2('Startplätze'),
			note('Alle Entfernungen sind Schritte über begehbares Gelände ab dem Hauptquartier, ohne Bäume, Granit und Steigungen. Bei Erzen zählt der nächste Bergwerksplatz, sonst der nächste Erzpunkt. Der beste Wert jeder Spalte ist hervorgehoben.'),
			h3('Erreichbarkeit'),
			table(['Spieler', 'Position', 'Nächste Gegner', ...ores, 'Fischufer', 'Bauplätze am Start', 'davon eben'],
				starts.map((s, p) => [who(p), `${s.x}, ${s.y}`, s.enemies.map((e) => `P${e.player}: ${e.steps}`).join(', ') || '–', ...ores.map((_, k) => s.mine[k] ?? s.ore[k]), s.fish, s.sites, s.level]),
				{ ...all(3, 7, -1), 8: 1, 9: 1 }),
			note('Bauplätze am Start: mittlere und große Plätze im Anfangsgebiet (Radius 9). Eben heißt: ohne Planierer bebaubar.'),
			...radii.flatMap((r, k) => [h3(`Bis ${r} Schritte vom Hauptquartier`), table(['Spieler', ...zoneHead], starts.map((s, p) => [who(p), ...zone(s.radius[k])]), all(1, 10))]),
			h3('Gebiet, das diesem Spieler am nächsten liegt'),
			table(['Spieler', ...zoneHead], starts.map((s, p) => [who(p), ...zone(s.closest)]), all(1, 10))
		)
		box.append(
			h2('Landmassen'),
			note('Zusammenhängendes begehbares Land ab 30 Punkten. Getrennte Landmassen erreicht man nur mit Schiffen.'),
			table(['Nr.', 'Punkte', 'Spieler', 'Bauplätze', 'Hafenplätze', 'Steine', ...ores], lands.map((l, k) => [k + 1, l.size, l.players.map((p) => `P${p}`).join(', ') || '–', l.sites, l.harbors, l.stone, ...l.ore]))
		)
	}

	/* ---------- Export ---------- */

	const slug = (s) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'Karte'
	function download(name, data, type = 'application/octet-stream') {
		const url = URL.createObjectURL(new Blob([data], { type }))
		el('a', { href: url, download: name }).click()
		setTimeout(() => URL.revokeObjectURL(url), 5000)
	}
	$('save').onclick = async () => {
		await settled()
		if (result) download(slug(cfg.name) + '.swd', result.map.toFile())
	}
	$('saveScript').onclick = async () => {
		await settled()
		if (!result) return
		// Zu einer geöffneten Karte gehört immer das Lua-Skript, und es muss genauso heißen wie deren Datei
		if (opened) download(opened.name.replace(/\.[^.]*$/, '') + '.lua', S2.luaScript(result, lua), 'text/plain')
		else if (cfg.target === 's2') download('MIS_0000.RTX', S2.missionScript(result), 'text/plain')
		else download(slug(cfg.name || result.map.name || 'Karte') + '.lua', S2.luaScript(result, lua), 'text/plain')
	}
	/** Nimmt einen Kartencode, einen ganzen Link oder einen alten, langen Link. */
	function useCode(input) {
		const s = input.trim().replace(/^.*#/s, '')
		let raw = null
		try {
			raw = /^(%7B|\{)/i.test(s) ? { ...S2.OLD_DEFAULTS, ...JSON.parse(decodeURIComponent(s)) } : S2.decode(s)
		} catch {}
		if (!raw) return false
		cfg = cleanConfig(raw)
		photo = null // sonst würde das geladene Bild die fremde Karte verändern
		return true
	}
	$('copy').onclick = async () => {
		await settled()
		writeLink()
		const code = ($('code').value = S2.encode(cfg))
		try {
			await navigator.clipboard.writeText(code)
			$('info').textContent = photo ? 'Kartencode kopiert. Das Bild ist nicht enthalten, zum Weitergeben die .swd speichern.' : 'Kartencode kopiert. Er enthält Seed und alle Einstellungen.'
		} catch {
			$('code').select()
			$('info').textContent = 'Kopieren war nicht erlaubt. Der Code ist markiert, Strg+C kopiert ihn.'
		}
	}
	$('code').onfocus = () => $('code').select()
	$('code').onchange = () => {
		const s = $('code').value
		if (!s.trim()) return ($('code').value = S2.encode(cfg))
		if (useCode(s)) {
			$('code').blur()
			changed()
		} else $('info').textContent = 'Dieser Kartencode ist unvollständig oder enthält einen Tippfehler.'
	}

	/* ---------- Vorhandene Karte öffnen ---------- */

	let files = 0
	async function openFile(f) {
		if (!f) return
		if (/\.lua$/i.test(f.name)) return openScript(f)
		if (/^image\//.test(f.type)) return loadPhoto(f)
		try {
			if (f.size > 2e7) throw new Error('Die Datei ist zu groß für eine Siedler-II-Karte.')
			const file = new Uint8Array(await f.arrayBuffer())
			S2.readMap(file) // Fehler zeigen sich so, bevor die aktuelle Karte verschwindet
			opened = { id: ++files, name: f.name, file }
			scale = 0
			want++
			pump()
		} catch (e) {
			$('info').textContent = `${f.name}: ${e.message}`
		}
	}
	$('open').onclick = () => $('file').click()
	$('file').onchange = () => {
		openFile($('file').files[0])
		$('file').value = ''
	}
	$('close').onclick = changed
	addEventListener('dragover', (e) => {
		if (![...e.dataTransfer.types].includes('Files')) return
		e.preventDefault()
		document.body.classList.add('drop')
	})
	addEventListener('dragleave', (e) => !e.relatedTarget && document.body.classList.remove('drop'))
	addEventListener('drop', (e) => {
		document.body.classList.remove('drop')
		if (!e.dataTransfer.files.length) return
		e.preventDefault()
		// Karte und Skript zusammen: erst die Karte, dann das Skript dazu
		const list = [...e.dataTransfer.files]
		const script = list.find((f) => /\.lua$/i.test(f.name))
		const other = list.find((f) => f !== script)
		openFile(other || script).then(() => other && openFile(script))
	})

	$('dice').onclick = () => {
		cfg.seed = Math.floor(Math.random() * S2.SHORT_SEEDS)
		changed()
	}
	$('seed').onchange = () => {
		cfg.seed = (parseInt($('seed').value.replace(/\D/g, ''), 10) || 0) >>> 0
		changed()
	}

	const fromHash = () => {
		if (location.hash.length > 1 && !useCode(location.hash)) {
			$('info').textContent = 'Der Link war unvollständig, es gelten die Standardwerte.'
		}
	}
	addEventListener('hashchange', () => {
		fromHash()
		changed()
	})
	fromHash()
	buildForm()
	changed()
})()
