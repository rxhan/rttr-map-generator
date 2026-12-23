# Testkarten für die KI

Fester Kartensatz, auf dem die Siegquote der KI aus [rxhan/s25client](https://github.com/rxhan/s25client) gemessen wird.
Acht Landkartentypen und drei Seekartentypen für zwei Spieler, jeder in zwei Fassungen, dazu zwei Zusatzkarten für vier Spieler.
Messwerte und Beschreibung jedes Typs stehen in `KARTEN.md`, maschinenlesbar in `karten.json`.

| Datei | Inhalt |
|---|---|
| `abstimmung/`, `abstimmung.txt` | Karten zum Entwickeln und Abstimmen der KI |
| `kontrolle/`, `kontrolle.txt` | Gleiche Typen, andere Karten: nur zum Nachprüfen, ob eine Verbesserung auch auf fremden Karten hält |
| `see-abstimmung.txt`, `see-kontrolle.txt` | Seekarten, gleiche Aufteilung |
| `vier-spieler.txt` | Zusatzkarten, jeder gegen jeden |
| `erzeugen.js` | erzeugt und prüft die Karten, braucht nur Node.js |
| `spielprobe.js`, `spielprobe.json` | lässt gleiche KIs gegeneinander spielen und zählt, welcher Startplatz vorn liegt; braucht `ai-battle` aus s25client |

Die Pfade in den Listen gelten ab diesem Ordner.

```bash
node testkarten/erzeugen.js             # neu schreiben
node testkarten/erzeugen.js --pruefen   # entstehen dieselben Dateien?
node testkarten/erzeugen.js --suchen    # Seeds suchen, die die Grenzen einhalten
node testkarten/spielprobe.js <ai-battle> --waehlen   # Seeds suchen, die auch die Spielprobe bestehen
node testkarten/spielprobe.js <ai-battle>             # fertigen Satz mit anderen Zufallszahlen nachprüfen
```

![Landkarten, rot die Startplätze](uebersicht.jpg)

![Seekarten, rot die Startplätze](uebersicht-see.jpg)

Außer beim Typ Engpass geht das Land über den Kartenrand weiter.

## Was „fair“ hier heißt

- Die Karten sind punktsymmetrisch (vier Spieler: gespiegelt). Höhen, Rohstoffe, Bäume, Steine und Begehbarkeit
  sind an jedem Knoten gleich. Geprüft wird die gespeicherte Datei.
- Bauplätze können sich trotzdem um einzelne Plätze unterscheiden, weil RTTR die Flagge immer unten rechts vom
  Gebäude setzt. Am Start sind höchstens 4 Plätze Unterschied erlaubt. **Deshalb jede Paarung zweimal spielen, mit
  getauschten Startplätzen.**
- Gleiches Gelände reicht nicht: In der Probe JH gegen JH lag auf manchen symmetrischen Karten fast immer derselbe
  Startplatz vorn, vermutlich weil die KI Bauplätze in fester Richtung sucht. Solche Karten sind aussortiert. In 24 Partien
  über 120.000 Spielschritte muss jeder Platz mindestens 7-mal mehr Land haben.
- Genommen werden je Typ die ersten Seeds, die die Grenzen in `erzeugen.js` und diese Probe bestehen. Ergebnisse der
  AdvancedAI spielen für die Auswahl keine Rolle.
- Ganz ausgeglichen ist der Satz nicht. In der Nachprüfung der 16 Landkarten mit anderen Zufallszahlen lag Startplatz 1 in 221 von 384
  Partien vorn (58 %). `kontrolle/erzreich` verfehlt die Grenze dabei knapp mit 18 von 24, sein Landanteil ist 55 %.
  Der Seitentausch gleicht das aus.
- Die Probe gilt für JH. Eine andere KI kann auf derselben Karte trotzdem einen Platz bevorzugen.

Die Landkarten sind über Land verbunden und haben keine Hafenplätze. Startwaren stehen nicht in der Karte,
sie kommen aus den Spieleinstellungen.

## Seekarten

- `kueste` und `kolonien` sind über Land verbunden, die Partie kann also auch ohne Schiffe entschieden werden.
- Auf `inseln` geht jeder Angriff per Schiff. RTTR erlaubt das nur, wenn das Addon „Seeangriffe“ eingeschaltet ist, und es ist
  von Haus aus aus. Ohne das Addon endet dort keine Partie mit einem Sieger.
- In der Nachprüfung lag Startplatz 1 in 99 von 144 Partien vorn (69 %), der Vorsprung beim Land ist auf fünf der sechs
  Karten aber klein (51 bis 54 %, `kontrolle/kolonien` 61 %). `kontrolle/kueste` (18 von 24) und `kontrolle/inseln` (19 von 24)
  verfehlen die Grenze knapp. Die Probe lief ohne Seeangriffe.
- JH baut auf allen drei Typen Häfen und Schiffe und gründet Kolonien. Die AdvancedAI (Stand 497b842) kam in sechs
  Probepartien auf Karten dieser Typen nie über einen Hafen hinaus und hat noch keine Seeangriffe.
- Alle Seekarten sind 160 × 160 groß. Jeder Spieler hat einen Hafenplatz höchstens 26 Schritte vom Hauptquartier entfernt.

Nach einer Änderung an den Karten sind alte Messwerte nicht mehr vergleichbar.
