# U5 Sichtprüfung: Werkbank-Blatt

Prüfer: Umsetzer U5. Gerät: iOS-Simulator iPhone 17 Pro Max (iOS 26.3), Debug-Build der App aus `web/ios/App`. Gesten kamen als echte Berührungen, dazu liefen Videos (60 Bilder je Sekunde), aus denen die Oberkante des Blatts Bild für Bild gemessen wurde. Lagen in pt von oben: „klein“ 826, „mittel“ 516, „groß“ 158.

Nicht geprüft:

- echtes iPhone, VoiceOver
- „Bewegung reduzieren“ im Simulator (nur als E2E-Test)
- Speicherliste im Reiter „Devices“ mit echten Berührungen
- ein Finger, der beim Drehen des Geräts aufliegt
- jeder Fall in Hell *und* Dunkel: Dunkel ist nur „groß“ angesehen, AX5 quer nur im E2E-Test
- ob WebKit auch bei einem echten, zitternden Finger nach einer Pause in Zugrichtung weiterginge; gesehen wurde es mit einem künstlichen, der völlig stillstand
- auf dem Endstand liefen Testlauf, Wischer auf der Tabelle, gehaltene Züge und Drehen erneut, die übrigen Zeilen stammen von kurz davor

Ordner: [`u5-sicht/`](u5-sicht/)

| Bild | Zustand |
|---|---|
| `test-mittel.jpg` | Xor nach dem Tipp auf „Test“ in „klein“ |
| `test-gross.jpg`, `gross-dunkel.jpg` | „Groß“ endet unter „Text / Schematic“ (B14) |
| `klein-ax5.jpg`, `gross-ax5.jpg` | AX5: Kopf gestapelt, „groß“ endet unter der Ansichtswahl |
| `lauf-mittel.jpg` | Eingebaute ALU nach 36 Zeilen, während des Laufs am Blatt gezogen |
| `gross-quer-gedreht.jpg` | In „groß“ gedreht |

## Gemessen

| Geste | Lage je Bild | Größter Schritt |
|---|---|---|
| Griff, „mittel“ → „groß“ | 516 … 426 388 339 294 254 … 158 | 49 von 358 (14 %) |
| Griff, „groß“ → „klein“ | 158 … 298 355 438 528 613 … 826 | 90 von 668 (13 %) |
| „Test“ in „klein“ | 826 … 712 671 630 597 … 516 | 41 von 310 (13 %) |
| Ziehen, zitternd halten bei 249, loslassen | 249 248 247 245 … 221 209 197 … 158 | 12 von 91 (13 %) |
| Ziehen, zitternd halten bei 359, loslassen | 359 361 363 366 … 413 433 456 472 … 516 | 23 von 157 (15 %) |
| Wischer am Kopf, „groß“ → „mittel“ | 159 290 353 378 399 … 516 | nach dem ersten Bild 63 |
| Wischer am Kopf, „mittel“ → „klein“ | 516 552 589 625 656 … 826 | 37 von 310 (12 %) |
| Wischer am Kopf, „klein“ → „mittel“ | 826 778 738 704 675 … 516 | 48 von 310 (15 %) |
| Wischer auf der Tabelle, „mittel“ → „groß“ | 516 425 378 344 314 … 158 | nach dem ersten Bild 47 |
| Testlauf der ALU, zugleich ziehen, halten, zurück | 516 491 … 406 … 497 … 516 | 41 |

Bei sehr schnellen Wischern holt das Blatt im ersten Bild den Finger ein (91 und 131 pt): WebKit wartet mit dem Rollen, bis der `touchstart` verarbeitet ist. Hebt der künstliche Finger nach einer Pause ohne jedes Zittern ab, rollt WebKit ein Bild lang 8 bis 14 pt weiter; mit Zittern kommt das nicht vor.

Ohne Messung angesehen: Tastatur auf und zu und Fokus-Modus (Blatt fort und in derselben Stufe wieder da), AX5 in allen drei Stufen, zweimal Drehen in „groß“.

## Was erst der Simulator zeigte

Alle Tests waren dabei grün.

- „Test“ und der Griff taten in „klein“ nichts. Beim Berühren wurde der Inhalt sichtbar, und iOS schickte keinen Klick.
- Losgelassen bei 422, also 94 von 358 pt über „mittel“, ging das Blatt nach „groß“. Nach einer Pause rastet darum die App ein.
- In „groß“ gedreht stand das Blatt hinter seinem Ende, ohne Griff und unten abgeschnitten. Der Drehtest prüfte nur „mittel“.
- Ein Wischer von 70 ms sprang von 443 auf 556, solange der `touchstart` passiv war.

## Bekannt

- Die letzten zwei bis drei Zeilen einer langen Tabelle liegen in „mittel“ unter dem Rand. Dort zieht man das Blatt auf „groß“; vorher ließ sich die Tabelle auch in „mittel“ rollen.
- Quer zeigt „mittel“ nach dem Test nur die Reiter, nicht die Tabelle.
- Einer von sieben schnellen Wischern rastete vor dem letzten Umbau nicht nativ ein, sondern rollte aus und glitt nach etwa 2 s in die Stufe. In den vier letzten Wischern kam das nicht vor.
