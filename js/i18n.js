/*
 * Sprachumschaltung Deutsch/Englisch.
 * Die Oberfläche ist auf Deutsch geschrieben. Im englischen Modus übersetzt diese Datei alles, was auf der Seite
 * erscheint, auch Meldungen aus den Rechen-Workern. Schlüssel mit {} stehen für beliebige Werte (Zahlen, Namen),
 * die selbst wieder übersetzt werden. In der Übersetzung stehen {} der Reihe nach oder {1}, {2} … für eine andere Reihenfolge.
 */
'use strict'
;(() => {
	const STORE = 's2-sprache'
	const EN = [
		// Kopfzeile und feste Texte
		['Kartengenerator für Siedler II und RTTR', 'Map generator for The Settlers II and RTTR'],
		['Kartengenerator', 'Map generator'],
		['Siedler II · Return to the Roots', 'The Settlers II · Return to the Roots'],
		['Neue Karte würfeln', 'Roll a new map'],
		['Karte öffnen …', 'Open map …'],
		['Zurück zum Generator', 'Back to the generator'],
		['Einpassen', 'Fit'],
		['Verkleinern', 'Zoom out'],
		['Vergrößern', 'Zoom in'],
		['Kartenvorschau', 'Map preview'],
		['Einstellungen', 'Settings'],
		['Ansicht', 'View'],
		['Darstellung', 'Style'],
		['Ergebnis', 'Result'],
		['Karte', 'Map'],
		['Militärgebäude', 'Military buildings'],
		['Vorhandene .swd oder .wld ansehen und auswerten, auch per Ziehen ins Fenster', 'View and analyse an existing .swd or .wld, also by dragging it into the window'],
		['Karte speichern (.swd)', 'Save map (.swd)'],
		['Begleitskript', 'Companion script'],
		['Begleitskript (.lua)', 'Companion script (.lua)'],
		['Missionsskript (.rtx)', 'Mission script (.rtx)'],
		['Kartencode', 'Map code'],
		['Kopieren', 'Copy'],
		['Skript laden …', 'Load script …'],
		['Gespeichertes Skript zum Bearbeiten laden, auch per Ziehen ins Fenster', 'Load a saved script for editing, also by dragging it into the window'],
		['Geladen: {}', 'Loaded: {}'],
		['Das ist kein Lua-Skript für Return to the Roots.', 'This is not a Lua script for Return to the Roots.'],
		['Die Datei ist zu groß für ein Lua-Skript.', 'The file is too large for a Lua script.'],
		['Das Skript gehört zu einer anderen Karte. Hafenplätze und Teams gelten jetzt für die angezeigte Karte.', 'The script belongs to another map. Harbour sites and teams now apply to the map shown.'],
		['Diese Zeilen kennt der Generator nicht. Sie fehlen im neuen Skript und müssen bei Bedarf von Hand wieder hinein:', 'The generator does not know these lines. They are missing from the new script; add them again by hand if you need them:'],
		['Die nächste Zeile braucht der Generator, um das Skript wieder zu laden.', 'The generator needs the next line to load this script again.'],
		['Kopiert', 'Copied'],
		['Nicht möglich', 'Not possible'],
		['Code zum Weitergeben. Einen fremden Code hier einfügen lädt dessen Karte.', 'Code for sharing. Pasting someone else’s code here loads their map.'],
		['Für eine Kampagne die Karte als MISS200.WLD und das Skript als MIS_0000.RTX ablegen.', 'For a campaign, save the map as MISS200.WLD and the script as MIS_0000.RTX.'],
		['Karte und, falls gewünscht, Skript nach „Return To The Roots\\MAPS“ in deinem Benutzerordner kopieren. Beide müssen gleich heißen ({}). Das Skript stellst du im Bereich „Lua-Skript“ ein.',
			'Copy the map and, if you like, the script to “Return To The Roots\\MAPS” in your user folder. Both must have the same name ({}). Set up the script in the “Lua script” tab.'],
		['{} × {} Felder, {} Häfen, gelesen in {} ms', '{} × {} nodes, {} harbours, read in {} ms'],
		['{} × {} Felder, {} Häfen, berechnet in {} ms', '{} × {} nodes, {} harbours, generated in {} ms'],
		['Geöffnet: {} „{}“ von {}', 'Opened: {} “{}” by {}'],
		['Geöffnet: {} „{}“', 'Opened: {} “{}”'],
		['Geöffnet: {}', 'Opened: {}'],
		['von {}', 'by {}'],
		['Kartencode kopiert. Das Bild ist nicht enthalten, zum Weitergeben die .swd speichern.', 'Map code copied. The picture is not included; save the .swd to share it.'],
		['Kartencode kopiert. Er enthält Seed und alle Einstellungen.', 'Map code copied. It contains the seed and all settings.'],
		['Kopieren war nicht erlaubt. Der Code ist markiert, Strg+C kopiert ihn.', 'Copying was not allowed. The code is selected, Ctrl+C copies it.'],
		['Dieser Kartencode ist unvollständig oder enthält einen Tippfehler.', 'This map code is incomplete or contains a typo.'],
		['Die Datei ist zu groß für eine Siedler-II-Karte.', 'The file is too large for a Settlers II map.'],
		['Der Link war unvollständig, es gelten die Standardwerte.', 'The link was incomplete, default values apply.'],

		// Ansichten und Legenden
		['Höhen', 'Heights'],
		['Bauplätze', 'Building sites'],
		['Rohstoffe', 'Resources'],
		['Ausbreitung', 'Expansion'],
		['Analyse', 'Analysis'],
		['Lua-Skript', 'Lua script'],
		['Standard', 'Standard'],
		['Mapanalyzer', 'Map analyzer'],
		['Baum', 'Tree'],
		['Hafen', 'Harbour'],
		['tief', 'low'],
		['hoch', 'high'],
		['nur Fahne', 'flag only'],
		['Hütte', 'hut'],
		['Haus', 'house'],
		['Schloss', 'castle'],
		['Bergwerk', 'mine'],
		['Kohle', 'Coal'],
		['Eisen', 'Iron'],
		['Gold', 'Gold'],
		['Fisch: {} Punkte', 'Fish: {} points'],
		['Fisch', 'Fish'],
		['Hase', 'Rabbit'],
		['Fuchs', 'Fox'],
		['Hirsch', 'Stag'],
		['Reh', 'Deer'],
		['Ente', 'Duck'],
		['Schaf', 'Sheep'],
		['Hauptquartier {}', 'Headquarters {}'],
		['nicht bebaubar', 'not buildable'],
		['Höhe {}', 'Height {}'],
		['Gemischt', 'Mixed'],
		['Ausbreitung wird berechnet …', 'Calculating expansion …'],
		['{} Militärgebäude besetzen {} % des in der geplanten Zeit erreichbaren Landes.', '{} military buildings occupy {} % of the land reachable within the planned time.'],
		['{} Militärgebäude besetzen {} % des erreichbaren Landes.', '{} military buildings occupy {} % of the reachable land.'],
		['Gemischt heißt: jeweils das größte Gebäude, das auf den Bauplatz passt.', 'Mixed means: always the largest building that fits on the site.'],
		['Häfen auf Inseln', 'Harbours on islands'],
		['bis Gegnerkontakt', 'until enemy contact'],
		['Land', 'Land'],
		['Bretter', 'Boards'],
		['Steine', 'Stones'],
		['Soldaten voll', 'Soldiers (full)'],
		['Spieler', 'Player'],
		['Geschätztes Gebiet jedes Spielers nach {} Bauphasen. Punkte sind Militärgebäude.', 'Estimated territory of each player after {} building phases. Dots are military buildings.'],

		// Formular: Karte
		['Vorlage', 'Preset'],
		['Vorlage wählen …', 'Choose a preset …'],
		['Duell (2 Spieler, gedreht)', 'Duel (2 players, rotated)'],
		['Faire Karte (4 Spieler, gespiegelt)', 'Fair map (4 players, mirrored)'],
		['Drei Reiche (3 Spieler, 120°)', 'Three kingdoms (3 players, 120°)'],
		['Festungen mit Pässen (6 Spieler)', 'Fortresses with passes (6 players)'],
		['Große Schlacht (8 Spieler)', 'Great battle (8 players)'],
		['Inselwelt mit Häfen (4 Spieler)', 'Island world with harbours (4 players)'],
		['Eigene Insel je Spieler (4 Spieler)', 'One island per player (4 players)'],
		['Eigene Binnenmeere (4 Spieler)', 'Private inland seas (4 players)'],
		['Wildnis (5 Spieler, zufällig)', 'Wilderness (5 players, random)'],
		['Name', 'Name'],
		['Autor', 'Author'],
		['Zielspiel', 'Target game'],
		['RTTR und Original', 'RTTR and original'],
		['Nur Original', 'Original only'],
		['RTTR: bis 8 Spieler und 512×512. Original: bis 7 Spieler und 256×256.', 'RTTR: up to 8 players and 512×512. Original: up to 7 players and 256×256.'],
		['Landschaft', 'Landscape'],
		['Grünland', 'Greenland'],
		['Ödland', 'Wasteland'],
		['Winterwelt', 'Winter world'],
		['Breite', 'Width'],
		['Höhe', 'Height'],
		['Kartenrand', 'Map edge'],
		['Offen (Karte ist rundum verbunden)', 'Open (map wraps around)'],
		['Meer', 'Sea'],
		['Unpassierbares Gebirge', 'Impassable mountains'],
		['Offene Ränder gibt es nur in RTTR und nicht bei Drehung um 60° oder 120°. Die 8-fache Symmetrie braucht sie.', 'Open edges exist only in RTTR and not with 60° or 120° rotation. The 8-fold symmetry needs them.'],

		// Formular: Bild
		['Bild als Vorlage', 'Picture as template'],
		['Landkarte, Umriss oder Foto, auch per Ziehen ins Fenster. Das Bild bleibt auf deinem Rechner.', 'Map, outline or photo, also by dragging it into the window. The picture stays on your computer.'],
		['Bild wählen …', 'Choose picture …'],
		['Bild entfernen', 'Remove picture'],
		['Motiv einpassen', 'Fit subject'],
		['maximal', 'maximum'],
		['Tiere: {}', 'Animals: {}'],
		['An Bild anpassen', 'Fit to picture'],
		['So wird das Bild gelesen', 'How the picture is read'],
		['Umriss: Motiv wird Land', 'Outline: subject becomes land'],
		['Farben: wie eine Landkarte', 'Colours: like a map'],
		['Helligkeit: dunkel tief, hell hoch', 'Brightness: dark low, bright high'],
		['Bildtreue', 'Fidelity'],
		['Niedrig: Der Generator darf für bessere Startgebiete und natürlichere Küsten stärker vom Bild abweichen.', 'Low: the generator may deviate more from the picture for better start areas and more natural coasts.'],
		['Detailgrad', 'Detail'],
		['Bildgröße', 'Picture size'],
		['Nach rechts verschieben', 'Move right'],
		['Nach unten verschieben', 'Move down'],
		['Hintergrund ist Meer', 'Background is sea'],
		['Alles in der Farbe des Bildrands, das mit ihm zusammenhängt.', 'Everything in the colour of the picture edge that is connected to it.'],
		['Empfindlichkeit', 'Sensitivity'],
		['Hoch: Auch Farben, die dem Hintergrund ähneln, zählen zum Motiv.', 'High: colours similar to the background also count as subject.'],
		['Innenflächen füllen', 'Fill inner areas'],
		['Für Umrisslinien: Alles innerhalb der Linie wird Land.', 'For outlines: everything inside the line becomes land.'],
		['Umkehren', 'Invert'],
		['Tauscht Motiv und Hintergrund oder hell und dunkel.', 'Swaps subject and background, or bright and dark.'],
		['Dieses Bildformat kann der Browser nicht lesen. PNG, JPG oder WebP funktionieren.', 'The browser cannot read this picture format. PNG, JPG or WebP work.'],

		// Formular: Spieler
		['Spieler und Fairness', 'Players and fairness'],
		['Geplante Spieldauer', 'Planned game length'],
		['Abstände und Rohstoffe richten sich nach der Dauer: Bis zum Ende trifft jeder auf mindestens einen Gegner, Steine und Erze reichen so lange.', 'Distances and resources follow the length: by the end everyone meets at least one enemy, and stones and ores last that long.'],
		['ohne Vorgabe', 'not set'],
		['Spielstärke', 'Skill level'],
		['Anfänger', 'Beginner'],
		['Fortgeschritten', 'Advanced'],
		['Profi', 'Pro'],
		['Profi: gemessen an einem Replay. Fortgeschritten: 70 %, Anfänger: 45 % dieses Tempos (geschätzt).', 'Pro: measured from a replay. Advanced: 70 %, beginner: 45 % of that pace (estimated).'],
		['Kartengröße passend zur Dauer', 'Map size to suit the length'],
		['Angestrebter erster Gegnerkontakt: nach etwa {} Minuten.', 'Targeted first enemy contact: after about {} minutes.'],
		['Vorrat je Spieler: {} Steine, {} Kohle, {} Eisenerz, {} Gold.', 'Supply per player: {} stones, {} coal, {} iron ore, {} gold.'],
		['Auf Inselkarten trifft man sich per Schiff frühestens nach etwa {} Minuten, bei dieser Dauer verbindet der Generator die Spieler deshalb über Land.', 'On island maps, players meet by ship after about {} minutes at the earliest, so for this length the generator connects them by land.'],
		['Auf Inselkarten trifft man sich per Schiff frühestens nach etwa {} Minuten.', 'On island maps, players meet by ship after about {} minutes at the earliest.'],
		['Startplätze', 'Start positions'],
		['Möglichst weit verteilt', 'Spread as far as possible'],
		['Sechseck', 'Hexagon'],
		['Kreis', 'Circle'],
		['Rechteck', 'Rectangle'],
		['Dreieck', 'Triangle'],
		['Linie', 'Line'],
		['Selbst auf der Karte setzen', 'Place on the map yourself'],
		['Plätze zurücksetzen', 'Reset positions'],
		['In die Karte klicken setzt den nächsten Startplatz ({} von {}). Die übrigen ergeben sich aus der Symmetrie.', 'Clicking on the map sets the next start position ({} of {}). The others follow from the symmetry.'],
		['In die Karte klicken setzt den nächsten Startplatz ({} von {}). Fehlende Plätze werden automatisch verteilt.', 'Clicking on the map sets the next start position ({} of {}). Missing positions are placed automatically.'],
		['Abstand zum nächsten Gegner', 'Distance to the nearest enemy'],
		['In Feldern Luftlinie, für alle Spieler möglichst gleich. Ganz links: so weit wie möglich.', 'In nodes as the crow flies, as equal as possible for all players. Far left: as far as possible.'],
		['{} Felder', '{} nodes'],
		['Abstand zur Mitte', 'Distance to the centre'],
		['Alle Spieler über Land verbinden', 'Connect all players by land'],
		['Aus: Startplätze dürfen auf eigenen Inseln liegen.', 'Off: start positions may lie on their own islands.'],
		['Garantierte Startrohstoffe', 'Guaranteed starting resources'],
		['Jeder Spieler erhält einen Berg mit Kohle, Eisen und Gold, dazu Wald, Steine und einen Fischteich.', 'Every player gets a mountain with coal, iron and gold, plus forest, stones and a fishing pond.'],
		['Rohstoffe ausgleichen', 'Balance resources'],
		['Gleicht Holz, Granit und Erze im Umkreis jedes Startplatzes an.', 'Evens out wood, granite and ores around every start position.'],
		['Symmetrie', 'Symmetry'],
		['Keine', 'None'],
		['Passend zur Spielerzahl', 'To suit the number of players'],
		['2-fach: links/rechts gespiegelt', '2-fold: mirrored left/right'],
		['2-fach: oben/unten gespiegelt', '2-fold: mirrored top/bottom'],
		['2-fach: um 180° gedreht', '2-fold: rotated by 180°'],
		['2-fach: diagonal ╲ gespiegelt', '2-fold: mirrored diagonally ╲'],
		['2-fach: diagonal ╱ gespiegelt', '2-fold: mirrored diagonally ╱'],
		['3-fach: um 120° gedreht', '3-fold: rotated by 120°'],
		['4-fach: in beide Richtungen gespiegelt', '4-fold: mirrored both ways'],
		['6-fach: um 60° gedreht', '6-fold: rotated by 60°'],
		['6-fach: gespiegelt (3 Achsen)', '6-fold: mirrored (3 axes)'],
		['8-fach: gespiegelt und versetzt', '8-fold: mirrored and offset'],
		['8-fach: gedreht und versetzt', '8-fold: rotated and offset'],
		['Die spielbare Fläche ist ein Sechseck in der Kartenmitte.', 'The playable area is a hexagon in the centre of the map.'],
		['Je {} Startgebiete sind gleich aufgebaut, die Gruppen untereinander nur ähnlich.', 'Groups of {} start areas are identical; the groups are only similar to each other.'],
		['Alle Startgebiete sind gleich aufgebaut.', 'All start areas are identical.'],
		['Fairste aus 20 Karten suchen', 'Find the fairest of 20 maps'],
		['Karte {} von 20 …', 'Map {} of 20 …'],
		['Suche läuft …', 'Searching …'],
		['Keine der 20 Karten war ausgewogener als diese.', 'None of the 20 maps was more balanced than this one.'],

		// Formular: Gelände
		['Gelände', 'Terrain'],
		['Aufbau', 'Layout'],
		['Nach Höhenlage', 'By elevation'],
		['Nach Startplätzen', 'By start positions'],
		['Nach Startplätzen: Grenzen und umkämpfte Rohstoffe entstehen zwischen den Spielern.', 'By start positions: borders and contested resources lie between the players.'],
		['Grenzen zwischen Spielern', 'Borders between players'],
		['Offen', 'Open'],
		['Gebirge mit Pässen', 'Mountains with passes'],
		['Geschlossenes Gebirge', 'Closed mountains'],
		['Umkämpfte Rohstoffe', 'Contested resources'],
		['Gold, Eisen und Kohle', 'Gold, iron and coal'],
		['Gebirge (Anteil am Land)', 'Mountains (share of land)'],
		['Unpassierbare Gipfel', 'Impassable peaks'],
		['Anteil am Gebirge', 'Share of mountains'],
		['Größe der Strukturen', 'Size of structures'],
		['Zerklüftung', 'Ruggedness'],
		['Höhenunterschiede', 'Height differences'],
		['Ebenes Bauland', 'Flat building land'],
		['Glättet Hügel außerhalb der Berge, das schafft Platz für Bauernhöfe.', 'Smooths hills outside the mountains, which makes room for farms.'],
		['Eingeschränktes Bauland', 'Restricted building land'],
		['Kleine Buckel und einzelne Hindernisse auf freiem Land: An mehr Stellen passen nur kleine oder mittlere Gebäude. Mittlere Plätze gibt es nur für das Zielspiel Return to the Roots. Rund um die Startplätze bleibt alles frei.',
			'Small bumps and single obstacles on open land: more places only fit small or medium buildings. Medium sites only appear for the target game Return to the Roots. The area around the start positions stays clear.'],
		['Größte Steigung im Gebirge', 'Steepest slope in the mountains'],
		['Vielfalt der Küsten', 'Variety of coasts'],
		['Strände, Schilf, Wiesen und Steilküsten', 'Beaches, reeds, meadows and cliffs'],
		['Teilgebiete', 'Sub-areas'],
		['Wälder', 'Forests'],
		['Blumenwiesen', 'Flower meadows'],
		['nur Straßen, keine Gebäude', 'roads only, no buildings'],
		['Kalte Gebiete', 'Cold areas'],
		['Flüsse und Seen', 'Rivers and lakes'],
		['Flüsse', 'Rivers'],
		['Art der Flüsse', 'Type of rivers'],
		['Flach (überquerbar und bebaubar)', 'Shallow (crossable and buildable)'],
		['Tief (Hindernis mit Furten)', 'Deep (obstacle with fords)'],
		['Seen entlang der Flüsse', 'Lakes along the rivers'],
		['Einzelne Seen', 'Separate lakes'],
		['Bergbau', 'Mining'],
		['Granit im Berg', 'Granite in the mountain'],
		['Schmelzen und Schmieden brauchen je Eisenerz zwei Kohle, Münzen je Gold eine.', 'Smelting and forging take two coal per iron ore, minting takes one per gold.'],
		['Die vier Werte zählen im Verhältnis zueinander. Bei 0 gibt es keinen Granit für Bergwerke.', 'The four values count relative to each other. At 0 there is no granite for mines.'],
		['Ergiebigkeit', 'Richness'],
		['Bauplätze im Gebirge', 'Building sites in the mountains'],
		['0 % schaltet sie ab.', '0 % turns them off.'],
		['Bäume im Gebirge', 'Trees in the mountains'],
		['Bäume auf Bergwerksflächen verhindern dort Bergwerke.', 'Trees on mining spots prevent mines there.'],
		['Steine im Gebirge', 'Stones in the mountains'],
		['Bewuchs und Tiere', 'Vegetation and animals'],
		['Bäume', 'Trees'],
		['Zusammenhängende Wälder', 'Connected forests'],
		['Hoch: geschlossene Wälder. Niedrig: viele Einzelbäume.', 'High: dense forests. Low: many single trees.'],
		['Tiere', 'Animals'],
		['Dekoration', 'Decoration'],
		['Seefahrt', 'Seafaring'],
		['Hafenplätze setzen', 'Place harbour sites'],
		['Höchstens je Landmasse', 'At most per landmass'],
		['Leben mehr Spieler auf einer Landmasse, zählt deren Anzahl.', 'If more players live on a landmass, their number counts.'],
		['Mindestabstand der Häfen', 'Minimum distance between harbours'],
		['Mindestabstand zum Startplatz', 'Minimum distance to start position'],
		['Umstrittene Häfen vermeiden', 'Avoid contested harbours'],
		['Jeden Hafen erreicht ein Spieler klar vor allen anderen. Den nächstgelegenen bekommt so immer sein Besitzer.', 'One player clearly reaches each harbour before all others, so the nearest one always goes to its owner.'],
		['Eigenes Binnenmeer je Spieler', 'Private inland sea per player'],
		['Die Insel darin erreicht nur, wer das Startgebiet besitzt.', 'Only whoever owns the start area can reach the island inside.'],
		['Belohnungsinseln im Meer', 'Reward islands in the sea'],
		['Belohnung', 'Reward'],
		['Gold und Eisen', 'Gold and iron'],
		['Freies Bauland', 'Free building land'],
		['Texturen', 'Textures'],

		// Texturen
		['Set speichern', 'Save set'],
		['Textur oder Set laden', 'Load texture or set'],
		['Set exportieren', 'Export set'],
		['Set löschen', 'Delete set'],
		['Standardtexturen', 'Standard textures'],
		['Textur-Set', 'Texture set'],
		['Für eigene Grafiken eine TEX5, TEX6 oder TEX7.LBM (auch PNG/BMP) laden. Die Vorschau übernimmt deren Farben, die Datei bleibt auf deinem Rechner.', 'For your own graphics, load a TEX5, TEX6 or TEX7.LBM (also PNG/BMP). The preview takes its colours; the file stays on your computer.'],
		['Name des Textur-Sets:', 'Name of the texture set:'],
		['Mein Set', 'My set'],
		['„{}“ konnte nicht geladen werden: {}', '“{}” could not be loaded: {}'],
		['Mehrere Texturen je Stufe wechseln sich in Flecken ab. Was sie erlauben, steht im Hinweis beim Überfahren.', 'Several textures per level alternate in patches. What they allow is shown when hovering.'],
		['Sondertexturen funktionieren nur im Original.', 'Special textures only work in the original.'],
		['Das ist kein Textur-Set.', 'This is not a texture set.'],
		['Keine LBM-Texturdatei im PBM-Format.', 'Not an LBM texture file in PBM format.'],
		['Die LBM-Datei ist unvollständig.', 'The LBM file is incomplete.'],
		['Eine Texturdatei muss mindestens 256×256 Pixel groß sein.', 'A texture file must be at least 256×256 pixels.'],
		['Meer', 'Sea'],
		['Küste', 'Coast'],
		['Tiefland', 'Lowland'],
		['Bergfuß', 'Foothills'],
		['Hochland', 'Highland'],
		['Gipfel', 'Peaks'],
		['Savanne', 'Savannah'],
		['Dunkle Steppe', 'Dark steppe'],
		['Taiga', 'Taiga'],
		['Wiese {}', 'Meadow {}'],
		['Weide {}', 'Pasture {}'],
		['Taiga/Tundra', 'Taiga/tundra'],
		['Tundra {}', 'Tundra {}'],
		['Steppe', 'Steppe'],
		['Helle Steppe', 'Light steppe'],
		['Blumenwiese', 'Flower meadow'],
		['Blumenweide', 'Flower pasture'],
		['Bergwiese', 'Mountain meadow'],
		['Alpweide', 'Alpine pasture'],
		['Schnee', 'Snow'],
		['Bebaubarer Berg', 'Buildable mountain'],
		['Wüste', 'Desert'],
		['Wüste 2', 'Desert 2'],
		['Ödland 2', 'Wasteland 2'],
		['Eis', 'Ice'],
		['Eis 2', 'Ice 2'],
		['Sumpf', 'Swamp'],
		['Lavaboden', 'Lava ground'],
		['Treibeis', 'Drift ice'],
		['Berg {}', 'Mountain {}'],
		['Lavagestein', 'Lava rock'],
		['Packeis', 'Pack ice'],
		['Lava', 'Lava'],
		['Riff', 'Reef'],
		['Moor mit Riff', 'Moor with reef'],
		['Wasser', 'Water'],
		['Moor', 'Moor'],
		['Flachwasser', 'Shallow water'],
		['Flaches Moor', 'Shallow moor'],
		['Berg {} bebaubar ({})', 'Mountain {} buildable ({})'],
		['Berg {} mit Schneerand ({})', 'Mountain {} with snow edge ({})'],
		['Gebäude, Straßen, Felder und Brunnen', 'Buildings, roads, fields and wells'],
		['Gebäude und Straßen, keine Felder', 'Buildings and roads, no fields'],
		['nur Straßen und Fahnen', 'roads and flags only'],
		['nicht begehbar, Rand nutzbar', 'not walkable, edge usable'],
		['nur Bergwerke und Straßen', 'mines and roads only'],
		['unpassierbar, auch der Rand', 'impassable, edge too'],
		['Schiffe und Fische', 'ships and fish'],
		['sieht aus wie Wasser, ist aber bebaubar', 'looks like water but is buildable'],

		// Dateien öffnen
		['Das ist keine Siedler-II-Karte (.swd oder .wld).', 'This is not a Settlers II map (.swd or .wld).'],
		['Die Karte hat eine unbekannte Landschaft.', 'The map has an unknown landscape.'],
		['Die Kartendatei hat ein unbekanntes Format.', 'The map file has an unknown format.'],
		['Karten mit {} × {} Feldern werden nicht unterstützt.', 'Maps with {} × {} nodes are not supported.'],
		['Die Kartendatei ist beschädigt (Ebene {} von 14).', 'The map file is damaged (layer {} of 14).'],
		['Die Kartendatei ist unvollständig oder beschädigt.', 'The map file is incomplete or damaged.'],
		['Signatur', 'signature'],
		['Kopfkennung', 'header id'],
		['Größe widersprüchlich', 'inconsistent size'],
		['Block {}: Kennung', 'block {}: id'],
		['Block {}: Größe', 'block {}: size'],
		['Block {}: Länge', 'block {}: length'],
		['Ende der Tierliste fehlt', 'end of animal list missing'],
		['Überzählige Daten', 'surplus data'],
		['Textur an Knoten {} kennt RTTR nicht', 'RTTR does not know the texture at node {}'],
		['Baum an Knoten {}', 'tree at node {}'],
		['Granit an Knoten {}', 'granite at node {}'],
		['Objekt an Knoten {}', 'object at node {}'],
		['Objekttyp an Knoten {}', 'object type at node {}'],
		['Rohstoff an Knoten {}', 'resource at node {}'],
		['Spielerzahl', 'Players'],
		['Spieler {} hat keinen Startplatz', 'player {} has no start position'],

		// Meldungen des Generators
		['{} Spieler lassen sich nicht gleichmäßig auf eine {}-fache Symmetrie verteilen. Nicht alle Startplätze sind gleichwertig.', '{} players cannot be spread evenly over a {}-fold symmetry. Not all start positions are equivalent.'],
		['Für so viele Spieler ist die Karte zu klein.', 'The map is too small for this many players.'],
		['Zwei Startplätze liegen nur {} Felder auseinander, ihre Gebiete würden sich überschneiden. Größere Karte oder weniger Spieler wählen.', 'Two start positions are only {} nodes apart; their territories would overlap. Choose a larger map or fewer players.'],
		['Geringster Abstand zweier Spieler: {} Felder. Das wird sehr eng.', 'Smallest distance between two players: {} nodes. That will be very tight.'],
		['Der Gegnerabstand von {} Feldern ist hier nicht genau möglich, erreicht werden {}.', 'An enemy distance of {} nodes is not exactly possible here; reached: {}.'],
		['{} bis {}', '{} to {}'],
		['Nicht alle Spieler treffen in {} Minuten auf einen Gegner. Eine kleinere Karte, weniger Meer oder automatisch verteilte Startplätze helfen.', 'Not all players meet an enemy within {} minutes. A smaller map, less sea or automatically placed start positions help.'],
		['Rohstoffe reichen nicht für alle Spieler bis zum Ende: {}. Eine größere Karte oder mehr Gebirge schafft Platz.', 'Resources do not last until the end for all players: {}. A larger map or more mountains make room.'],
		['{} etwa {} Minuten', '{} about {} minutes'],
		['Eisenerz', 'Iron ore'],
		['Per Schiff trifft man sich frühestens nach etwa {} Minuten. Für {} Minuten wurden die Spieler daher über Land verbunden.', 'By ship, players meet after about {} minutes at the earliest. For {} minutes they were therefore connected by land.'],
		['Nicht jede Insel ließ sich rechtzeitig per Schiff erreichen, Spieler wurden daher über Land verbunden.', 'Not every island could be reached by ship in time, so players were connected by land.'],
		['Gebirge für den Erzbedarf auf {} % des Landes erhöht.', 'Mountains raised to {} % of the land for the ore demand.'],
		['Kein Platz für umkämpfte Vorkommen zwischen den Spielern.', 'No room for contested deposits between the players.'],
		['Ein Startgebiet hat keinen Platz für garantierte Rohstoffe.', 'One start area has no room for guaranteed resources.'],
		['Für ein eigenes Binnenmeer ist die Karte je Spieler zu klein.', 'The map is too small for a private inland sea per player.'],
		['Nur {} von {} Belohnungsinseln fanden Platz. Mehr Meer schafft Raum.', 'Only {} of {} reward islands fitted. More sea makes room.'],
		['Keine geeignete Quelle für einen Fluss gefunden. Mehr Gebirge oder größere Strukturen helfen.', 'No suitable source for a river found. More mountains or larger structures help.'],
		['Ein Startplatz bietet keinen Bauplatz für das Hauptquartier. Bitte anderen Seed wählen.', 'A start position offers no site for the headquarters. Please choose another seed.'],
		['Spieler {}: Der Startplatz ist nicht bebaubar.', 'Player {}: the start position is not buildable.'],
		['Nicht alle Spieler sind über Land verbunden. Angriffe brauchen dann Schiffe.', 'Not all players are connected by land. Attacks then need ships.'],
		['Spieler 1 und Spieler {} haben keine Landverbindung und es gibt keine Häfen.', 'Player 1 and player {} have no land connection and there are no harbours.'],
		['An einem Binnenmeer fand sich kein Hafenplatz.', 'No harbour site was found on an inland sea.'],
		['Keine sinnvollen Hafenplätze gefunden, die Karte wird ohne Seefahrt gespielt.', 'No useful harbour sites found; the map will be played without seafaring.'],
		['Mindestens ein Spieler hat kaum Berge in Reichweite, Erze lassen sich nicht ausgleichen. „Garantierte Startrohstoffe“ einschalten hilft.', 'At least one player has hardly any mountains within reach, so ores cannot be balanced. Turning on “Guaranteed starting resources” helps.'],
		['Neue Karte', 'New map'],
		['S2 Kartengenerator', 'S2 map generator'],

		// Analyse
		['Bauland', 'Building land'],
		['Erze', 'Ores'],
		['Holz', 'Wood'],
		['Stein', 'Stone'],
		['Nahrung', 'Food'],
		['sehr ausgewogen', 'very balanced'],
		['ausgewogen', 'balanced'],
		['leicht unausgewogen', 'slightly unbalanced'],
		['unausgewogen', 'unbalanced'],
		['Baracke', 'Barracks'],
		['Baracken', 'Barracks'],
		['Wachstube', 'Guardhouse'],
		['Wachstuben', 'Guardhouses'],
		['Wachturm', 'Watchtower'],
		['Wachtürme', 'Watchtowers'],
		['Wachburg', 'Fortress'],
		['Wachburgen', 'Fortresses'],
		['Prüfliste', 'Checklist'],
		['Gegnerkontakt in der Spielzeit', 'Enemy contact within the game time'],
		['nicht für alle Spieler', 'not for all players'],
		['nach etwa {} von {} Minuten, teils per Schiff', 'after about {} of {} minutes, partly by ship'],
		['nach etwa {} von {} Minuten', 'after about {} of {} minutes'],
		['für {} Minuten', 'for {} minutes'],
		['nur für etwa {} Minuten', 'only for about {} minutes'],
		['Genug Steine', 'Enough stones'],
		['Genug Erz für Bergwerke', 'Enough ore for mines'],
		['Faire Startplätze', 'Fair start positions'],
		['{} Punkte Unterschied', '{} points difference'],
		['Gegner gleich weit entfernt', 'Enemies equally far away'],
		['{} Schritte', '{} steps'],
		['teils nur per Schiff', 'partly by ship only'],
		['Rohstoffe ähnlich verteilt', 'Resources similarly distributed'],
		['{} Erz in 30 Schritten', '{} ore within 30 steps'],
		['Rohstoffe ähnlich weit weg', 'Resources similarly far away'],
		['nicht für alle erreichbar', 'not reachable for everyone'],
		['höchstens {} Schritte Unterschied', 'at most {} steps difference'],
		['Platz für Bauernhöfe', 'Room for farms'],
		['{} große Plätze in 30 Schritten', '{} large sites within 30 steps'],
		['Zusammenhängender Wald', 'Connected forest'],
		['{} % der Bäume in Gruppen', '{} % of trees in groups'],
		['Bergwerke frei von Bäumen', 'Mines free of trees'],
		['{} Bäume im Weg', '{} trees in the way'],
		['keine Bäume', 'no trees'],
		['Große Landmassen', 'Large landmasses'],
		['größte hat {} % des Landes', 'largest has {} % of the land'],
		['Verzierungen', 'Decorations'],
		['Die Karte hat keine Startplätze. Die Auswertung je Spieler entfällt.', 'The map has no start positions. There is no per-player analysis.'],
		['Texturen, die RTTR nicht kennt: {}. Sie zählen hier als unpassierbar.', 'Textures RTTR does not know: {}. They count as impassable here.'],
		['Datei entspricht den Laderegeln von RTTR.', 'The file meets RTTR’s loading rules.'],
		['RTTR würde diese Karte ablehnen: {}', 'RTTR would reject this map: {}'],
		['Das Original verträgt nur Höhen bis 60 und Höhensprünge bis 5.', 'The original only supports heights up to 60 and height steps up to 5.'],
		['Im Original sind Karten mit Spielern auf verschiedenen Landmassen nur als Kampagne spielbar.', 'In the original, maps with players on different landmasses are only playable as a campaign.'],
		['Spieldauer: {} Minuten, {}', 'Game length: {} minutes, {}'],
		['Erster Gegnerkontakt in Minuten und Vorräte im Gebiet, das ein Spieler bis zum Ende erreichen kann. Bedarf: {}.', 'First enemy contact in minutes and supplies in the area a player can reach by the end. Demand: {}.'],
		['Kontakt', 'Contact'],
		['Balance: {}', 'Balance: {}'],
		['100 ist der Durchschnitt aller Spieler. Größter Unterschied in der Gesamtwertung: {} Punkte.', '100 is the average of all players. Largest difference in the overall score: {} points.'],
		['Gesamt', 'Total'],
		['Startgebiet', 'Start area'],
		['Vorkommen in höchstens 30 Feldern Fußweg.', 'Deposits within at most 30 nodes on foot.'],
		['Mine', 'Mine'],
		['Fische', 'Fish'],
		['Wild', 'Game'],
		['Häfen', 'Harbours'],
		['Geschätzter Spielverlauf', 'Estimated course of the game'],
		['Vereinfachte Simulation über {} Bauphasen. Angegeben ist die Phase, in der ein Spieler Erz im Gebiet hat oder auf Gegner trifft.', 'Simplified simulation over {} building phases. Shown is the phase in which a player has ore in their territory or meets an enemy.'],
		['Gebiet', 'Territory'],
		['Gegner', 'Enemy'],
		['Fußweg', 'On foot'],
		['Größe', 'Size'],
		['Begehbar', 'Walkable'],
		['Fischpunkte', 'Fish points'],
		['Hafenplätze', 'Harbour sites'],
		['davon groß', 'of which large'],
		['Tiere:', 'Animals:'],
		['Rohstoff', 'Resource'],
		['Punkte', 'Points'],
		['Menge', 'Amount'],
		['Steine sind die Granitblöcke auf dem Land für den Steinbruch. Granit im Berg fördern nur Granitbergwerke.', 'Stones are the granite blocks on land for the quarry. Granite in the mountain is only extracted by granite mines.'],
		['Alle Entfernungen sind Schritte über begehbares Gelände ab dem Hauptquartier, ohne Bäume, Granit und Steigungen. Bei Erzen zählt der nächste Bergwerksplatz, sonst der nächste Erzpunkt. Der beste Wert jeder Spalte ist hervorgehoben.',
			'All distances are steps over walkable terrain from the headquarters, ignoring trees, granite and slopes. For ores the nearest mine site counts, otherwise the nearest ore point. The best value in each column is highlighted.'],
		['Erreichbarkeit', 'Reachability'],
		['Position', 'Position'],
		['Nächste Gegner', 'Nearest enemies'],
		['Fischufer', 'Fishing shore'],
		['Bauplätze am Start', 'Sites at start'],
		['davon eben', 'of which flat'],
		['Bauplätze am Start: mittlere und große Plätze im Anfangsgebiet (Radius 9). Eben heißt: ohne Planierer bebaubar.', 'Sites at start: medium and large sites in the initial territory (radius 9). Flat means: buildable without a planer.'],
		['Bis {} Schritte vom Hauptquartier', 'Up to {} steps from the headquarters'],
		['Gebiet, das diesem Spieler am nächsten liegt', 'Area closest to this player'],
		['Landmassen', 'Landmasses'],
		['Zusammenhängendes begehbares Land ab 30 Punkten. Getrennte Landmassen erreicht man nur mit Schiffen.', 'Connected walkable land of 30 points or more. Separate landmasses can only be reached by ship.'],
		['Nr.', 'No.'],

		// Lua-Skript
		['Lua-Skript einstellen', 'Configure Lua script'],
		['Erzeugtes Skript', 'Generated script'],
		['Skript speichern (.lua)', 'Save script (.lua)'],
		['Noch keine Karte berechnet.', 'No map generated yet.'],
		['Lua-Skripte gibt es nur in Return to the Roots. Für das Original erzeugt der Generator stattdessen ein Missionsskript.', 'Lua scripts only exist in Return to the Roots. For the original, the generator creates a mission script instead.'],
		['Set', 'Set'],
		['Eigene Einstellungen', 'Custom settings'],
		['Angepasst. Ein Set wählen setzt alle Werte darauf zurück.', 'Customised. Choosing a set resets all values to it.'],
		['nicht festlegen (Standard: {})', 'not set (default: {})'],
		['{} ({} festgelegt)', '{} ({} set)'],
		['nicht festlegen', 'not set'],
		['ja', 'yes'],
		['nein', 'no'],
		['an', 'on'],
		['aus', 'off'],
		['Militär', 'Military'],
		['Wirtschaft', 'Economy'],
		['Spielablauf', 'Gameplay'],
		['Seeangriffe', 'Sea attacks'],
		['Feindliche Häfen blockieren nicht', 'Enemy harbours don’t block'],
		['Feindliche Häfen blockieren', 'Enemy harbours block'],
		['Keine Seeangriffe', 'No sea attacks'],
		['Truppensteuerung in Militärgebäuden', 'Troop control in military buildings'],
		['Minimal (Heimschicken)', 'Minimal (send home)'],
		['Voll (je Rang)', 'Full (per rank)'],
		['Abrissverbot für Militärgebäude', 'No demolition of military buildings'],
		['Aus', 'Off'],
		['Wenn angegriffen', 'When attacked'],
		['Nahe der Grenze', 'Near the border'],
		['Katapulte begrenzen', 'Limit catapults'],
		['Unbegrenzt', 'Unlimited'],
		['Im Verhältnis zu Militärgebäuden', 'In proportion to military buildings'],
		['Keine Katapulte', 'No catapults'],
		['Höchster Rang', 'Highest rank'],
		['General', 'General'],
		['Offizier', 'Officer'],
		['Unteroffizier', 'Sergeant'],
		['Gefreiter', 'Private first class'],
		['Soldat', 'Private'],
		['Stärke der Militärgebäude', 'Strength of military buildings'],
		['Maximal', 'Maximum'],
		['Mittel', 'Medium'],
		['Minimal', 'Minimal'],
		['Verteidiger-Einstellung', 'Defender setting'],
		['Keine Änderung', 'No change'],
		['Nicht änderbar', 'Cannot be changed'],
		['Weniger Nachbesetzung', 'Fewer reoccupying troops'],
		['Militärhilfe', 'Military aid'],
		['Nur beim Bauen', 'Construction only'],
		['Bauen und Angriff', 'Construction and attack'],
		['Beförderung im Kampf', 'Battlefield promotion'],
		['Trefferpunkte der Soldaten anzeigen', 'Show soldiers’ hitpoints'],
		['Verbündete verdrängen sich nicht', 'Allies don’t push each other'],
		['Grenzabstand prüft Erreichbarkeit', 'Frontier distance checks reachability'],
		['Soldaten zum halben Preis', 'Soldiers at half price'],
		['Münzen anfangs gesperrt', 'Coins disabled at start'],
		['Friedlicher Modus (keine Angriffe)', 'Peaceful mode (no attacks)'],
		['Baustoffe beim Abriss zurück', 'Materials back on demolition'],
		['Nichts', 'Nothing'],
		['Alles', 'Everything'],
		['Baustoffe zurück im Notprogramm', 'Materials back in emergency program'],
		['Unerschöpflich', 'Inexhaustible'],
		['Unerschöpflich und überall', 'Inexhaustible and everywhere'],
		['Erschöpflich', 'Exhaustible'],
		['Granitbergwerke', 'Granite mines'],
		['Kohlebergwerke', 'Coal mines'],
		['Eisenbergwerke', 'Iron mines'],
		['Goldbergwerke', 'Gold mines'],
		['Erschöpfung wie Siedler 4', 'Exhaustion like Settlers 4'],
		['Fördern überall', 'Work everywhere'],
		['Erschöpfte Bergwerke', 'Exhausted mines'],
		['Fördern nichts', 'Produce nothing'],
		['{} % Granit', '{} % granite'],
		['Geringeren Rohstoff', 'Lower-grade resource'],
		['Goldvorkommen', 'Gold deposits'],
		['Unverändert', 'Unchanged'],
		['Entfernen', 'Remove'],
		['In Eisenerz umwandeln', 'Convert to iron ore'],
		['In Kohle umwandeln', 'Convert to coal'],
		['In Granit umwandeln', 'Convert to granite'],
		['Unerschöpflicher Fisch', 'Inexhaustible fish'],
		['Köhler', 'Charburner'],
		['Weinwirtschaft', 'Wine economy'],
		['Lederwirtschaft', 'Leather economy'],
		['Handel zwischen Verbündeten', 'Trade between allies'],
		['Schlosserei ohne Vorgabe', 'Metalworks with no setting'],
		['Zufälliges Werkzeug', 'Random tool'],
		['Werkzeuge bestellen', 'Tool ordering'],
		['Schiffsgeschwindigkeit', 'Ship speed'],
		['Sehr langsam', 'Very slow'],
		['Langsam', 'Slow'],
		['Normal', 'Normal'],
		['Schnell', 'Fast'],
		['Sehr schnell', 'Very fast'],
		['Späher für Erkundungsexpeditionen', 'Scouts for exploration expeditions'],
		['Weniger', 'Fewer'],
		['Mehr', 'More'],
		['Tiere aus Wäldern', 'Animals from forests'],
		['Länge von Wasserstraßen', 'Length of waterways'],
		['Kurz (3)', 'Short (3)'],
		['Normal (5)', 'Normal (5)'],
		['Lang (9)', 'Long (9)'],
		['Länger (13)', 'Longer (13)'],
		['Sehr lang (21)', 'Very long (21)'],
		['Straßen von Hand ausbauen', 'Manual road enlargement'],
		['Fahnen automatisch setzen', 'Automatic flag placement'],
		['Eigene Bauabfolge', 'Custom build sequence'],
		['Gebäude ohne Rohstoffe abreißen', 'Demolish buildings without resources'],
		['Förster meiden Hafenplätze', 'Foresters avoid harbour sites'],
		['Förster meiden Felder', 'Foresters avoid fields'],
		['Reichweite Förster', 'Forester range'],
		['Reichweite Holzfäller', 'Woodcutter range'],
		['Reichweite Steinmetz', 'Stonemason range'],
		['Haltbarkeit der Geologenschilder', 'Durability of geologist signs'],
		['{}-fach', '{}×'],
		['Brenndauer', 'Burn duration'],
		['Statistik sichtbar für', 'Statistics visible to'],
		['Alle', 'Everyone'],
		['Verbündete', 'Allies'],
		['Nur mich', 'Only me'],
		['Gebäuderadius anzeigen', 'Show building radius'],
		['Katapulte je Volk', 'Nation-specific catapults'],
		['Katapult', 'Catapult'],
		['Werft', 'Shipyard'],
		['Aussichtsturm', 'Lookout tower'],
		['Goldbergwerk', 'Gold mine'],
		['Münzprägerei', 'Mint'],
		['Nur Hafenschutz für die KI', 'Harbour protection from the AI only'],
		['Wie bisher: alles im Spielmenü frei, die KI baut keine Militärgebäude auf Hafenplätzen.', 'As before: everything free in the game menu; the AI builds no military buildings on harbour sites.'],
		['Klassisch wie Siedler II', 'Classic like The Settlers II'],
		['Alle Addons auf die Werte des Originals, klassische Erkundung.', 'All addons at original values, classic exploration.'],
		['Gegen die KI', 'Against the AI'],
		['Freie Plätze mit starker KI besetzen, die KI erhält etwas Vorsprung.', 'Fill free slots with a strong AI; the AI gets a small head start.'],
		['Turnier', 'Tournament'],
		['Feste, faire Einstellungen für Wettkämpfe zwischen Menschen. Im Spielmenü lässt sich nichts mehr ändern.', 'Fixed, fair settings for competitions between humans. Nothing can be changed in the game menu.'],
		['Inselkarte mit Seeangriffen', 'Island map with sea attacks'],
		['Seeangriffe erlaubt, schnellere Schiffe, Förster lassen Hafenplätze frei.', 'Sea attacks allowed, faster ships, foresters keep harbour sites free.'],
		['Schnelle Partie', 'Quick game'],
		['Viele Startwaren, schnelles Spiel, Baustoffe kommen beim Abriss zur Hälfte zurück.', 'Many starting goods, fast game, half the materials come back on demolition.'],
		['Aufbauphase ohne Katapulte', 'Build-up phase without catapults'],
		['Katapulte erst nach 45 Minuten, Hinweis bei Ende der geplanten Spielzeit.', 'Catapults only after 45 minutes, notice at the end of the planned game time.'],
		['Friedliche Wirtschaft', 'Peaceful economy'],
		['Keine Angriffe, dafür Wein, Leder, Köhler und Handel.', 'No attacks; instead wine, leather, charburner and trade.'],
		['Spielmenü: Vorgaben', 'Game menu: presets'],
		['Diese Werte setzt das Skript, sobald der Gastgeber das Spielmenü öffnet.', 'The script sets these values as soon as the host opens the game menu.'],
		['Siegbedingung', 'Objective'],
		['3/4 des Landes erobern', 'Conquer 3/4 of the land'],
		['Alle Gegner besiegen', 'Defeat all enemies'],
		['Spielgeschwindigkeit', 'Game speed'],
		['Startwaren', 'Starting goods'],
		['Sehr wenig', 'Very few'],
		['Wenig', 'Few'],
		['Viel', 'Many'],
		['Erkundung', 'Exploration'],
		['Alles sichtbar', 'Everything visible'],
		['Klassisch', 'Classic'],
		['Nebel des Krieges', 'Fog of war'],
		['Nebel, Erkundetes bleibt', 'Fog, explored stays visible'],
		['Teams', 'Teams'],
		['Jeder gegen jeden', 'Free for all'],
		['Zwei Teams, Nachbarn zusammen', 'Two teams, neighbours together'],
		['Zwei Teams, Nachbarn gegeneinander', 'Two teams, neighbours against each other'],
		['Zweierteams aus Nachbarn', 'Teams of two neighbours'],
		['Spieler 1 gegen alle', 'Player 1 against all'],
		['Nachbarn ermittelt der Generator aus der Lage der Startplätze.', 'The generator works out neighbours from the location of the start positions.'],
		['Teams fest', 'Lock teams'],
		['Gemeinsame Sicht im Team', 'Shared team view'],
		['Startplätze zufällig', 'Random start positions'],
		['Volk für alle', 'Nation for everyone'],
		['Römer', 'Romans'],
		['Wikinger', 'Vikings'],
		['Nubier', 'Nubians'],
		['Japaner', 'Japanese'],
		['Babylonier', 'Babylonians'],
		['Freie Plätze mit KI besetzen', 'Fill free slots with AI'],
		['Leichte KI', 'Easy AI'],
		['Mittlere KI', 'Medium AI'],
		['Schwere KI', 'Hard AI'],
		['Untätige KI (Dummy)', 'Idle AI (dummy)'],
		['Spielmenü: Was sich ändern lässt', 'Game menu: what may be changed'],
		['Aus heißt: Im Spielmenü gesperrt. Das hilft gegen versehentliches Verstellen.', 'Off means: locked in the game menu. This prevents accidental changes.'],
		['Allgemeine Einstellungen', 'General settings'],
		['Addons', 'Addons'],
		['Plätze tauschen', 'Swap slots'],
		['Plätze öffnen, schließen und KI hinzufügen', 'Open and close slots, add AI'],
		['Eigenes Volk, Farbe und Team', 'Own nation, colour and team'],
		['Volk, Farbe und Team der KI', 'Nation, colour and team of the AI'],
		['Nicht festgelegte Addons bleiben, wie der Gastgeber sie eingestellt hat. Addons, die eine ältere Spielversion nicht kennt, überspringt das Skript.', 'Addons that are not set stay as the host configured them. The script skips addons that an older game version does not know.'],
		['Vorher alle Addons auf Standard setzen', 'Reset all addons to default first'],
		['Im Spiel: Gebäude', 'In game: buildings'],
		['Gesperrte Gebäude', 'Disabled buildings'],
		['Ein Klick auf „alle“ sperrt die ganze Gruppe oder gibt sie frei. Wein und Leder gibt es nur mit dem passenden Addon.', 'Clicking “all” disables or frees the whole group. Wine and leather only exist with the matching addon.'],
		['alle', 'all'],
		['Holz und Stein', 'Wood and stone'],
		['Verarbeitung', 'Processing'],
		['Transport und Seefahrt', 'Transport and seafaring'],
		['Wein und Leder', 'Wine and leather'],
		['Holzfäller', 'Woodcutter'],
		['Forsthaus', 'Forester'],
		['Sägewerk', 'Sawmill'],
		['Steinbruch', 'Quarry'],
		['Brunnen', 'Well'],
		['Fischerhütte', 'Fishery'],
		['Jagdhaus', 'Hunter'],
		['Bauernhof', 'Farm'],
		['Mühle', 'Mill'],
		['Bäckerei', 'Bakery'],
		['Schweinezucht', 'Pig farm'],
		['Fleischerei', 'Slaughterhouse'],
		['Brauerei', 'Brewery'],
		['Granitbergwerk', 'Granite mine'],
		['Kohlebergwerk', 'Coal mine'],
		['Eisenbergwerk', 'Iron mine'],
		['Köhler', 'Charburner'],
		['Eisenschmelze', 'Iron smelter'],
		['Schlosserei', 'Metalworks'],
		['Schmiede', 'Armory'],
		['Lagerhaus', 'Storehouse'],
		['Eselzüchter', 'Donkey breeder'],
		['Weingut', 'Vineyard'],
		['Kellerei', 'Winery'],
		['Tempel', 'Temple'],
		['Abdecker', 'Skinner'],
		['Gerberei', 'Tannery'],
		['Lederwerkstatt', 'Leather works'],
		['Freischalten nach Minuten', 'Enable after minutes'],
		['0 = bleiben gesperrt', '0 = stay disabled'],
		['Hauptquartier als Zelt darstellen', 'Show headquarters as a tent'],
		['KI baut keine Militärgebäude auf Hafenplätzen', 'AI builds no military buildings on harbour sites'],
		['Hält Hafenplätze für Häfen frei.', 'Keeps harbour sites free for harbours.'],
		['Sperrradius', 'Blocking radius'],
		['Mindestens 10 empfohlen', 'At least 10 recommended'],
		['Im Spiel: Zusätzliche Startausstattung', 'In game: extra starting equipment'],
		['Für', 'For'],
		['niemanden', 'nobody'],
		['alle Spieler', 'all players'],
		['nur KI', 'AI only'],
		['nur Menschen', 'humans only'],
		['bestimmte Spieler', 'specific players'],
		['jeden Spieler einzeln', 'each player individually'],
		['Ausstattung je Spieler', 'Equipment per player'],
		['Essen', 'Food'],
		['Zeile = Nummer des Platzes im Spielmenü. Essen heißt: je so viel Fisch, Fleisch und Brot. Plätze, die es auf der Karte nicht gibt, überspringt das Skript.', 'Row = number of the slot in the game menu. Food means: this many fish, meat and bread each. The script skips slots the map does not have.'],
		['Startausstattung je Platz im Spielmenü, beginnend mit 1', 'Starting equipment per slot in the game menu, starting with 1'],
		['Nummer des Platzes im Spielmenü. Plätze, die es auf der Karte nicht gibt, überspringt das Skript.', 'Number of the slot in the game menu. The script skips slots the map does not have.'],
		['Fisch, Fleisch und Brot je', 'Fish, meat and bread each'],
		['Münzen', 'Coins'],
		['Soldaten', 'Soldiers'],
		['Generäle', 'Generals'],
		['Im Spiel: Nachrichten', 'In game: messages'],
		['Begrüßung mit Karteninfo beim Start', 'Welcome with map info at start'],
		['Eigener Text', 'Own text'],
		['Hinweis vor und bei Ende der geplanten Spielzeit', 'Notice before and at the end of the planned game time'],
		['Geplante Spielzeit in Minuten', 'Planned game time in minutes'],
		['Vorbelegt mit der geplanten Spieldauer der Karte.', 'Prefilled with the map’s planned game length.'],

		// Kommentare und Nachrichten im erzeugten Lua-Skript
		['Begleitskript für Return to the Roots, erzeugt mit dem S2-Kartengenerator.', 'Companion script for Return to the Roots, created with the S2 map generator.'],
		['Die Datei muss genauso heißen wie die Karte und im selben Ordner liegen.', 'The file must have the same name as the map and be in the same folder.'],
		['Was im Spielmenü geändert werden darf', 'What may be changed in the game menu'],
		['Addons, die diese Spielversion nicht kennt, sind nil und werden übersprungen', 'Addons unknown to this game version are nil and are skipped'],
		['Spielzeit in Minuten. Die Länge eines Spieltakts hängt von der Spielgeschwindigkeit ab.', 'Game time in minutes. The length of a game frame depends on the game speed.'],
		['Was schon passiert ist, wird mit dem Spielstand gespeichert', 'What has already happened is stored in the savegame'],
		['Sperren und Aussehen werden nicht im Spielstand gespeichert und daher bei jedem Start gesetzt', 'Restrictions and looks are not stored in the savegame and are therefore set at every start'],
		['Die KI baut in diesem Umkreis keine Militärgebäude, Hafenplätze bleiben frei', 'The AI builds no military buildings within this radius, harbour sites stay free'],
		['{} - {} Spieler, {} x {} Felder.', '{} - {} players, {} x {} nodes.'],
		['Geplante Spieldauer: {} Minuten ({}).', 'Planned game length: {} minutes ({}).'],
		['{} Hafenplätze.', '{} harbour sites.'],
		['Gesperrt bis Minute {}: {}.', 'Disabled until minute {}: {}.'],
		['Gesperrt: {}.', 'Disabled: {}.'],
		['Gesperrt bis Minute {}: {} Gebäude.', 'Disabled until minute {}: {} buildings.'],
		['Gesperrt: {} Gebäude.', 'Disabled: {} buildings.'],
		['Freigeschaltet: {} Gebäude', 'Now available: {} buildings'],
		['Kurzfassung', 'Summary'],
		['Kurzfassung: keine Vorgaben, alles bleibt im Spielmenü frei.', 'Summary: nothing preset, everything stays free in the game menu.'],
		['Spielmenü', 'Game menu'],
		['Im Spielmenü gesperrt', 'Locked in the game menu'],
		['alle auf Standard', 'all reset to default'],
		['sonst alle auf Standard', 'all others reset to default'],
		['Gesperrt bis Minute {}', 'Disabled until minute {}'],
		['Startausstattung', 'Starting equipment'],
		['Spieler Nr.', 'player no.'],
		['Im Spiel', 'In game'],
		['Begrüßung mit eigenem Text', 'welcome with own text'],
		['Begrüßung beim Start', 'welcome at start'],
		['Hinweis zum geplanten Ende nach {} Minuten', 'notice of the planned end after {} minutes'],
		['Nummern der Plätze im Spielmenü, beginnend mit 1', 'Slot numbers in the game menu, starting with 1'],
		['Geplantes Ende nach {} Minuten.', 'Planned end after {} minutes.'],
		['Freigeschaltet: {}', 'Now available: {}'],
		['Noch etwa 15 Minuten bis zum geplanten Ende nach {} Minuten.', 'About 15 minutes left until the planned end after {} minutes.'],
		['Die geplante Spielzeit von {} Minuten ist erreicht.', 'The planned game time of {} minutes has been reached.'],

		// Sprache
		['Sprache', 'Language'],
		['Deutsch', 'German'],
		['Englisch', 'English'],
	]

	/* ---------- Übersetzer ---------- */
	const exact = new Map()
	const patterns = []
	const esc = (s) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&')
	for (const [de, en] of EN) {
		if (de.includes('{}')) patterns.push({ re: new RegExp('^' + de.split('{}').map(esc).join('(.+?)') + '$', 's'), en, literal: de.replace(/\{\}/g, '').length })
		else exact.set(de, en)
	}
	// Längere feste Anteile zuerst, dann passt der genaueste Satz
	patterns.sort((a, b) => b.literal - a.literal)

	const NUMERIC = /^[\d.,\s%×+−\-–:/hmins]*\d[\d.,\s%×+−\-–:/hmins]*$/
	/** Zahlen ins englische Format: 1.234 → 1,234 und 0,5 → 0.5. */
	const numbers = (s) =>
		s.replace(/\d+(?:[.,]\d+)+/g, (m) => {
			if (/^\d{1,3}(\.\d{3})+$/.test(m)) return m.replace(/\./g, ',')
			if (/^\d+,\d+$/.test(m)) return m.replace(',', '.')
			return m
		})

	const cache = new Map()
	function english(text, depth = 0) {
		if (exact.has(text)) return exact.get(text)
		if (NUMERIC.test(text)) return numbers(text)
		if (depth > 4) return text
		// Aufzählungen erst, wenn sich jedes Glied übersetzen lässt
		if (text.includes(', ')) {
			const bits = text.split(', ')
			const out = bits.map((b) => english(b, depth + 1))
			if (out.every((e, i) => e !== bits[i] || NUMERIC.test(bits[i]))) return out.join(', ')
		}
		for (const p of patterns) {
			const m = p.re.exec(text)
			// Ein Platzhalter steht nie für mehrere Sätze
			if (!m || m.slice(1).some((v) => /[.!?]\s+[A-ZÄÖÜ„(]/.test(v))) continue
			const parts = m.slice(1).map((v) => english(v, depth + 1))
			let k = 0
			return p.en.replace(/\{(\d*)\}/g, (_, n) => parts[n ? n - 1 : k++] ?? '')
		}
		// Zusammengesetzte Texte stückweise
		for (const sep of [/(\s·\s)/, /(?<=[.!?])(\s+)(?=[A-ZÄÖÜ„(])/, /(,\s)/]) {
			const bits = text.split(sep)
			if (bits.length < 2) continue
			let changed = false
			const out = bits.map((b, i) => {
				if (i % 2) return b
				const e = english(b, depth + 1)
				if (e !== b) changed = true
				return e
			})
			if (changed) return out.join('')
		}
		// Zahl mit Name dahinter, etwa „720 Steine“
		const lead = /^(\d[\d.,]*) (.+)$/.exec(text)
		if (lead) {
			const rest = english(lead[2], depth + 1)
			if (rest !== lead[2]) return numbers(lead[1]) + ' ' + rest.charAt(0).toLowerCase() + rest.slice(1)
		}
		// Name mit Zahl dahinter, etwa „Hase 19“
		const tail = /^(.+?) (\d[\d.,]*)$/.exec(text)
		if (tail) {
			const head = english(tail[1], depth + 1)
			if (head !== tail[1]) return head + ' ' + numbers(tail[2])
		}
		// Bezeichnung mit Wert, etwa „Kohle: 4.594“
		const pair = /^([^:]{1,30}): (.+)$/.exec(text)
		if (pair) {
			const head = english(pair[1], depth + 1)
			if (head !== pair[1]) return head + ': ' + english(pair[2], depth + 1)
		}
		return text
	}
	/** Übersetzt einen Text in die eingestellte Sprache. */
	S2.t = (text) => {
		if (S2.lang !== 'en' || typeof text !== 'string') return text
		const lead = text.match(/^\s*/)[0]
		const tail = text.match(/\s*$/)[0]
		const core = text.trim()
		if (!core || !/[A-Za-zÄÖÜäöüß]/.test(core) && !/\d[.,]\d/.test(core)) return text
		if (!cache.has(core)) {
			if (cache.size > 5000) cache.clear()
			cache.set(core, english(core))
		}
		return lead + cache.get(core) + tail
	}

	let lang = 'de'
	try {
		lang = localStorage.getItem(STORE) || (/^de\b/i.test(navigator.language || 'de') ? 'de' : 'en')
	} catch {}
	S2.lang = lang === 'en' ? 'en' : 'de'

	/* ---------- Seite übersetzen ---------- */
	const ATTRS = ['title', 'aria-label', 'placeholder']
	const texts = new Map() // Textknoten → { de, en }
	const attrs = new Map() // Element → { name: { de, en } }
	const skip = (node) => {
		const e = node.nodeType === 1 ? node : node.parentElement
		return !e || !!e.closest('[translate="no"], script, style, #luaCode')
	}
	function doText(node) {
		const seen = texts.get(node)
		if (seen && node.data === seen.en) return
		const en = S2.t(node.data)
		if (en === node.data) return texts.delete(node)
		texts.set(node, { de: node.data, en })
		node.data = en
	}
	function doAttrs(e) {
		for (const name of ATTRS) {
			const v = e.getAttribute(name)
			if (!v) continue
			const store = attrs.get(e) || {}
			if (store[name] && store[name].en === v) continue
			const en = S2.t(v)
			if (en === v) continue
			store[name] = { de: v, en }
			attrs.set(e, store)
			e.setAttribute(name, en)
		}
	}
	function walk(root) {
		if (skip(root)) return
		if (root.nodeType === 3) return doText(root)
		if (root.nodeType !== 1) return
		doAttrs(root)
		const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
			acceptNode: (n) => (n.nodeType === 1 && n.closest('[translate="no"], script, style, #luaCode') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
		})
		for (let n = it.nextNode(); n; n = it.nextNode()) n.nodeType === 3 ? doText(n) : doAttrs(n)
	}
	let titleDe = ''
	function setTitle() {
		titleDe ||= document.title
		document.title = S2.lang === 'en' ? S2.t(titleDe) : titleDe
	}
	const observer = new MutationObserver((list) => {
		if (S2.lang !== 'en') return
		for (const m of list) {
			if (m.type === 'characterData') doText(m.target)
			else if (m.type === 'attributes') !skip(m.target) && doAttrs(m.target)
			else for (const n of m.addedNodes) walk(n)
		}
	})
	function prune() {
		for (const n of texts.keys()) if (!n.isConnected) texts.delete(n)
		for (const e of attrs.keys()) if (!e.isConnected) attrs.delete(e)
	}

	const listeners = []
	/** Für Inhalte, die nicht nur aus Text bestehen (z. B. das Lua-Skript). */
	S2.onLanguage = (f) => listeners.push(f)

	function apply() {
		document.documentElement.lang = S2.lang
		prune()
		if (S2.lang === 'en') walk(document.body)
		else {
			for (const [n, v] of texts) if (n.data === v.en) n.data = v.de
			for (const [e, store] of attrs) for (const name in store) if (e.getAttribute(name) === store[name].en) e.setAttribute(name, store[name].de)
			texts.clear()
			attrs.clear()
		}
		setTitle()
		for (const b of document.querySelectorAll('#lang button')) b.setAttribute('aria-pressed', b.dataset.lang === S2.lang)
		for (const f of listeners) f(S2.lang)
	}
	S2.setLanguage = (l) => {
		S2.lang = l === 'en' ? 'en' : 'de'
		try {
			localStorage.setItem(STORE, S2.lang)
		} catch {}
		apply()
	}

	/* ---------- Flaggen ---------- */
	const FLAGS = {
		de: '<svg viewBox="0 0 5 3" aria-hidden="true"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#d00"/><rect y="2" width="5" height="1" fill="#ffce00"/></svg>',
		en: '<svg viewBox="0 0 60 30" aria-hidden="true"><clipPath id="uk-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath><path d="M0,0 v30 h60 v-30 z" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#uk-t)" stroke="#C8102E" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></svg>',
	}
	function flags() {
		const box = document.getElementById('lang')
		if (!box) return
		for (const [code, name, title] of [['de', 'DE', 'Deutsch'], ['en', 'EN', 'English']]) {
			const b = document.createElement('button')
			b.type = 'button'
			b.dataset.lang = code
			b.title = title
			b.setAttribute('aria-label', title)
			b.setAttribute('translate', 'no')
			b.innerHTML = FLAGS[code] + `<span>${name}</span>`
			b.onclick = () => S2.setLanguage(code)
			box.append(b)
		}
	}

	const start = () => {
		flags()
		observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS })
		apply()
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
	else start()
})()
