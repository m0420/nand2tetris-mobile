# N4 Sichtprüfung: Spickzettel im iOS-Simulator

Prüfer: Umsetzer N4. Gerät: iPhone 15 (iOS 27.0), Debug-Build der App aus `web/ios/App` (`npm run ios:sync -w web`, dann `xcodebuild` für den Simulator). Hell und dunkel mit `xcrun simctl ui … appearance`. Die Bilder (`simctl io … screenshot`) habe ich selbst angesehen.

Ordner: [`n4-sicht/`](n4-sicht/)

## Nand (Kapitel 1, Blatt „Nand, built in“)

| Bild | Zustand |
|---|---|
| `nand-hell-zeile-11.jpg` | Hell. Tipp auf die Zeile `a=1, b=1`: beide Taster stehen auf 1 (blau gefüllt), die Lampe `out` zeigt 0 (grau), die Zeile ist gelb markiert. |
| `nand-hell-taster-a.jpg` | Hell. Tipp auf den Taster `a`: er springt auf 0, die Zeile `a=0, b=1` ist markiert, `out` ist 1 (blauer Ring), die Leitung zur Lampe ist blau. |
| `nand-dunkel-taster-a.jpg` | Dasselbe dunkel: Karte `#262A36`, Fenster `#1A1D26`, Markierung dunkelgelb, Ziffern `ink-2` und `blue` lesbar. |

## DFF (Kapitel 3, Blatt „DFF, built in“)

Ein getakteter Chip hat keine Tabelle, dafür den Knopf „Next clock cycle“.

| Bild | Zustand |
|---|---|
| `dff-hell-takt.jpg` | Hell. `in` auf 1 gesetzt, ein Takt vorwärts: `out` zeigt 1. |
| `dff-dunkel-takt.jpg` | Dasselbe dunkel. |

Vor dem Takt zeigte `out` 0 (`in` = 1 gesetzt, kein Takt): der Ausgang folgt erst mit dem Takt.

## Nachtrag F4 (Feinschliff)

Alle Bilder oben sind nach F4 neu aufgenommen.

- Am Ausgang `out` steht genau ein Punkt. Vorher lagen zwei hintereinander: der Pin des Bausteins und der Pin des Anschlusses, den `chip_zeichnung` 16 Einheiten weiter rechts gesetzt hatte, mit einer eigenen Leitung dazwischen. Die Ursache lag in `chip_zeichnung`, nicht in `schaltbild`. Jetzt liegt der Pin des Anschlusses auf dem Pin des Bausteins (wie am Eingang), und der Stummel ist die ganze Leitung.
- Die Spalten der Wahrheitstabelle sind gleich breit (`table-layout: fixed` für die große Tabelle), die Ziffern stehen mittig unter dem Kopf `a`, `b`, `out`.

## Befund

- Das Symbol steht ganz im Fenster, keine Leitung reicht in den Block, die Taster links und die Lampe rechts sind je 44 pt.
- In beiden Helligkeiten ist die Zeilenmarkierung gut zu sehen; die Zahlen (0 grau, 1 blau) bleiben auf der Markierung lesbar.
- Hoch geprüft im Simulator. Quer und die Maße prüft die E2E-Spec `spickzettel.spec.ts` (Symbol ganz sichtbar, keine Leitung im Block).
- Der Antippen-Test im Simulator zeigte: Die Pin-Kreise des Bausteins (`DFF.in`) haben auch eine Trefferfläche von 44 pt neben dem Taster. Ein Tipp darauf macht nichts, der Taster ist der linke Kreis.
