# Kartengenerator für Siedler II und Return to the Roots

`index.html` im Browser öffnen, es ist keine Installation nötig. Die Flaggen oben rechts schalten
zwischen Deutsch und Englisch um (englische Anleitung: `README.md`).

![Inselkarte mit Häfen, links die Einstellungen, rechts die Prüfliste](docs/map.jpg)

1. Vorlage oder Einstellungen wählen und eine Karte würfeln.
2. Karte speichern, bei Bedarf auch das Begleitskript (.lua).
3. Beide Dateien in den Kartenordner von RTTR legen (Benutzerordner,
   `Return To The Roots\MAPS`). Karte und Skript müssen gleich heißen.

**Vorhandene Karte ansehen:** „Karte öffnen …“ oder eine `.swd`/`.wld` ins Fenster ziehen.

**Geplante Spieldauer:** Unter „Spieler und Fairness“ Dauer und Spielstärke wählen. Der Generator
passt Kartengröße, Gegnerabstand, Steine und Erze so an, dass jeder bis zum Ende mindestens einen
Gegner trifft und die Vorräte reichen. Die Profi-Werte stammen aus einer
[Replay-Analyse](https://s25.y1r.nl/j/X6_AG0kIB5nf-wGMjJguzg/report/0) und stehen am Anfang von
`js/plan.js`. Fortgeschrittene und Anfänger rechnen mit 70 % und 45 % dieses Tempos (geschätzt).

Auf Inselkarten zählt der Kontakt per Schiff. Er ist bei Profis frühestens nach gut einer Stunde
möglich; bei kürzerer Dauer verbindet der Generator die Spieler über Land.

**Bedarf an Militärgebäuden:** Die Ansicht „Ausbreitung“ zeigt für Baracke, Wachstube, Wachturm,
Wachburg oder gemischt, wie viele Gebäude, Baustoffe und Soldaten das Land braucht. Die Tabelle
steht in der rechten Spalte.

**Karte verschieben:** Nach dem Vergrößern mit gedrückter Maustaste ziehen.

**Lua-Skript:** Der Bereich „Lua-Skript“ stellt das Begleitskript für RTTR zusammen: fertige Sets
(Hafenschutz für die KI, Klassisch, Gegen die KI, Turnier, Inselkarte, Schnelle Partie, Aufbauphase,
Friedliche Wirtschaft) und einzelne Schalter für Vorgaben und Sperren im Spielmenü, Teams, KI-Plätze,
Addons, gesperrte Gebäude (alle außer dem Hauptquartier) mit späterer Freigabe, Startbonus für alle,
KI, Menschen, bestimmte Spieler oder je Spieler verschieden und Nachrichten. Eine Kurzfassung der Einstellungen steht als
Kommentar am Anfang des Skripts. Die Einstellungen
bleiben im Browser gespeichert und gelten für jede Karte. Addons, die eine ältere RTTR-Version
nicht kennt, überspringt das Skript. Auf Englisch sind auch Kommentare und Spielnachrichten im
Skript englisch. „Skript laden …“ öffnet ein gespeichertes Skript wieder zum Bearbeiten, auch wenn
Werte darin von Hand geändert wurden. Eigene Zeilen, die der Generator nicht kennt, zeigt er an, sie
gehen beim neuen Speichern sonst verloren.

**Karte nach einem Bild:** Unter „Bild als Vorlage“ ein Bild wählen oder ins Fenster ziehen.
„Umriss“ macht das Motiv zum Land, „Farben“ liest es wie eine Landkarte, „Helligkeit“ passt
für andere Fotos. Der Kartencode enthält das Bild nicht, zum Weitergeben die `.swd` speichern.

**Karte weitergeben:** Der kurze Kartencode enthält Seed und alle Einstellungen. Zum Laden
den Code in dasselbe Feld einfügen. Ältere Codes ohne Punkt am Anfang ergeben weiterhin dieselbe Karte.

`test.html` prüft 60 zufällige Einstellungen, `test.html#200` entsprechend 200.

**Einzeldatei:** `kartengenerator.html` enthält alles und läuft allein, zum Beispiel zum
Verschicken. `kartengenerator.min.html` ist dieselbe Datei verkleinert (ohne Kommentare und
Leerzeichen, mit kurzen Variablennamen; Regeln in `verkleinern.py`). Nach Änderungen am Code erzeugt `python einzeldatei.py` beide neu.

**Online:** https://s25.y1r.nl/kartengenerator

**Lizenz:** GPL-2.0-or-later, siehe `LICENSE` und `LIZENZEN.md`.
