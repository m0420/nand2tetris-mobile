# U1 Sichtprüfung: Blatt aus einem Stück

Prüfer: Umsetzer U1. Gerät: iOS-Simulator iPhone 17 Pro Max (iOS 26.3), Debug-Build der App aus `web/ios/App`. Gesten kamen als echte Berührungen, dazu liefen Videos (60 Bilder je Sekunde), aus denen die Oberkante des Blatts Bild für Bild gemessen wurde. Bilder und Messwerte habe ich selbst angesehen.

Nicht geprüft:

- echtes iPhone, VoiceOver
- „Bewegung reduzieren“ im Simulator (nur als E2E-Test)
- Zahlenblock mit echten Berührungen (nur `touch-action` im E2E-Test)
- jeder Fall in Hell *und* Dunkel: Dunkel sind nur Testskript, Bauteil-Blatt und das Menü bei AX5 angesehen
- nach dem Umbau des Schließens auf ein Abbild wurden Nand, Bauteil-Blatt und Tastatur erneut geprüft, die übrigen Fälle der Tabelle stammen von davor

Ordner: [`u1-sicht/`](u1-sicht/)

| Bild | Zustand |
|---|---|
| `nand-offen.jpg` | Nand in Ruhelage |
| `nand-gerollt.jpg` | Die Überschrift ist mitgerollt, nur Griff und runde Oberkante stehen |
| `menue-kurz.jpg` | Ein kurzes Blatt ist so hoch wie sein Inhalt |
| `suchen-tastatur.jpg` | „Find and replace“, aus dem Menü geöffnet, steht über der Tastatur |
| `bauteil-tastatur.jpg`, `bauteil-tastatur-dunkel.jpg` | „Insert part“ aus dem Editor, Suchfeld mit Tastatur; dunkel gerollt |
| `schliessen-bildfolge.jpg` | Schneller Wischer auf der Nand-Zeichnung, 0 bis 280 ms |
| `testskript-dunkel.jpg` | Testskript dunkel |
| `menue-ax5.jpg` | Menü bei AX5, gerollt |
| `menue-quer.jpg` | Menü quer, bei offenem Blatt gedreht |
| `hack-tastatur.jpg` | Nicht-modales Blatt, die Seite darüber bleibt bedienbar |

## Gesten

| Geste | Ergebnis |
|---|---|
| Aus gerolltem Inhalt in einem Zug bis unten | schließt |
| Schwung aus dem Inhalt nach oben | endet an der Oberkante, schließt nicht |
| Kurzer Zug, halten, loslassen | gleitet zurück (199 → 59 pt über 20 Bilder) |
| Schneller Wischer, vom Text und von der Nand-Zeichnung | schließt; Übergang vom Finger ohne Ruck (272, 294, 316, 331, 343, 360 pt) |
| Tipp auf Griff, „Done“, Abdeckung | schließt |
| Zug bei offener Bildschirmtastatur | schließt Blatt und Tastatur |
| Zug auf dem quer rollenden Testskript | schließt |
| Abrutschen auf den Tasten der Hack-Tastatur | bewegt das Blatt nicht |
| Zug am Kopf der Hack-Tastatur | schließt |

## Was erst das Video zeigte

Alle Tests waren dabei grün.

- Schwung lief vier Bilder über die Oberkante und sprang zurück. JavaScript erfährt die Rollstellung zu spät, darum rastet dort jetzt WebKit selbst ein.
- Lädt die Nand-Zeichnung während des Öffnens, blitzte das Blatt am Ende kurz nach unten. Ursache war eine angehaltene Animation, deren erstes Bild WebKit noch einmal zeigte.
- Auf der Nand-Zeichnung ließ sich das Blatt nicht ziehen (`touch-action: none`), die Hack-Tastatur gar nicht (`pointer-events: none` am Roller).
