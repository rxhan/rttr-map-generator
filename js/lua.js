/*
 * Lua-Begleitskript für RTTR: Einstellungen, Vorlagen und Skripterzeugung.
 * Die Namen der Funktionen, Ereignisse und Konstanten folgen der Dokumentation der RTTR-Lua-Schnittstelle
 * (s25client, doc/lua). Übernommen sind nur diese Namen und Werte, kein Code.
 */
'use strict'
;(() => {
	const KEEP = '' // nicht festlegen, das Spielmenü entscheidet

	/** Addons mit deutschen Namen. Werte und Reihenfolge der Optionen wie im Spiel, def = Standard des Spiels. */
	const ADDONS = [
		['Militär', [
			['SEA_ATTACK', 'Seeangriffe', ['Feindliche Häfen blockieren nicht', 'Feindliche Häfen blockieren', 'Keine Seeangriffe'], 2],
			['MILITARY_CONTROL', 'Truppensteuerung in Militärgebäuden', ['Keine', 'Minimal (Heimschicken)', 'Voll (je Rang)'], 0],
			['DEMOLITION_PROHIBITION', 'Abrissverbot für Militärgebäude', ['Aus', 'Wenn angegriffen', 'Nahe der Grenze'], 0],
			['LIMIT_CATAPULTS', 'Katapulte begrenzen', ['Unbegrenzt', 'Im Verhältnis zu Militärgebäuden', 'Keine Katapulte', '3', '5', '10', '20', '30'], 0],
			['MAX_RANK', 'Höchster Rang', ['General', 'Offizier', 'Unteroffizier', 'Gefreiter', 'Soldat'], 0],
			['ADJUST_MILITARY_STRENGTH', 'Stärke der Militärgebäude', ['Maximal', 'Mittel', 'Minimal'], 1],
			['DEFENDER_BEHAVIOR', 'Verteidiger-Einstellung', ['Keine Änderung', 'Nicht änderbar', 'Weniger Nachbesetzung'], 0],
			['MILITARY_AID', 'Militärhilfe', ['Aus', 'Nur beim Bauen', 'Bauen und Angriff'], 0],
			['BATTLEFIELD_PROMOTION', 'Beförderung im Kampf', null, 0],
			['MILITARY_HITPOINTS', 'Trefferpunkte der Soldaten anzeigen', null, 0],
			['NO_ALLIED_PUSH', 'Verbündete verdrängen sich nicht', null, 0],
			['FRONTIER_DISTANCE_REACHABLE', 'Grenzabstand prüft Erreichbarkeit', null, 0],
			['HALF_COST_MIL_EQUIP', 'Soldaten zum halben Preis', null, 0],
			['NO_COINS_DEFAULT', 'Münzen anfangs gesperrt', null, 0],
			['PEACEFULMODE', 'Friedlicher Modus (keine Angriffe)', null, 0],
		]],
		['Wirtschaft', [
			['REFUND_MATERIALS', 'Baustoffe beim Abriss zurück', ['Nichts', '25 %', '50 %', '75 %', 'Alles'], 0],
			['REFUND_ON_EMERGENCY', 'Baustoffe zurück im Notprogramm', null, 0],
			['EXHAUSTIBLE_WATER', 'Wasser', ['Unerschöpflich', 'Unerschöpflich und überall', 'Erschöpflich'], 0],
			['GRANITEMINE_RESOURCE_BEHAVIOR', 'Granitbergwerke', ['Standard', 'Unerschöpflich', 'Erschöpfung wie Siedler 4', 'Fördern überall'], 0],
			['COALMINE_RESOURCE_BEHAVIOR', 'Kohlebergwerke', ['Standard', 'Unerschöpflich', 'Erschöpfung wie Siedler 4', 'Fördern überall'], 0],
			['IRONMINE_RESOURCE_BEHAVIOR', 'Eisenbergwerke', ['Standard', 'Unerschöpflich', 'Erschöpfung wie Siedler 4', 'Fördern überall'], 0],
			['GOLDMINE_RESOURCE_BEHAVIOR', 'Goldbergwerke', ['Standard', 'Unerschöpflich', 'Erschöpfung wie Siedler 4', 'Fördern überall'], 0],
			['MINE_NO_OUTPUT_FALLBACK', 'Erschöpfte Bergwerke', ['Fördern nichts', '25 % Granit', '50 % Granit', '100 % Granit', 'Geringeren Rohstoff'], 0],
			['CHANGE_GOLD_DEPOSITS', 'Goldvorkommen', ['Unverändert', 'Entfernen', 'In Eisenerz umwandeln', 'In Kohle umwandeln', 'In Granit umwandeln'], 0],
			['INEXHAUSTIBLE_FISH', 'Unerschöpflicher Fisch', null, 0],
			['CHARBURNER', 'Köhler', null, 0],
			['WINE', 'Weinwirtschaft', null, 0],
			['LEATHER', 'Lederwirtschaft', null, 0],
			['TRADE', 'Handel zwischen Verbündeten', null, 0],
			['METALWORKSBEHAVIORONZERO', 'Schlosserei ohne Vorgabe', ['Zufälliges Werkzeug', 'Nichts'], 0],
			['TOOL_ORDERING', 'Werkzeuge bestellen', null, 0],
			['SHIP_SPEED', 'Schiffsgeschwindigkeit', ['Sehr langsam', 'Langsam', 'Normal', 'Schnell', 'Sehr schnell'], 2],
			['NUM_SCOUTS_EXPLORATION', 'Späher für Erkundungsexpeditionen', ['Minimal', 'Weniger', 'Normal', 'Mehr', 'Maximal'], 2],
			['MORE_ANIMALS', 'Tiere aus Wäldern', ['Normal', '+50 %', '+100 %', '+200 %', '+500 %', '+1000 %'], 0],
		]],
		['Spielablauf', [
			['MAX_WATERWAY_LENGTH', 'Länge von Wasserstraßen', ['Kurz (3)', 'Normal (5)', 'Lang (9)', 'Länger (13)', 'Sehr lang (21)', 'Unbegrenzt'], 1],
			['MANUAL_ROAD_ENLARGEMENT', 'Straßen von Hand ausbauen', null, 0],
			['AUTOFLAGS', 'Fahnen automatisch setzen', null, 0],
			['CUSTOM_BUILD_SEQUENCE', 'Eigene Bauabfolge', null, 0],
			['DEMOLISH_BLD_WO_RES', 'Gebäude ohne Rohstoffe abreißen', null, 0],
			['FORESTER_HARBOR_AVOIDANCE', 'Förster meiden Hafenplätze', null, 0],
			['FORESTER_FARM_FIELD_AVOIDANCE', 'Förster meiden Felder', null, 0],
			['FORESTER_REACH_RADIUS', 'Reichweite Förster', ['Normal', '+33 %', '+66 %', '+100 %', '+150 %', '+200 %'], 0],
			['WOODCUTTER_REACH_RADIUS', 'Reichweite Holzfäller', ['Normal', '+33 %', '+66 %', '+100 %', '+150 %', '+200 %'], 0],
			['STONEMASON_REACH_RADIUS', 'Reichweite Steinmetz', ['Normal', '+25 %', '+50 %', '+75 %', '+100 %', '+150 %', '+200 %'], 0],
			['DURABLE_GEOLOGIST_SIGNS', 'Haltbarkeit der Geologenschilder', ['Normal', '2-fach', '4-fach', '10-fach'], 0],
			['BURN_DURATION', 'Brenndauer', ['Normal', '−25 %', '−50 %', '−75 %', '−90 %', '+50 %', '+100 %'], 0],
			['STATISTICS_VISIBILITY', 'Statistik sichtbar für', ['Alle', 'Verbündete', 'Nur mich'], 0],
			['BUILDING_RADIUS', 'Gebäuderadius anzeigen', null, 0],
			['CATAPULT_GRAPHICS', 'Katapulte je Volk', null, 0],
		]],
	]
	S2.LUA_ADDONS = ADDONS

	/**
	 * Gebäude, die sich sperren lassen: alle außer dem Hauptquartier.
	 * Wein und Leder stehen am Ende: Ältere Spielversionen kennen sie nicht, ihr Wert ist dort nil und beendet die Liste im Skript.
	 */
	const BUILDING_GROUPS = [
		['Militär', { BARRACKS: 'Baracke', GUARDHOUSE: 'Wachstube', WATCHTOWER: 'Wachturm', FORTRESS: 'Wachburg', CATAPULT: 'Katapult', LOOKOUTTOWER: 'Aussichtsturm' }],
		['Holz und Stein', { WOODCUTTER: 'Holzfäller', FORESTER: 'Forsthaus', SAWMILL: 'Sägewerk', QUARRY: 'Steinbruch' }],
		['Nahrung', {
			WELL: 'Brunnen', FISHERY: 'Fischerhütte', HUNTER: 'Jagdhaus', FARM: 'Bauernhof', MILL: 'Mühle', BAKERY: 'Bäckerei',
			PIGFARM: 'Schweinezucht', SLAUGHTERHOUSE: 'Fleischerei', BREWERY: 'Brauerei',
		}],
		['Bergbau', { GRANITEMINE: 'Granitbergwerk', COALMINE: 'Kohlebergwerk', IRONMINE: 'Eisenbergwerk', GOLDMINE: 'Goldbergwerk' }],
		['Verarbeitung', { CHARBURNER: 'Köhler', IRONSMELTER: 'Eisenschmelze', METALWORKS: 'Schlosserei', ARMORY: 'Schmiede', MINT: 'Münzprägerei' }],
		['Transport und Seefahrt', { STOREHOUSE: 'Lagerhaus', DONKEYBREEDER: 'Eselzüchter', HARBORBUILDING: 'Hafen', SHIPYARD: 'Werft' }],
		['Wein und Leder', { VINEYARD: 'Weingut', WINERY: 'Kellerei', TEMPLE: 'Tempel', SKINNER: 'Abdecker', TANNERY: 'Gerberei', LEATHERWORKS: 'Lederwerkstatt' }],
	]
	const BUILDINGS = Object.assign({}, ...BUILDING_GROUPS.map(([, list]) => list))
	/** Kurze Aufzählung, damit Nachrichten bei vielen gesperrten Gebäuden lesbar bleiben. */
	const buildingList = (keys) => (keys.length > 9 ? `${keys.length} Gebäude` : keys.map((b) => BUILDINGS[b]).join(', '))

	/** Alle Felder; Werte als Zeichenketten oder Zahlen, '' heißt jeweils „nicht festlegen“. */
	S2.LUA_DEFAULTS = {
		// Lobby
		speed: KEEP, objective: KEEP, startWares: KEEP, fow: KEEP, lockedTeams: KEEP, teamView: KEEP, randomStart: KEEP,
		teams: KEEP, nation: KEEP, ai: KEEP,
		// Was Spieler in der Lobby ändern dürfen
		allowGeneral: true, allowAddons: true, allowSwap: true, allowSlots: true, allowOwn: true, allowAi: true,
		resetAddons: false, addons: {},
		// Im Spiel
		barrier: true, barrierRadius: 10, hqTent: false,
		blocked: [], unlockAfter: 0,
		bonusFor: 'none', bonusPlayers: [], bonusEach: [], bonusBoards: 0, bonusStones: 0, bonusFood: 0, bonusPrivates: 0, bonusGenerals: 0, bonusCoins: 0,
		welcome: false, welcomeText: '',
		endNotice: false, endMinutes: 120,
	}

	/** Fertige Sets. Sie setzen auf die Grundwerte auf. */
	S2.LUA_PRESETS = {
		harbor: { label: 'Nur Hafenschutz für die KI', hint: 'Wie bisher: alles im Spielmenü frei, die KI baut keine Militärgebäude auf Hafenplätzen.', set: {} },
		classic: {
			label: 'Klassisch wie Siedler II', hint: 'Alle Addons auf die Werte des Originals, klassische Erkundung.',
			set: { resetAddons: true, fow: 'CLASSIC' },
		},
		ai: {
			label: 'Gegen die KI', hint: 'Freie Plätze mit starker KI besetzen, die KI erhält etwas Vorsprung.',
			set: { ai: '3', objective: 'TOTALDOMINATION', bonusFor: 'ai', bonusBoards: 20, bonusStones: 15, bonusPrivates: 10, welcome: true },
		},
		tournament: {
			label: 'Turnier', hint: 'Feste, faire Einstellungen für Wettkämpfe zwischen Menschen. Im Spielmenü lässt sich nichts mehr ändern.',
			set: {
				objective: 'TOTALDOMINATION', fow: 'FOGOFWAR', startWares: 'NORMAL', lockedTeams: '1', teamView: '1', randomStart: '0',
				allowGeneral: false, allowAddons: false, allowSlots: false, allowAi: false, resetAddons: true,
				addons: { MILITARY_CONTROL: 2, DEMOLITION_PROHIBITION: 2, FRONTIER_DISTANCE_REACHABLE: 1, STATISTICS_VISIBILITY: 2, NO_ALLIED_PUSH: 1 },
				barrier: false, welcome: true, endNotice: true,
			},
		},
		islands: {
			label: 'Inselkarte mit Seeangriffen', hint: 'Seeangriffe erlaubt, schnellere Schiffe, Förster lassen Hafenplätze frei.',
			set: { addons: { SEA_ATTACK: 1, SHIP_SPEED: 3, FORESTER_HARBOR_AVOIDANCE: 1, INEXHAUSTIBLE_FISH: 1 }, barrierRadius: 10 },
		},
		quick: {
			label: 'Schnelle Partie', hint: 'Viele Startwaren, schnelles Spiel, Baustoffe kommen beim Abriss zur Hälfte zurück.',
			set: {
				speed: 'FAST', startWares: 'ALOT', objective: 'CONQUER3_4',
				addons: { REFUND_MATERIALS: 2, REFUND_ON_EMERGENCY: 1, EXHAUSTIBLE_WATER: 0, MILITARY_AID: 1, MAX_WATERWAY_LENGTH: 2 },
			},
		},
		buildup: {
			label: 'Aufbauphase ohne Katapulte', hint: 'Katapulte erst nach 45 Minuten, Hinweis bei Ende der geplanten Spielzeit.',
			set: { blocked: ['CATAPULT'], unlockAfter: 45, welcome: true, endNotice: true },
		},
		economy: {
			label: 'Friedliche Wirtschaft', hint: 'Keine Angriffe, dafür Wein, Leder, Köhler und Handel.',
			set: {
				objective: 'NONE', blocked: ['CATAPULT'],
				addons: { PEACEFULMODE: 1, WINE: 1, LEATHER: 1, CHARBURNER: 1, TRADE: 1, TOOL_ORDERING: 1 },
			},
		},
	}

	S2.luaPreset = (key, cfg) => {
		const p = S2.LUA_PRESETS[key]?.set || {}
		const out = { ...S2.LUA_DEFAULTS, ...structuredClone(p), addons: { ...(p.addons || {}) }, preset: key }
		if (cfg?.duration) out.endMinutes = cfg.duration
		return out
	}

	const PLAYERS = [1, 2, 3, 4, 5, 6, 7, 8]
	const BONUS = ['bonusBoards', 'bonusStones', 'bonusFood', 'bonusCoins', 'bonusPrivates', 'bonusGenerals']
	/** Werte je Spieler: eine Zeile je Platz, Spalten wie BONUS. Leere Zeilen am Ende entfallen. */
	S2.luaBonusRows = (raw) => {
		if (!Array.isArray(raw)) return []
		const rows = PLAYERS.map((n) => BONUS.map((_, k) => (Number.isInteger(raw[n - 1]?.[k]) && raw[n - 1][k] > 0 ? Math.min(raw[n - 1][k], 9999) : 0)))
		while (rows.length && !rows.at(-1).some(Boolean)) rows.pop()
		return rows
	}
	/** Bekommt überhaupt jemand etwas? */
	const hasBonus = (lc) => {
		if (lc.bonusFor === 'each') return lc.bonusEach.length > 0
		return lc.bonusFor !== 'none' && (lc.bonusFor !== 'players' || lc.bonusPlayers.length > 0) && BONUS.some((k) => lc[k] > 0)
	}
	/** Prüft und ergänzt gespeicherte Einstellungen. */
	S2.luaClean = (raw) => {
		const out = { ...S2.LUA_DEFAULTS }
		if (!raw || typeof raw !== 'object') return out
		for (const k in S2.LUA_DEFAULTS) if (typeof raw[k] === typeof S2.LUA_DEFAULTS[k]) out[k] = raw[k]
		out.blocked = Array.isArray(raw.blocked) ? Object.keys(BUILDINGS).filter((b) => raw.blocked.includes(b)) : []
		out.bonusPlayers = Array.isArray(raw.bonusPlayers) ? PLAYERS.filter((n) => raw.bonusPlayers.includes(n)) : []
		out.bonusEach = S2.luaBonusRows(raw.bonusEach)
		const known = new Map(ADDONS.flatMap(([, list]) => list.map((a) => [a[0], a])))
		out.addons = {}
		for (const [k, v] of Object.entries(raw.addons || {})) {
			const a = known.get(k)
			if (a && Number.isInteger(v) && v >= 0 && v < (a[2] ? a[2].length : 2)) out.addons[k] = v
		}
		for (const f of S2.LUA_FORM.flatMap((sec) => sec.fields)) {
			if (f.type === 'select' && !f.options.some(([v]) => v === out[f.key])) out[f.key] = S2.LUA_DEFAULTS[f.key]
			if (f.type === 'num' && !(out[f.key] >= 0 && out[f.key] < 1e5)) out[f.key] = S2.LUA_DEFAULTS[f.key]
		}
		if (typeof raw.preset === 'string') out.preset = raw.preset
		return out
	}

	/** Bedienfelder. Jede Gruppe wird zu einem aufklappbaren Abschnitt. */
	const pick = (key, label, options, hint) => ({ key, label, type: 'select', options, hint })
	const tri = (key, label, hint) => pick(key, label, [[KEEP, 'nicht festlegen'], ['1', 'ja'], ['0', 'nein']], hint)
	const check = (key, label, hint, when) => ({ key, label, type: 'check', hint, when })
	/** when: bedienbar, show: überhaupt sichtbar */
	const num = (key, label, min, max, step, hint, when, show) => ({ key, label, type: 'num', min, max, step, hint, when, show })
	const shared = (c) => c.bonusFor !== 'each'
	S2.LUA_FORM = [
		{
			title: 'Spielmenü: Vorgaben', open: true,
			hint: 'Diese Werte setzt das Skript, sobald der Gastgeber das Spielmenü öffnet.',
			fields: [
				pick('objective', 'Siegbedingung', [[KEEP, 'nicht festlegen'], ['NONE', 'Keine'], ['CONQUER3_4', '3/4 des Landes erobern'], ['TOTALDOMINATION', 'Alle Gegner besiegen']]),
				pick('speed', 'Spielgeschwindigkeit', [[KEEP, 'nicht festlegen'], ['VERYSLOW', 'Sehr langsam'], ['SLOW', 'Langsam'], ['NORMAL', 'Normal'], ['FAST', 'Schnell'], ['VERYFAST', 'Sehr schnell']]),
				pick('startWares', 'Startwaren', [[KEEP, 'nicht festlegen'], ['VLOW', 'Sehr wenig'], ['LOW', 'Wenig'], ['NORMAL', 'Normal'], ['ALOT', 'Viel']]),
				pick('fow', 'Erkundung', [[KEEP, 'nicht festlegen'], ['DISABLED', 'Alles sichtbar'], ['CLASSIC', 'Klassisch'], ['FOGOFWAR', 'Nebel des Krieges'], ['FOGOFWAREXPLORED', 'Nebel, Erkundetes bleibt']]),
				pick('teams', 'Teams', [[KEEP, 'nicht festlegen'], ['ffa', 'Jeder gegen jeden'], ['two', 'Zwei Teams, Nachbarn zusammen'], ['cross', 'Zwei Teams, Nachbarn gegeneinander'], ['pairs', 'Zweierteams aus Nachbarn'], ['oneVsAll', 'Spieler 1 gegen alle']],
					'Nachbarn ermittelt der Generator aus der Lage der Startplätze.'),
				tri('lockedTeams', 'Teams fest'),
				tri('teamView', 'Gemeinsame Sicht im Team'),
				tri('randomStart', 'Startplätze zufällig'),
				pick('nation', 'Volk für alle', [[KEEP, 'nicht festlegen'], ['ROMANS', 'Römer'], ['VIKINGS', 'Wikinger'], ['AFRICANS', 'Nubier'], ['JAPANESE', 'Japaner'], ['BABYLONIANS', 'Babylonier']]),
				pick('ai', 'Freie Plätze mit KI besetzen', [[KEEP, 'nein'], ['1', 'Leichte KI'], ['2', 'Mittlere KI'], ['3', 'Schwere KI'], ['0', 'Untätige KI (Dummy)']]),
			],
		},
		{
			title: 'Spielmenü: Was sich ändern lässt',
			hint: 'Aus heißt: Im Spielmenü gesperrt. Das hilft gegen versehentliches Verstellen.',
			fields: [
				check('allowGeneral', 'Allgemeine Einstellungen'),
				check('allowAddons', 'Addons'),
				check('allowSwap', 'Plätze tauschen'),
				check('allowSlots', 'Plätze öffnen, schließen und KI hinzufügen'),
				check('allowOwn', 'Eigenes Volk, Farbe und Team'),
				check('allowAi', 'Volk, Farbe und Team der KI'),
			],
		},
		{
			title: 'Addons', type: 'addons',
			hint: 'Nicht festgelegte Addons bleiben, wie der Gastgeber sie eingestellt hat. Addons, die eine ältere Spielversion nicht kennt, überspringt das Skript.',
			fields: [check('resetAddons', 'Vorher alle Addons auf Standard setzen')],
		},
		{
			title: 'Im Spiel: Gebäude',
			fields: [
				{ key: 'blocked', label: 'Gesperrte Gebäude', type: 'multi', groups: BUILDING_GROUPS.map(([title, list]) => [title, Object.entries(list)]), hint: 'Ein Klick auf „alle“ sperrt die ganze Gruppe oder gibt sie frei. Wein und Leder gibt es nur mit dem passenden Addon.' },
				num('unlockAfter', 'Freischalten nach Minuten', 0, 240, 5, '0 = bleiben gesperrt', (c) => c.blocked.length > 0),
				check('hqTent', 'Hauptquartier als Zelt darstellen'),
				check('barrier', 'KI baut keine Militärgebäude auf Hafenplätzen', 'Hält Hafenplätze für Häfen frei.'),
				num('barrierRadius', 'Sperrradius', 4, 20, 1, 'Mindestens 10 empfohlen', (c) => c.barrier),
			],
		},
		{
			title: 'Im Spiel: Zusätzliche Startausstattung',
			fields: [
				{
					...pick('bonusFor', 'Für', [['none', 'niemanden'], ['all', 'alle Spieler'], ['ai', 'nur KI'], ['human', 'nur Menschen'], ['players', 'bestimmte Spieler'], ['each', 'jeden Spieler einzeln']]),
					// Die bisherigen gemeinsamen Werte sind der Ausgangspunkt für die einzelnen
					change: (c, before, count) => {
						if (c.bonusFor !== 'each' || c.bonusEach.length) return
						c.bonusEach = S2.luaBonusRows(PLAYERS.map((n) => (n <= count && (before !== 'players' || c.bonusPlayers.includes(n)) ? BONUS.map((k) => c[k]) : [])))
					},
				},
				{ key: 'bonusPlayers', label: 'Spieler', type: 'multi', groups: [['', PLAYERS.map((n) => [n, String(n)])]], hint: 'Nummer des Platzes im Spielmenü. Plätze, die es auf der Karte nicht gibt, überspringt das Skript.', show: (c) => c.bonusFor === 'players' },
				{ key: 'bonusEach', label: 'Ausstattung je Spieler', type: 'rows', columns: ['Bretter', 'Steine', 'Essen', 'Münzen', 'Soldaten', 'Generäle'], count: PLAYERS.length, hint: 'Zeile = Nummer des Platzes im Spielmenü. Essen heißt: je so viel Fisch, Fleisch und Brot. Plätze, die es auf der Karte nicht gibt, überspringt das Skript.', show: (c) => c.bonusFor === 'each' },
				num('bonusBoards', 'Bretter', 0, 200, 5, '', (c) => c.bonusFor !== 'none', shared),
				num('bonusStones', 'Steine', 0, 200, 5, '', (c) => c.bonusFor !== 'none', shared),
				num('bonusFood', 'Fisch, Fleisch und Brot je', 0, 100, 5, '', (c) => c.bonusFor !== 'none', shared),
				num('bonusCoins', 'Münzen', 0, 100, 5, '', (c) => c.bonusFor !== 'none', shared),
				num('bonusPrivates', 'Soldaten', 0, 100, 1, '', (c) => c.bonusFor !== 'none', shared),
				num('bonusGenerals', 'Generäle', 0, 50, 1, '', (c) => c.bonusFor !== 'none', shared),
			],
		},
		{
			title: 'Im Spiel: Nachrichten',
			fields: [
				check('welcome', 'Begrüßung mit Karteninfo beim Start'),
				{ key: 'welcomeText', label: 'Eigener Text', type: 'text', when: (c) => c.welcome },
				check('endNotice', 'Hinweis vor und bei Ende der geplanten Spielzeit'),
				num('endMinutes', 'Geplante Spielzeit in Minuten', 15, 480, 5, 'Vorbelegt mit der geplanten Spieldauer der Karte.', (c) => c.endNotice),
			],
		},
	]

	/* ---------- Skript ---------- */

	const ascii = (s) =>
		String(s)
			.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
			.replace(/[–—]/g, '-').replace(/[„“”]/g, "'").replace(/[’‘]/g, "'")
			.replace(/[^\x20-\x7e\n]/g, '')
	/** Übersetzt Texte des Skripts, wenn die Oberfläche auf Englisch steht. */
	const tr = (s) => (S2.t ? S2.t(s) : s)
	const note = (indent, s) => `${indent}-- ${ascii(tr(s))}`
	/** Kommentarzeile mit allen Einstellungen, damit sich das Skript zum Bearbeiten wieder laden lässt. */
	const MARK = '-- S2-Einstellungen: '
	const str = (s) => '"' + ascii(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"'

	/** Teams aus der Lage der Startplätze: Spieler im Kreis um die Kartenmitte. */
	function teamsOf(map, mode) {
		const n = map.hq.length
		const { w, h } = map.g
		const angle = map.hq.map((i, p) => [Math.atan2(((i / w) | 0) - h / 2, (i % w) - w / 2), p])
		const ring = angle.sort((a, b) => a[0] - b[0]).map(([, p]) => p)
		const team = new Array(n).fill(0)
		ring.forEach((p, k) => {
			if (mode === 'two') team[p] = k < Math.ceil(n / 2) ? 1 : 2
			else if (mode === 'cross') team[p] = (k % 2) + 1
			else if (mode === 'pairs') team[p] = Math.min(4, ((k / 2) | 0) + 1)
			else if (mode === 'oneVsAll') team[p] = p === 0 ? 1 : 2
		})
		return team.map((t) => (t ? `TM_TEAM${t}` : 'TM_NONE'))
	}

	/** Kurzfassung der Einstellungen für den Kopf des Skripts. Nur was gesetzt ist, steht darin. */
	function summary(map, lc, { bonus, unlock, notice }) {
		const fields = new Map(S2.LUA_FORM.flatMap((sec) => sec.fields).map((f) => [f.key, f]))
		const all = (keys) => keys.map((k) => tr(fields.get(k).label)).join('; ')
		const items = []
		const menu = ['objective', 'speed', 'startWares', 'fow', 'teams', 'lockedTeams', 'teamView', 'randomStart', 'nation', 'ai']
			.filter((k) => lc[k] !== KEEP)
			.map((k) => `${tr(fields.get(k).label)}: ${tr(fields.get(k).options.find(([v]) => v === lc[k])[1])}`)
		if (menu.length) items.push(['Spielmenü', menu.join('; ')])
		const locked = ['allowGeneral', 'allowAddons', 'allowSwap', 'allowSlots', 'allowOwn', 'allowAi'].filter((k) => !lc[k])
		if (locked.length) items.push(['Im Spielmenü gesperrt', all(locked)])
		const addons = ADDONS.flatMap(([, list]) => list).filter(([id]) => lc.addons[id] !== undefined)
			.map(([id, label, options]) => `${tr(label)}: ${tr(options ? options[lc.addons[id]] : lc.addons[id] ? 'an' : 'aus')}`)
		if (lc.resetAddons) addons.unshift(tr(addons.length ? 'sonst alle auf Standard' : 'alle auf Standard'))
		if (addons.length) items.push(['Addons', addons.join('; ')])
		if (lc.blocked.length) items.push([unlock ? `Gesperrt bis Minute ${lc.unlockAfter}` : 'Gesperrte Gebäude', lc.blocked.map((b) => tr(BUILDINGS[b])).join(', ')])
		const goods = (value) => BONUS.map((k, c) => [k, value(k, c)]).filter(([, v]) => v > 0).map(([k, v]) => `${tr(fields.get(k).label)} ${v}`).join(', ')
		if (bonus && lc.bonusFor === 'each') {
			// Spieler mit gleicher Ausstattung zusammenfassen
			const same = new Map()
			lc.bonusEach.forEach((row, p) => {
				const text = goods((_, c) => row[c])
				if (text) same.set(text, [...(same.get(text) || []), p + 1])
			})
			for (const [text, list] of same) items.push([`${tr('Startausstattung')} (${tr('Spieler Nr.')} ${list.join(', ')})`, text])
		} else if (bonus) {
			const who = lc.bonusFor === 'players' ? `${tr('Spieler Nr.')} ${lc.bonusPlayers.join(', ')}` : tr(fields.get('bonusFor').options.find(([v]) => v === lc.bonusFor)[1])
			items.push([`${tr('Startausstattung')} (${who})`, goods((k) => lc[k])])
		}
		const extra = []
		if (lc.barrier && map.harbors.length) extra.push(`${tr('KI baut keine Militärgebäude auf Hafenplätzen')} (${tr('Sperrradius')} ${lc.barrierRadius})`)
		if (lc.hqTent) extra.push(tr('Hauptquartier als Zelt darstellen'))
		if (lc.welcome) extra.push(tr(lc.welcomeText.trim() ? 'Begrüßung mit eigenem Text' : 'Begrüßung beim Start'))
		if (notice) extra.push(tr(`Hinweis zum geplanten Ende nach ${lc.endMinutes} Minuten`))
		if (extra.length) items.push(['Im Spiel', extra.join('; ')])
		if (!items.length) return [note('', 'Kurzfassung: keine Vorgaben, alles bleibt im Spielmenü frei.')]
		const out = [note('', 'Kurzfassung')]
		for (const [title, text] of items) {
			// Lange Aufzählungen umbrechen
			let line = `--   ${ascii(tr(title))}:`
			for (const word of ascii(text).split(' ')) {
				if (line.length + word.length > 108) {
					out.push(line)
					line = '--     '
				}
				line += (line.endsWith(' ') ? '' : ' ') + word
			}
			out.push(line)
		}
		return out
	}

	S2.luaScript = function ({ map, cfg }, lc = S2.luaPreset('harbor', cfg)) {
		const w = map.g.w
		const n = map.hq.length
		const L = []
		const add = (...lines) => L.push(...lines)
		const addonList = ADDONS.flatMap(([, list]) => list).filter((a) => lc.addons[a[0]] !== undefined)
		const settings = [
			['speed', 'GS_'], ['objective', 'GO_'], ['startWares', 'SWR_'], ['fow', 'EXP_'],
		].filter(([k]) => lc[k]).map(([k, p]) => `${k} = ${p}${lc[k]}`)
		for (const [k, name] of [['lockedTeams', 'lockedTeams'], ['teamView', 'teamView'], ['randomStart', 'randomStartPosition']])
			if (lc[k]) settings.push(`${name} = ${lc[k] === '1'}`)
		const bonus = hasBonus(lc)
		const unlock = lc.blocked.length > 0 && lc.unlockAfter > 0
		const notice = lc.endNotice && lc.endMinutes > 0
		const timed = unlock || notice
		const lobby = settings.length || lc.teams || lc.nation || lc.ai !== KEEP || lc.resetAddons || addonList.length

		add(`-- ${ascii(tr(cfg.name || map.name || 'Karte'))}${cfg.seed !== undefined ? ` (Seed ${cfg.seed})` : ''}`,
			note('', 'Begleitskript für Return to the Roots, erzeugt mit dem S2-Kartengenerator.'),
			note('', 'Die Datei muss genauso heißen wie die Karte und im selben Ordner liegen.'),
			'--',
			...summary(map, lc, { bonus, unlock, notice }),
			'--',
			note('', 'Die nächste Zeile braucht der Generator, um das Skript wieder zu laden.'),
			MARK + JSON.stringify({ ...lc, addons: Object.fromEntries(addonList.map(([id]) => [id, lc.addons[id]])), harborless: !map.harbors.length }).replace(/[\x7f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')),
			'',
			'function getRequiredLuaVersion()',
			'    return 1',
			'end',
			'')

		// Lobby
		add(note('', 'Was im Spielmenü geändert werden darf'),
			'function getAllowedChanges()',
			'    return {',
			`        general = ${lc.allowGeneral}, addonsAll = ${lc.allowAddons}, swapping = ${lc.allowSwap}, playerState = ${lc.allowSlots},`,
			`        ownNation = ${lc.allowOwn}, ownColor = ${lc.allowOwn}, ownTeam = ${lc.allowOwn},`,
			`        aiNation = ${lc.allowAi}, aiColor = ${lc.allowAi}, aiTeam = ${lc.allowAi}`,
			'    }',
			'end',
			'')
		if (lobby) {
			add(note('', 'Addons, die diese Spielversion nicht kennt, sind nil und werden übersprungen'),
				'local function setAddon(id, value)',
				'    if id ~= nil then rttr:SetAddon(id, value) end',
				'end',
				'',
				'function onSettingsReady()')
			if (lc.resetAddons) add('    rttr:ResetAddons()')
			for (const [id, label, options] of addonList) {
				const v = lc.addons[id]
				add(`    setAddon(ADDON_${id}, ${options ? v : v === 1}) -- ${ascii(tr(label))}: ${ascii(tr(options ? options[v] : v ? 'an' : 'aus'))}`)
			}
			if (settings.length) add(`    rttr:SetGameSettings({ ${settings.join(', ')} })`)
			if (lc.teams || lc.nation || lc.ai !== KEEP) {
				if (lc.teams) add(`    local teams = { ${teamsOf(map, lc.teams).join(', ')} }`)
				add('    for i = 0, rttr:GetNumPlayers() - 1 do', '        local player = rttr:GetPlayer(i)')
				if (lc.ai !== KEEP) add(`        if i > 0 and player:IsFree() then player:SetAI(${lc.ai}) end`)
				add('        if not player:IsClosed() then')
				if (lc.teams) add('            if teams[i + 1] then player:SetTeam(teams[i + 1]) end')
				if (lc.nation) add(`            player:SetNation(NAT_${lc.nation})`)
				add('        end', '    end')
			}
			add('end', '')
		}

		// Spiel
		if (lc.barrier && map.harbors.length) {
			add('local harbors = {', map.harbors.map((i) => `    {${i % w}, ${(i / w) | 0}}`).join(',\n'), '}', '')
		}
		if (lc.blocked.length) add(`local blocked = { ${lc.blocked.map((b) => `BLD_${b}`).join(', ')} }`, '')
		if (timed) {
			add(note('', 'Spielzeit in Minuten. Die Länge eines Spieltakts hängt von der Spielgeschwindigkeit ab.'),
				'local gfPerMinute = 1200',
				'local function measure()',
				'    local ok, text = pcall(function() return rttr:FormatNumGFs(72000) end)',
				'    if not ok or type(text) ~= "string" then return end',
				'    local seconds = 0',
				'    for part in text:gmatch("%d+") do seconds = seconds * 60 + tonumber(part) end',
				'    if seconds > 0 then gfPerMinute = 72000 * 60 / seconds end',
				'end',
				'local function minutes() return rttr:GetGF() / gfPerMinute end',
				'')
		}
		if (unlock || notice) {
			add(note('', 'Was schon passiert ist, wird mit dem Spielstand gespeichert'),
				'local done = { unlocked = false, warned = false, ended = false }',
				'function onSave(saveGame)',
				'    saveGame:PushBool(done.unlocked)',
				'    saveGame:PushBool(done.warned)',
				'    saveGame:PushBool(done.ended)',
				'    return true',
				'end',
				'function onLoad(saveGame)',
				'    done.unlocked = saveGame:PopBool()',
				'    done.warned = saveGame:PopBool()',
				'    done.ended = saveGame:PopBool()',
				'    return true',
				'end',
				'')
		}
		const list = (entries) => entries.filter(([, v]) => v > 0).map(([k, v]) => `[${k}] = ${v}`).join(', ')
		const waresOf = ([boards, stones, food, coins]) => list([['GD_BOARDS', boards], ['GD_STONES', stones], ['GD_FISH', food], ['GD_MEAT', food], ['GD_BREAD', food], ['GD_COINS', coins]])
		const peopleOf = (row) => list([['JOB_PRIVATE', row[4]], ['JOB_GENERAL', row[5]]])
		if (bonus && lc.bonusFor === 'each') {
			add(note('', 'Startausstattung je Platz im Spielmenü, beginnend mit 1'), 'local startBonus = {')
			lc.bonusEach.forEach((row, p) => {
				const parts = [['wares', waresOf(row)], ['people', peopleOf(row)]].filter(([, v]) => v).map(([k, v]) => `${k} = { ${v} }`)
				if (parts.length) add(`    [${p + 1}] = { ${parts.join(', ')} },`)
			})
			add('}', '')
		} else if (bonus) {
			const row = BONUS.map((k) => lc[k])
			const wares = waresOf(row)
			const people = peopleOf(row)
			const who = { all: 'true', ai: 'player:IsAI()', human: 'player:IsHuman()', players: 'true' }[lc.bonusFor]
			add('local function giveBonus(player)',
				`    if not (${who}) then return end`)
			if (wares) add(`    player:AddWares({ ${wares} })`)
			if (people) add(`    player:AddPeople({ ${people} })`)
			add('end', '')
		}
		if (lc.welcome) {
			const lines = [tr(`${tr(cfg.name || map.name || 'Karte')} - ${n} Spieler, ${map.g.w} x ${map.g.h} Felder.`)]
			if (cfg.duration) lines.push(tr(`Geplante Spieldauer: ${cfg.duration} Minuten (${S2.LEVELS_OF_PLAY?.[cfg.level]?.label || ''}).`))
			if (map.harbors.length) lines.push(tr(`${map.harbors.length} Hafenplätze.`))
			if (lc.blocked.length) lines.push(tr(`Gesperrt${unlock ? ` bis Minute ${lc.unlockAfter}` : ''}: ${buildingList(lc.blocked)}.`))
			if (notice) lines.push(tr(`Geplantes Ende nach ${lc.endMinutes} Minuten.`))
			if (lc.welcomeText.trim()) lines.push('', lc.welcomeText.trim())
			add(`local welcome = ${str(lines.join('\n'))}`, '')
		}

		add('function onStart(isFirstStart)')
		if (timed) add('    measure()')
		if (lc.blocked.length || lc.hqTent) {
			add(note('    ', 'Sperren und Aussehen werden nicht im Spielstand gespeichert und daher bei jedem Start gesetzt'),
				'    for i = 0, rttr:GetNumPlayers() - 1 do',
				'        local player = rttr:GetPlayer(i)')
			if (lc.blocked.length && unlock) add('        if not done.unlocked then', '            for _, b in ipairs(blocked) do player:DisableBuilding(b) end', '        end')
			else if (lc.blocked.length) add('        for _, b in ipairs(blocked) do player:DisableBuilding(b) end')
			if (lc.hqTent) add('        player:ModifyHQ(true)')
			add('    end')
		}
		if (lc.barrier && map.harbors.length)
			add(note('    ', 'Die KI baut in diesem Umkreis keine Militärgebäude, Hafenplätze bleiben frei'),
				'    local world = rttr:GetWorld()',
				'    for _, pos in ipairs(harbors) do',
				`        world:SetComputerBarrier(${lc.barrierRadius}, pos[1], pos[2])`,
				'    end')
		if (bonus || lc.welcome) {
			add('    if not isFirstStart then return end')
			if (bonus && lc.bonusFor === 'players')
				add(note('    ', 'Nummern der Plätze im Spielmenü, beginnend mit 1'),
					`    for _, number in ipairs({ ${lc.bonusPlayers.join(', ')} }) do`,
					'        if number <= rttr:GetNumPlayers() then giveBonus(rttr:GetPlayer(number - 1)) end',
					'    end')
			else if (bonus && lc.bonusFor === 'each')
				add('    for i = 0, rttr:GetNumPlayers() - 1 do',
					'        local bonus = startBonus[i + 1]',
					'        if bonus and bonus.wares then rttr:GetPlayer(i):AddWares(bonus.wares) end',
					'        if bonus and bonus.people then rttr:GetPlayer(i):AddPeople(bonus.people) end',
					'    end')
			else if (bonus) add('    for i = 0, rttr:GetNumPlayers() - 1 do giveBonus(rttr:GetPlayer(i)) end')
			if (lc.welcome) add(`    rttr:MissionStatement(-1, ${str(tr(cfg.name || map.name || 'Karte'))}, welcome, IM_READER, false)`)
		}
		add('end', '')

		if (timed) {
			add('function onGameFrame(gf)',
				'    if gf % 100 ~= 0 then return end',
				'    local now = minutes()')
			if (unlock)
				add(`    if not done.unlocked and now >= ${lc.unlockAfter} then`,
					'        done.unlocked = true',
					'        for i = 0, rttr:GetNumPlayers() - 1 do',
					'            local player = rttr:GetPlayer(i)',
					'            for _, b in ipairs(blocked) do player:EnableBuilding(b, ' + (lc.blocked.length <= 9) + ') end', // bei vielen Gebäuden keine Flut von Meldungen
					'        end',
					`        rttr:Chat(-1, ${str(tr(`Freigeschaltet: ${buildingList(lc.blocked)}`))})`,
					'    end')
			if (notice)
				add(`    if not done.warned and now >= ${Math.max(0, lc.endMinutes - 15)} then`,
					'        done.warned = true',
					`        rttr:Chat(-1, ${str(tr(`Noch etwa 15 Minuten bis zum geplanten Ende nach ${lc.endMinutes} Minuten.`))})`,
					'    end',
					`    if not done.ended and now >= ${lc.endMinutes} then`,
					'        done.ended = true',
					`        rttr:Chat(-1, ${str(tr(`Die geplante Spielzeit von ${lc.endMinutes} Minuten ist erreicht.`))})`,
					'    end')
			add('end', '')
		}
		return L.join('\n')
	}

	/* ---------- Skript wieder einlesen ---------- */

	/** Entfernt Kommentare. Zeichenketten und Zeilenumbrüche bleiben stehen. */
	const uncomment = (s) =>
		s.replace(/"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|--\[(=*)\[[\s\S]*?\]\1\]|--[^\n]*|\[(=*)\[[\s\S]*?\]\2\]/g, (m) =>
			m.startsWith('--') ? m.replace(/[^\n]/g, '') : m)
	const unquote = (s) => s.slice(1, -1).replace(/\\([\s\S])/g, (_, c) => (c === 'n' ? '\n' : c))

	/** Zeilen der Begrüßung, die der Generator selbst schreibt (deutsch und englisch, ohne Umlaute). */
	const OWN_LINES = [/ - \d+ (Spieler|players?), \d+ x \d+ /, /^(Geplante Spieldauer|Planned game length): /, /^\d+ (Hafenplaetze|harbou?r sites?)\.$/, /^(Gesperrt|Disabled)\b.*: /, /^(Geplantes Ende|Planned end) /]

	/** Werte, die im Code stehen. Was fehlt, ist aus. */
	function readCode(code, map) {
		const one = (re) => re.exec(code)?.[1]
		const out = {}
		const settings = [...code.matchAll(/SetGameSettings\s*\(\s*\{([^}]*)\}/g)].map((m) => m[1]).join(',')
		for (const [k, p] of [['speed', 'GS_'], ['objective', 'GO_'], ['startWares', 'SWR_'], ['fow', 'EXP_']])
			out[k] = new RegExp(`\\b${k}\\s*=\\s*${p}(\\w+)`).exec(settings)?.[1] ?? KEEP
		for (const [k, name] of [['lockedTeams', 'lockedTeams'], ['teamView', 'teamView'], ['randomStart', 'randomStartPosition']])
			out[k] = { true: '1', false: '0' }[new RegExp(`\\b${name}\\s*=\\s*(true|false)`).exec(settings)?.[1]] ?? KEEP
		out.nation = one(/:SetNation\s*\(\s*NAT_(\w+)/) ?? KEEP
		out.ai = one(/:SetAI\s*\(\s*(\d)\s*\)/) ?? KEEP
		out.resetAddons = /:ResetAddons\s*\(/.test(code)
		out.addons = {}
		for (const [, id, v] of code.matchAll(/\bsetAddon\s*\(\s*ADDON_(\w+)\s*,\s*(true|false|\d+)\s*\)/gi)) out.addons[id] = v === 'true' ? 1 : v === 'false' ? 0 : +v

		const allowed = one(/function\s+getAllowedChanges\s*\(\s*\)([\s\S]*?)\}/)
		if (allowed !== undefined) {
			const may = (...names) => names.every((n) => new RegExp(`\\b${n}\\s*=\\s*true\\b`).test(allowed))
			Object.assign(out, {
				allowGeneral: may('general'), allowAddons: may('addonsAll'), allowSwap: may('swapping'), allowSlots: may('playerState'),
				allowOwn: may('ownNation', 'ownColor', 'ownTeam'), allowAi: may('aiNation', 'aiColor', 'aiTeam'),
			})
		}

		const team = one(/\blocal\s+teams\s*=\s*\{([^}]*)\}/)?.match(/TM_\w+/g)
		if (team) {
			const same = (mode) => String(teamsOf(map, mode)) === String(team)
			out.teams = team.every((t) => t === 'TM_NONE') ? 'ffa' : (['two', 'cross', 'pairs', 'oneVsAll'].find(same) ?? null)
		} else out.teams = KEEP

		// Frühere Skripte des Generators hatten den Radius in einer Variablen
		const radius = one(/:SetComputerBarrier\s*\(\s*(\d+)/) ?? (/:SetComputerBarrier\s*\(\s*radius\b/.test(code) ? one(/\blocal\s+radius\s*=\s*(\d+)/) : undefined)
		out.barrier = radius !== undefined
		if (out.barrier) out.barrierRadius = +radius
		out.hqTent = /:ModifyHQ\s*\(\s*(true|1)\b/.test(code)
		out.blocked = [...new Set((one(/\blocal\s+blocked\s*=\s*\{([^}]*)\}/) ?? [...code.matchAll(/:DisableBuilding\s*\(([^)]*)\)/g)].map((m) => m[1]).join()).match(/BLD_\w+/g) || [])].map((b) => b.slice(4))
		out.unlockAfter = +(one(/not\s+done\.unlocked\s+and\s+now\s*>=\s*([\d.]+)/) ?? 0)
		const end = one(/not\s+done\.ended\s+and\s+now\s*>=\s*([\d.]+)/)
		out.endNotice = end !== undefined
		if (out.endNotice) out.endMinutes = +end

		const bonus = one(/function\s+giveBonus\s*\(\s*player\s*\)([\s\S]*?)\n\s*end\s*(?:\n|$)/)
		const IDS = ['GD_BOARDS', 'GD_STONES', 'GD_FISH', 'GD_COINS', 'JOB_PRIVATE', 'JOB_GENERAL'] // Reihenfolge wie BONUS
		const amount = (s, id) => +(new RegExp(`\\[\\s*${id}\\s*\\]\\s*=\\s*(\\d+)`).exec(s)?.[1] ?? 0)
		out.bonusFor = 'none'
		const each = one(/\blocal\s+startBonus\s*=\s*\{([\s\S]*?)\n\}/)
		if (each !== undefined) {
			out.bonusFor = 'each'
			out.bonusEach = []
			for (const [, n, row] of each.matchAll(/\[\s*(\d+)\s*\]\s*=([\s\S]*?)(?=\[\s*\d+\s*\]\s*=|$)/g)) if (n >= 1 && n <= 8) out.bonusEach[n - 1] = IDS.map((id) => amount(row, id))
		} else if (bonus !== undefined) {
			const who = /if\s+not\s*\((.*)\)\s*then/.exec(bonus)?.[1]
			out.bonusFor = { true: 'all', 'player:IsAI()': 'ai', 'player:IsHuman()': 'human' }[who] ?? 'all'
			const numbers = one(/for\s+_\s*,\s*number\s+in\s+ipairs\s*\(\s*\{([\d,\s]*)\}/)
			if (numbers !== undefined) {
				out.bonusFor = 'players'
				out.bonusPlayers = (numbers.match(/\d+/g) || []).map(Number)
			}
			BONUS.forEach((k, c) => (out[k] = amount(bonus, IDS[c])))
		}

		const hello = one(/\blocal\s+welcome\s*=\s*("(?:\\[\s\S]|[^"\\])*")/)
		out.welcome = hello !== undefined
		let ownHello = true
		if (out.welcome) {
			const all = unquote(hello)
			const at = all.indexOf('\n\n')
			out.welcomeText = at < 0 ? '' : all.slice(at + 2)
			ownHello = (at < 0 ? all : all.slice(0, at)).split('\n').every((l) => OWN_LINES.some((re) => re.test(l)))
		}
		return { out, ownHello }
	}

	/**
	 * Liest die Einstellungen aus einem Skript. Es gilt, was im Code steht, auch nach Änderungen von Hand.
	 * Die Kommentarzeile mit den Einstellungen ergänzt nur, was sich aus dem Code nicht ablesen lässt.
	 * Ergebnis: { config, foreign: Zeilen, die beim Speichern verloren gingen, otherMap: Skript einer anderen Karte }
	 */
	S2.luaRead = function (text, { map, cfg }) {
		const source = String(text).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n')
		const code = uncomment(source)
		if (!/\bfunction\s+(getRequiredLuaVersion|getAllowedChanges|on[A-Z]\w+)\s*\(|\brttr\s*:/.test(code)) throw new Error('Das ist kein Lua-Skript für Return to the Roots.')
		let saved = null
		let harborless = false
		try {
			const data = JSON.parse(new RegExp(`^${MARK}(\\{.*\\})\\s*$`, 'm').exec(source)[1])
			saved = S2.luaClean(data)
			harborless = data.harborless === true
		} catch {}
		const { out, ownHello } = readCode(code, map)
		const base = saved || { ...S2.LUA_DEFAULTS, endMinutes: cfg?.duration || S2.LUA_DEFAULTS.endMinutes }
		if (saved) {
			// Im Code nicht oder nur ungenau enthalten
			if (out.teams !== KEEP && saved.teams !== KEEP) out.teams = saved.teams
			if (!out.barrier && !/\blocal\s+harbors\b/.test(code)) out.barrier = saved.barrier && harborless
			if (out.welcomeText !== undefined && ascii(saved.welcomeText.trim()) === out.welcomeText) out.welcomeText = saved.welcomeText
			if (out.bonusFor === 'none' && !hasBonus(saved)) out.bonusFor = saved.bonusFor
			if (!out.blocked.length && !saved.blocked.length) out.unlockAfter = saved.unlockAfter
		}
		const lostTeams = out.teams === null
		if (lostTeams) out.teams = KEEP
		const config = S2.luaClean({ ...base, ...out })
		delete config.preset
		const key = (c) => JSON.stringify(Object.keys(S2.LUA_DEFAULTS).filter((k) => k !== 'endMinutes' || c.endNotice).map((k) => (k === 'addons' ? Object.entries(c[k]).sort() : c[k])))
		const preset = [saved?.preset, ...Object.keys(S2.LUA_PRESETS)].find((k) => S2.LUA_PRESETS[k] && key(S2.luaPreset(k, { duration: config.endMinutes })) === key(config))
		if (preset) config.preset = preset

		// Was der Generator aus diesen Einstellungen wieder schreiben würde, ist bekannt. Alles andere ist fremd.
		const plain = (l) =>
			l.trim().replace(/\s+/g, ' ').replace(/^(local welcome = |rttr:MissionStatement\(-1, )"(?:\\.|[^"\\])*"/, '$1""').replace(/^(local teams = \{).*\}$/, lostTeams ? '$&' : '$1}')
		const known = new Set(['local harbors = {', '}', 'world:SetComputerBarrier(radius, pos[1], pos[2])', `local radius = ${config.barrierRadius}`])
		const lang = S2.lang
		for (const l of ['de', 'en']) {
			S2.lang = l
			const again = S2.luaScript({ map: { g: map.g, hq: map.hq, harbors: [0], name: map.name }, cfg: cfg || {} }, { ...config, blocked: out.blocked.filter((b) => Object.hasOwn(BUILDINGS, b)) })
			for (const line of uncomment(again).split('\n')) known.add(plain(line))
		}
		S2.lang = lang
		const raw = source.split('\n')
		const foreign = []
		code.split('\n').forEach((line, i) => {
			const p = plain(line)
			if (!p || /^\{ ?\d+, ?\d+ ?\},?$/.test(p)) return
			if (!known.has(p) || (!ownHello && p.startsWith('local welcome ='))) foreign.push({ line: i + 1, text: raw[i].trim() })
		})
		const spots = /\blocal\s+harbors\s*=\s*\{([\s\S]*?\})\s*\}/.exec(code)?.[1]
		const places = spots === undefined ? null : [...spots.matchAll(/\{\s*(\d+)\s*,\s*(\d+)\s*\}/g)].map((m) => m[2] * map.g.w + +m[1])
		return { config, foreign, otherMap: !!places && String(places.sort((a, b) => a - b)) !== String([...map.harbors].sort((a, b) => a - b)) }
	}
})()
