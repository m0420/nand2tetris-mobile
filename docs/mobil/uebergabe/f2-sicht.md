# F2: Testmodus-Hänger, Sichtprüfung im iOS-Simulator

iPhone 15 (iOS 26.3), Debug-Build der App, Hell. Chip `Bit` in der Werkbank, Texteditor, Eingabe über die echte Bildschirmtastatur. Weg: ins Textfeld tippen (die Tastaturzeile erscheint über der Tastatur), dann die Taste „Tastatur schließen“ lang drücken. Sie startet den Test und schließt die Tastatur. Alle Bilder habe ich selbst angesehen. Bilder in `f2-sicht/`.

Dazu die Playwright-Läufe: `e2e/tests/mobile/testmodus.spec.ts`, `--grep "Testmodus Wege"`.

## Vorher (Build ohne die Korrektur)

| Bild | Befund |
|---|---|
| `vorher-1-lauf-reiter-weg.png` | Während des Laufs („Testing … 98 of 214“) fehlen die Reiter *Task, Test, Pins* und die Zeile *Table, Script, Compare, Output*. Im Blatt stehen nur Tabellenzeilen. Die Zeile, die gerade geschrieben wird, ist umrandet. |
| `vorher-2-nach-wischen-immer-noch-weg.png` | Nach dem Lauf („106 of 214 rows differ“) und einem Wisch nach unten im Blatt rollt nur die Tabelle zurück an ihren Anfang. Die Reiter bleiben verschwunden. Aus dem Test-Reiter führt kein Weg mehr heraus. |

## Nachher (Build mit der Korrektur)

| Bild | Befund |
|---|---|
| `nachher-1-lauf-reiter-da.png` | Derselbe Weg, derselbe Zeitpunkt des Laufs: Die Reiter und die Zeile der Testdateien stehen im Blatt. |
| `nachher-3-pins.png` | Ein Tipp auf *Pins* während des Laufs wechselt den Reiter. Der Lauf endet („106 of 214 rows differ“), der Knopf heißt wieder *Test*. |
| `nachher-2-test-wieder.png` | Ein Tipp auf *Test* bringt die Tabelle zurück. |

Dunkel habe ich nicht gesehen: Der Fehler und die Korrektur betreffen nur die Scrollposition, keine Farben.

Wie es sich anfühlt: Vorher bleibt das Blatt nach dem Test wie eingefroren, es zeigt nur Zahlen und lässt sich nicht mehr umschalten. Nachher bleibt die Reiterleiste oben stehen, und die Tabelle rollt allein darunter.

## Umkehrprobe

Mit `scrollIntoView` an Stelle von `rueckeInsBild` (alter Stand) scheitern 4 von 7 Wegen des Tests „Testmodus Wege“:

| Weg | Ergebnis ohne Korrektur |
|---|---|
| Statuszeile | scheitert: Inhalt des Blatts um 38 px gerollt |
| Taste der Tastaturzeile | scheitert: um 38 px |
| Schaltplan | scheitert: um 38 px |
| Querformat | scheitert: um 162 px |
| Taste der Tastaturzeile bei langem Test (ALU), Fokus, Neustart mit offenem Test | bestanden |

Mit der Korrektur bestehen alle 7.
