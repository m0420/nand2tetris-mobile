# S1 Schaltplan von Grund auf neu

Stand 2026-12-21. Auftrag des Nutzers: Elemente schlecht zu sehen, Verschieben hakelig, Eingänge lassen sich nicht auf 0 stellen, der Ablauf stockt. Der Schaltplan soll vom Finger her neu gedacht sein, sicher und mit allen Möglichkeiten.

Das Konzept steht in [kapitel-1.md](../design/kapitel-1.md) 2.4 und 2.5, die Maße in [theme.md](../design/theme.md#griffigkeit).

## Ursachen

1. Eingänge waren Tasten (halten, Impuls, feststellen). 0 war nur die Abwesenheit einer Geste.
2. Ein offener Pin ist in HDL ein Syntaxfehler. Beim Bauen lief also nie eine Simulation.
3. Eine rechtwinklige Führung rechnete je Rasterzelle alle Leitungen neu und rastete Teile unter dem Finger ein.
4. Farbe hieß „kreuzt sich“ statt „führt 1“; Leitungen mit 0 waren fast unsichtbar; ein Namensblatt unterbrach jeden Draht.

## Dateien

| Datei | Aufgabe |
|---|---|
| `werkbank/schaltplan/modell.ts` | HDL lesen und ändern: verbinden, Bits, Konstanten, umbenennen, offene Pins |
| `werkbank/schaltplan/use_modell.ts` | Text → gezeichneter Stand und Sperre |
| `werkbank/schaltplan/szene.ts` | Modell und Signale → was zu zeichnen ist |
| `werkbank/schaltplan/gesten.ts` | Treffer, Sicht, Gesten als reiner Automat |
| `werkbank/schaltplan/anordnung.ts` | Schichtung und freier Platz |
| `werkbank/schaltplan/schaltplan.tsx` | Ablauf: Auswahl, Leiste, Blätter, Rückgängig |
| `ui/leitung.ts`, `ui/wege.ts`, `ui/bausteinform.ts`, `ui/schaltbild.tsx` | Maße, Leitungsführung, Umrisse und Zeichnung, auch für den Spickzettel |
| `ui/eingangs_taste.tsx`, `ui/bitwahl.tsx` | Schalter und Bitwahl |

## Nicht-Ziele

Alte Web-IDE. Vorschläge oder automatisches Verdrahten (Lernschutz). Text-Editor.

## Abnahme

1. Xor entsteht nur mit dem Finger und besteht den Test; jede Belegung ist hin und zurück einstellbar.
   Prüfung: `CI=true npm test -w e2e -- --project=iphone15 --grep "Xor nur mit dem Finger"` → exit 0.
2. Signale laufen, bevor alles verbunden ist. Prüfung: `--grep "rechnet, bevor"` → exit 0.
3. Ein Zug löst weniger als 6 Commits aus, das Teil bleibt auf 4 pt genau unter dem Finger. Prüfung: `--grep "Schaltplan flüssig|Schaltplan Finger"` → exit 0.
4. Nichts Unbeteiligtes bewegt sich; Verschieben ist rücknehmbar und übersteht einen Neustart. Prüfung: `--grep "Schaltplan stabil"` → exit 0.
5. Konstanten, Busse mit Bits, Umbenennen, Entfernen, Umordnen gehen ohne Text. Prüfung: `--grep "Schaltplan (Konstante|Busse|Leitung|Kacheln)"` → exit 0.
6. Lernschutz: `npm test -w web -- modell gesten` → exit 0 („Lernschutz“ in beiden).
7. `--grep "UI-Wächter"`, `npm run check` und `npm test` → exit 0.

## Nachtrag: Beschwerden nach dem ersten Stand

| Beschwerde | Antwort | Prüfung |
|---|---|---|
| Kamera läuft weg, wenn ein Baustein am Rand gehalten wird | kein Mitrollen, der Baustein bleibt am Rand liegen | `--grep "Schaltplan Kamera"` |
| Zoomen und Schieben von selbst ist fahrig | kein Nachschwung, kein Doppeltipp, kein Einpassen beim Bauen | `--grep "Schaltplan Sicht"` |
| Alle Bausteine sehen gleich aus | eigener Umriss je Art | `npm test -w web -- bausteinform` |
| Leitungen geschwungen und sprunghaft | rechtwinklig, mit Spuren und Stämmen; beim Ziehen bleiben fremde liegen | `npm test -w web -- wege` |
| Automatische Anordnung oft schlecht | Schichtung neu | `npm test -w web -- anordnung` |
| Anschlusspunkte verdecken beim Herauszoomen die Schrift | sie schrumpfen mit | – |
