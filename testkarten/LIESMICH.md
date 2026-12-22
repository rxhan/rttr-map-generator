# Testkarten für die KI

Fester Kartensatz, auf dem die Siegquote der KI aus [rxhan/s25client](https://github.com/rxhan/s25client) gemessen wird.
Acht Kartentypen für zwei Spieler, jeder in zwei Fassungen, dazu zwei Zusatzkarten für vier Spieler.
Messwerte und Beschreibung jedes Typs stehen in `KARTEN.md`, maschinenlesbar in `karten.json`.

| Datei | Inhalt |
|---|---|
| `abstimmung/`, `abstimmung.txt` | Karten zum Entwickeln und Abstimmen der KI |
| `kontrolle/`, `kontrolle.txt` | Gleiche Typen, andere Karten: nur zum Nachprüfen, ob eine Verbesserung auch auf fremden Karten hält |
| `vier-spieler.txt` | Zusatzkarten, jeder gegen jeden |
| `erzeugen.js` | erzeugt und prüft alles, braucht nur Node.js |

Die Pfade in den Listen gelten ab diesem Ordner.

```bash
node testkarten/erzeugen.js             # neu schreiben
node testkarten/erzeugen.js --pruefen   # entstehen dieselben Dateien?
node testkarten/erzeugen.js --suchen    # passende Seeds suchen
```

![Alle Zweispielerkarten, rot die Startplätze](uebersicht.jpg)

Bei der Abstimmung haben Referenz, Erzarm, Erzreich, Baustoffarm und Hügelig dieselbe Grundform, weil sie denselben Seed
nutzen. Unterschiede gehen dort eher auf die geänderte Eigenschaft zurück als auf die Landschaft. Die Startplätze liegen aber
nicht immer gleich. Außer beim Typ Engpass geht das Land über den Kartenrand weiter.

## Was „fair“ hier heißt

- Die Karten sind punktsymmetrisch (vier Spieler: gespiegelt). Höhen, Rohstoffe, Bäume, Steine und Begehbarkeit
  sind an jedem Knoten gleich. Geprüft wird die gespeicherte Datei.
- Bauplätze können sich trotzdem um einzelne Plätze unterscheiden, weil RTTR die Flagge immer unten rechts vom
  Gebäude setzt. Am Start sind höchstens 4 Plätze Unterschied erlaubt. **Deshalb jede Paarung zweimal spielen, mit
  getauschten Startplätzen.**
- Seeds werden nur nach den Grenzen in `erzeugen.js` gewählt, es gilt der erste passende. Spielergebnisse zählen nicht.

Alle Zweispielerkarten sind über Land verbunden und haben keine Hafenplätze. Startwaren stehen nicht in der Karte,
sie kommen aus den Spieleinstellungen.

Nach einer Änderung an den Karten sind alte Messwerte nicht mehr vergleichbar.
