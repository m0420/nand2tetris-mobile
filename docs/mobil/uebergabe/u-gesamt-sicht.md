# U1 bis U5 zusammen: Sichtprüfung

Gerät: iOS-Simulator iPhone 17 Pro Max (iOS 26.3), Debug-Build der App nach dem Zusammenführen aller fünf Teile, echte Berührungen. Einzelheiten zu den Blättern stehen in [u1-sicht.md](u1-sicht.md) und [u5-sicht.md](u5-sicht.md).

| Bild | Geprüft |
|---|---|
| `me-gerollt.jpg` | „Me“: großer Titel rollt hinaus, kleiner Titel und Haarlinie erscheinen, englische Abzeichen, gleiche Abstände |
| `nand.jpg` | Nand-Zeichnung mit Luft um die Schalter, ruhigen Leitungen, ohne graue Streifen; schneller Wischer auf der Zeichnung schließt |
| `werkbank-mittel.jpg`, `werkbank-gross.jpg` | „Test“ öffnet „mittel“; ein Zug auf der Tabelle öffnet „groß“ bis unter „Text / Schematic“, ein Wischer führt zurück |
| `menue.jpg`, `rueckfrage.jpg` | Menü mit Symbolen, Zerstörendes rot am Ende; Rückfrage mit „Cancel“ |
| `auftrag-dunkel.jpg` | Auftrag dunkel: Pins in Codeschrift, „No video yet“ mit Rand |
| `bauteil.jpg` | „Insert part“ mit Tastatur, Fokusring deckt nichts an |
| `zurueck-abgebrochen.jpg` | Abgebrochenes Zurück-Wischen gleitet zurück (Bildfolge) |

Dazu ohne Bild: „Learn“, „Me“ quer, Werkbank mit der größten Schrift.

Dabei gefunden und behoben: gepunkteter Rahmen von CodeMirror unter dem Umschalter, sobald der Editor den Fokus hat; Haarlinie der Leiste endete quer vor dem Rand (Letzteres prüft nur das Auge, WebKit in Playwright hat keinen Sicherheitsbereich).

Einmal gesehen, nicht nachstellbar: Nach „hell schalten, in Zeile 14 tippen, Part +, Done, größte Schrift“ stand der Cursor am Anfang von Zeile 9. Sechs Wiederholungen der Schritte, einzeln und in Folge, ließen ihn richtig stehen.

Nicht geprüft: echtes iPhone, VoiceOver, „Bewegung reduzieren“ im Simulator (nur E2E-Test).
