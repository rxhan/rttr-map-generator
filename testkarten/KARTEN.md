# Messwerte der Testkarten

Von `erzeugen.js` geschrieben. Mengen gelten je Spieler für das Land, das ihm näher liegt als dem Gegner.

| Karte | Größe | Laufweg | Engste Stelle | Große Bauplätze | Bäume | Steine | Kohle | Eisen | Gold | Bauplätze am Start | Unterschied |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| abstimmung/referenz.swd | 128x128 | 68 | 60 | 2096 | 401 | 417 | 1760 | 1070 | 339 | 184 | 1 |
| kontrolle/referenz.swd | 128x128 | 68 | 60 | 2312 | 386 | 371 | 1822 | 1317 | 614 | 170 | 4 |
| abstimmung/nah.swd | 96x96 | 44 | 60 | 1342 | 384 | 226 | 1388 | 641 | 228 | 185 | 3 |
| kontrolle/nah.swd | 96x96 | 44 | 50 | 1217 | 305 | 241 | 776 | 361 | 98 | 168 | 3 |
| abstimmung/weit.swd | 192x192 | 112 | 60 | 4257 | 1472 | 802 | 3946 | 3076 | 1344 | 167 | 3 |
| kontrolle/weit.swd | 192x192 | 112 | 60 | 4664 | 1888 | 911 | 2700 | 2541 | 1024 | 152 | 2 |
| abstimmung/erzarm.swd | 128x128 | 68 | 60 | 2465 | 718 | 472 | 611 | 477 | 88 | 162 | 2 |
| kontrolle/erzarm.swd | 128x128 | 68 | 60 | 2453 | 656 | 510 | 605 | 489 | 126 | 148 | 3 |
| abstimmung/erzreich.swd | 128x128 | 68 | 60 | 1951 | 433 | 466 | 2601 | 1800 | 924 | 189 | 1 |
| kontrolle/erzreich.swd | 128x128 | 68 | 60 | 1654 | 368 | 479 | 3280 | 2481 | 1652 | 159 | 4 |
| abstimmung/baustoffarm.swd | 128x128 | 68 | 46 | 2904 | 201 | 127 | 1600 | 1186 | 489 | 182 | 1 |
| kontrolle/baustoffarm.swd | 128x128 | 68 | 46 | 2438 | 249 | 121 | 1591 | 1209 | 478 | 190 | 0 |
| abstimmung/engpass.swd | 128x128 | 68 | 21 | 1456 | 295 | 302 | 3199 | 2495 | 878 | 179 | 3 |
| kontrolle/engpass.swd | 128x128 | 68 | 11 | 1066 | 533 | 464 | 3079 | 2309 | 1003 | 120 | 1 |
| abstimmung/huegelig.swd | 128x128 | 68 | 60 | 927 | 462 | 592 | 1629 | 1108 | 209 | 189 | 1 |
| kontrolle/huegelig.swd | 128x128 | 68 | 60 | 926 | 620 | 565 | 826 | 899 | 420 | 166 | 3 |
| abstimmung/vier.swd | 192x192 | 80 | 53 | 3179 | 461 | 366 | 2127 | 1660 | 605 | 175 | 3 |
| kontrolle/vier.swd | 192x192 | 80 | 59 | 2662 | 477 | 310 | 2297 | 1656 | 569 | 154 | 3 |

## Seekarten

| Karte | Größe | Laufweg | Engste Stelle | Große Bauplätze | Bäume | Steine | Kohle | Eisen | Gold | Bauplätze am Start | Unterschied | Weg zum Hafen | Seeweg | Gold auf Inseln |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| abstimmung/kueste.swd | 160x160 | 83 | 4 | 969 | 605 | 387 | 1331 | 1157 | 470 | 155 | 4 | 15 | 20 | 0 |
| kontrolle/kueste.swd | 160x160 | 206 | 3 | 1561 | 302 | 234 | 1396 | 1105 | 298 | 182 | 2 | 13 | 40 | 0 |
| abstimmung/kolonien.swd | 160x160 | 72 | 50 | 1832 | 515 | 307 | 1060 | 841 | 94 | 133 | 4 | 21 | 122 | 176 |
| kontrolle/kolonien.swd | 160x160 | 72 | 23 | 2213 | 546 | 258 | 1474 | 711 | 85 | 174 | 4 | 17 | 166 | 170 |
| abstimmung/inseln.swd | 160x160 | 0 | 0 | 2068 | 677 | 401 | 1860 | 1788 | 729 | 162 | 4 | 22 | 54 | 0 |
| kontrolle/inseln.swd | 160x160 | 0 | 0 | 2131 | 495 | 506 | 2667 | 1826 | 678 | 155 | 4 | 26 | 116 | 0 |

- **referenz:** Mittlere Größe, mittlerer Abstand, übliche Rohstoffe. Vergleichspunkt für alle anderen.
- **nah:** Kleine Karte, Gegner nah. Früher Druck und frühe Verteidigung.
- **weit:** Große Karte, Gegner weit weg. Land nehmen und Wirtschaft aufbauen.
- **erzarm:** Wenig Kohle, Eisen und Gold. Wenige Soldaten, jeder Bergbauplatz zählt.
- **erzreich:** Viel Erz und Gold. Waffenproduktion und Beförderung lohnen sich.
- **baustoffarm:** Wenig Bäume und Steine. Förster und sparsames Bauen sind nötig.
- **engpass:** Gebirge zwischen den Spielern, nur schmale Durchgänge. Wenige Stellen sind zu halten oder zu brechen.
- **huegelig:** Unebenes Gelände mit wenigen großen Bauplätzen. Platz ist knapp, die Wahl des Bauplatzes zählt.
- **kueste:** Langer Landweg um das Meer herum, kurzer Seeweg. Schiffe sparen Zeit, die Partie bleibt aber auch an Land zu entscheiden.
- **kolonien:** Über Land verbunden, aber fast ohne Gold am Start. Gold liegt auf unbewohnten Inseln, die nur eine Expedition erreicht.
- **inseln:** Jeder Spieler hat eine eigene Insel. Angriffe gehen nur per Schiff und nur mit dem Addon für Seeangriffe.
- **vier:** Vier Spieler, jeder gegen jeden. Zusatzkarte, nicht für die Siegquote im Duell.
