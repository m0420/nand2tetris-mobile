# Theme: Animiertes Lehrbuch

Die App sieht aus wie ein gut gesetztes Arbeitsbuch über Digitaltechnik: warmes Papier, dunkle Tinte, Schaltpläne in Blau. Anders als ein Buch bewegt sie sich, und zwar genau dort, wo Bewegung etwas erklärt: Signale laufen durch Drähte, Wahrheitstabellen schreiben sich, ein fertiger Chip wird auf die Platine gestempelt.

Maschinenlesbare Werte: [tokens.json](tokens.json). Kontrastprüfung: `node docs/design/kontrast.mjs` (Exit 0 = alle Paare erfüllen WCAG 2.2 AA).

## Charakter in drei Sätzen

1. **Ruhig wie Papier.** Flächen sind warm und matt, ohne Verläufe, Glas oder Leuchten. Tiefe entsteht durch Blätter, die über Papier liegen.
2. **Blau ist Signal.** Blau bedeutet überall dasselbe: „führt 1“, „gebaut“, „hier tippen“. Grün ist allein für bestandene Tests reserviert.
3. **Bewegung ist Unterricht.** Was sich bewegt, zeigt Ursache und Wirkung. Alles andere steht still.

## Hell und Dunkel

Die App folgt der Systemeinstellung. Hell ist „Tagesausgabe“ (Papier), dunkel ist „Nachtausgabe“ (tiefes Blaugrau mit warmer, kreideartiger Schrift). Beide sind gleichwertig gestaltet und geprüft. Gelernt wird oft abends auf dem Sofa; die Nachtausgabe darf nicht blenden, deshalb ist ihr Weiß warm (`#ECE8DE`) und nicht rein.

## Farben

| Token | Hell | Dunkel | Verwendung |
|---|---|---|---|
| `--paper` | `#F8F4EA` | `#14161C` | Grund aller Bildschirme |
| `--sheet` | `#FFFDF8` | `#1D2029` | Blätter, Bausteine, Karten |
| `--sunken` | `#EFE9DB` | `#0F1116` | Editor-Rand, Tastaturzeile, Eingabefelder |
| `--rule` | `#D9D0BC` | `#323848` | Haarlinien, Punktraster der Grafik (keine Textfarbe) |
| `--ink` | `#1C2333` | `#ECE8DE` | Text, Schlüsselwörter, Ränder der Bausteine |
| `--ink-2` | `#4B5366` | `#B5B2AA` | Nebentext |
| `--ink-3` | `#5C6373` | `#9A978F` | Zeilennummern, Kommentare, Platzhalter |
| `--blue` | `#2350C8` | `#86A8FF` | Akzent (Tint), Knöpfe, gebaute Chips, Bauteilnamen im Code |
| `--blue-wash` | `#E3EAFB` | `#1F2A48` | ausgewählter Zustand, Segment aktiv |
| `--on-blue` | `#FFFDF8` | `#0F1116` | Text auf Blau |
| `--signal-1` | = `--blue` | = `--blue` | Draht/Pin führt 1 (3 pt) |
| `--signal-0` | `#7D838F` | `#6E7483` | Draht/Pin führt 0 (1,5 pt) |
| `--green` | `#1A6F40` | `#5BCB8A` | Test bestanden, Haken |
| `--green-wash` | `#E2F2E7` | `#16301F` | Hintergrund grüner Testzeilen |
| `--coral` | `#B23F2C` | `#FF8C76` | „Korrekturstift“: Abweichung, Randnotiz, Wellenlinie |
| `--coral-wash` | `#FBE7E1` | `#3A1D18` | Hintergrund der Randnotiz und abweichender Zeilen |
| `--gold` | `#8A5A00` | `#E8B54A` | Zahlen und Bereiche im Code, Serie, Abzeichen |
| `--marker` | `#FFE27A` | `#544413` | Textmarker: laufende Testzeile, Suchtreffer |

Regeln:
- Ein Akzent: Blau. Gold und Koralle sind Bedeutungsfarben, keine zweite Markenfarbe.
- Grün nur für „Test bestanden“. Ein gebauter Chip auf der Platine ist blau (Tinte), weil „gebaut“ und „gerade grün getestet“ zweierlei sind: Wer einen grünen Chip ändert und rot testet, sieht auf der Platine den Korrekturpunkt, nicht ein umgefärbtes Gehäuse.
- Koralle statt Signalrot: Abweichungen sollen auffallen, nicht erschrecken.
- Bedeutung nie nur über Farbe: 1 ist zusätzlich dicker, Abweichungen tragen „soll“, Status trägt Haken oder Punkt.

Kontrast (alle Werte aus `kontrast.mjs`): Text mindestens 4,5:1 auf den Flächen, auf denen er vorkommt (kleinster Wert: `--coral` auf `--coral-wash` hell, 4,84:1). Grüner, korallfarbener und goldener Text steht nur auf `--paper`, `--sheet` oder seiner eigenen Wash-Fläche, nie auf `--sunken`. Drähte mindestens 3:1 auf `--paper` und `--sheet` (kleinster Wert: `--signal-0` hell auf `--paper`, 3,47:1). `--rule` trägt nie Information.

## Schrift

| Rolle | Schrift | Größe / Zeilenhöhe | Gewicht | Verwendung |
|---|---|---|---|---|
| Titel groß | New York (`ui-serif`) | 34 / 40 | 700 | Kapitel-Titel, Abschluss-Moment |
| Titel | New York | 22 / 28 | 600 | Blattüberschriften, Chip-Name im Auftrag |
| Titel klein | New York | 17 / 22 | 600 | Chip-Name in der Navigationsleiste |
| Lesetext | New York | 17 / 26 | 400 | Spezifikation im Auftrag (Lesemodus) |
| Body | SF Pro Text (`system-ui`) | 17 / 22 | 400 | Bedientext, Listen |
| Callout | SF Pro Text | 16 / 21 | 400 | Randnotizen, Hinweise |
| Fußnote | SF Pro Text | 13 / 18 | 400 | Status unter Bausteinen, Nebenzeilen |
| Gruppe | SF Pro Text | 13 / 18 | 600, Laufweite +0,06 em, Großbuchstaben | Gruppenüberschriften auf der Platine |
| Code | SF Mono (`ui-monospace`) | 16 / 24 | 400, Schlüsselwörter 600 | Editor, Signaturen, Tabellenwerte |
| Ziffern | SF Mono, Tabellenziffern | 15 / 20 | 500 | Wahrheitstabelle, Testtabelle |

- New York trägt die Stimme des Lehrbuchs (Titel, Spezifikation, Kommentare kursiv im Code). SF Pro trägt die Bedienung, SF Mono den Code. Keine weitere Schrift.
- Alle Größen außer Code folgen Dynamic Type (Body = 17 pt bei Standardgröße). Code hat eine eigene Einstellung (14 bis 22 pt, Standard 16), damit iOS bei Eingabe nicht zoomt und lange Zeilen lesbar bleiben.
- Titel mit Laufweite −0,02 em, nie enger.
- In Kommentaren und der Spezifikation: echte Anführungszeichen („…“ bzw. “…”), Gedankenstrich, Halbgeviertstrich in Bereichen („0–15“ im Fließtext; `0..15` im Code).

## Abstände und Formen

- Raster 4 pt; verwendete Schritte: 4, 8, 12, 16, 20, 24, 32, 44, 64.
- Seitenrand 16 pt (iOS-Standard), Abstand zwischen Gruppen 24 pt, zwischen Bausteinen 12 pt.
- Radien: Bedienelemente 10, Bausteine und Karten 14, Blätter oben 22, Kapseln voll rund.
- Tiefe: Blätter und schwebende Kapseln tragen einen weichen Schatten (`0 -2 24 rgba(28,35,51,.10)` hell, `0 -2 24 rgba(0,0,0,.45)` dunkel). Bausteine haben nur einen Rand (1,5 pt Tinte), keinen Schatten. Nie Rand und Schatten zugleich.
- Ziele mindestens 44 × 44 pt; die Tasten der Tastaturzeile 40 × 44 mit 4 pt Abstand.

## Symbole

SF Symbols, Gewicht „regular“, Größe passend zur Textrolle. Verwendete Symbole: `play.fill` (Testen), `chevron.left` (zurück), `ellipsis.circle` (Menü), `arrow.up.left.and.arrow.down.right` (Fokus), `plus.square` (Bauteil +), `arrow.uturn.backward` / `arrow.uturn.forward` (Rückgängig / Wiederholen), `keyboard.chevron.compact.down` (Tastatur ab), `book` (Auftrag), `checkmark` (bestanden), `flame` (Serie), `pip.enter` (Bild-in-Bild). Im HTML-Prototyp stehen gezeichnete SVG-Pfade mit gleicher Strichstärke an ihrer Stelle.

## Bewegung

Grundsatz: Bewegung zeigt Ursache und Wirkung, startet aus einem sichtbaren Zustand und lässt sich jederzeit unterbrechen. Kein Element wartet auf eine Animation, bevor man es bedienen kann.

| Token | Wert | Verwendung |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | fast alles: Einblenden, Blätter, Stempeln |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Ausbreitung von Signalen, Tinte füllt sich |
| `tap` | 120 ms | Knopfdruck (Skalierung auf 0,97) |
| `ui` | 220 ms | Segmentwechsel, Randnotiz, Menüs |
| `sheet` | 380 ms | Blattstufen (in der App: Feder, Dämpfung 1) |
| `row-write` | 60 ms je Zeile | Wahrheitstabelle schreibt sich (Maske von links nach rechts) |
| `row-stagger-few`, `row-stagger` | 120 ms je Zeile bis 8 Zeilen, darüber 30 ms; höchstens 1,5 s | Testzeilen werden nacheinander geprüft und grün |
| `signal-step` | 70 ms je Schaltplan-Stufe, höchstens 600 ms | Signal läuft durch die Drähte |
| `stamp` | 500 ms | Chip wird gestempelt (1,08 → 1,0, Tinte füllt von unten) |
| `celebrate` | 900 ms | Tintenlinien des Abschluss-Moments, Busleitung bei Kapitelende |

Die lehrenden Bewegungen, nach Wichtigkeit:
1. **Signalfluss** in der Grafik: Ein Draht wechselt seine Farbe in der Reihenfolge, in der das Signal ihn erreicht. Man sieht, warum `out` 1 wird.
2. **Testlauf**: Zeilen erscheinen nacheinander, Marker auf der laufenden Zeile, bei Abweichung zieht sich der Korrekturstift-Rahmen um die erste falsche Zeile.
3. **Wahrheitstabelle** im Auftrag schreibt sich beim ersten Öffnen eines Chips, danach steht sie.
4. **Stempeln** beim ersten Grün, und die Tinte wandert auf der Platine in den Baustein.

Bewegung reduzieren (`prefers-reduced-motion: reduce` bzw. iOS „Bewegung reduzieren“) oder Einstellung „Animationen aus“: Alle vier werden zu Überblendungen von 150 ms oder entfallen. Blätter blenden statt zu gleiten.

## Griffigkeit

Maße für Daumenbedienung, als Gruppe `touch` in [tokens.json](tokens.json). Längen in pt bei 100 % Zoom; „am Bildschirm“ heißt: unabhängig vom Zoom.

| Token | Wert | Bedeutung |
|---|---|---|
| `target-min` | 44 | kleinste Trefferfläche jedes Bedienelements, am Bildschirm |
| `pin-dot` | 10 | sichtbarer Pin |
| `pin-dot-active` | 16 | Pin gewählt oder beim Ziehen eingerastet |
| `pin-hit` | 44 | Trefferdurchmesser eines Pins, am Bildschirm |
| `pin-pitch` | 48 | Abstand der Pins einer Bausteinseite (3 Rasterpunkte) |
| `part-width` | 112 | Mindestbreite eines Bausteins |
| `part-gap` | 64 | Mindestabstand automatisch gesetzter Bausteine |
| `io-size` | 44 | Blase für Eingang und Ausgang des Rahmens |
| `io-stub` | 48 | Abstand von der Blase zu ihrem Anschlusspunkt |
| `wire-hit` | 24 | Trefferbreite eines Drahts, am Bildschirm |
| `snap-radius` | 32 | Umkreis, in dem ein Pin beim Ziehen einrastet, am Bildschirm |
| `drag-slop` | 8 | Bewegung, ab der ein Druck zum Ziehen wird |
| `loupe-size` | 96 | Durchmesser der Lupe |
| `loupe-zoom` | 1,75 | Vergrößerung der Lupe |
| `loupe-offset` | 72 | Abstand der Lupenmitte über dem Finger |
| `edge-pan` | 40 | Randzone, in der die Fläche beim Ziehen mitrollt |
| `edge-pan-speed` | 600 pt/s | höchste Rollgeschwindigkeit |
| `zoom-min` / `zoom-max` | 0,5 / 2,0 | Zoombereich |
| `zoom-edit-min` | 0,75 | darunter nehmen Pins keine Taps an; ein Tipp zoomt auf 1,0 |
| `long-press` | 500 ms | langer Druck |
| `double-tap` | 300 ms | Fenster für Doppeltippen |
| `pulse` | 600 ms | Impuls eines kurz getippten Eingangs (= `motion.signal-max`) |

## Haptik

Über `platform.haptic(kind)` (A1), zentral zugeordnet in `web/src/shell/feedback.ts` (B2). Einstellung „Haptik“ schaltet alles ab.

| Ereignis | Haptik |
|---|---|
| Taste der Tastaturzeile, Eingang feststellen oder lösen, Pin rastet beim Ziehen ein, Segment wechseln | `selection` |
| Eingänge lösen | `light` |
| Bauteil eingesetzt, Draht verbunden, Blattstufe rastet ein | `light` |
| Draht federt zurück (Breiten passen nicht) | `warning` |
| Übersetzungsfehler nach ▶ | `error` |
| erster abweichender Testlauf eines Laufs | `warning` |
| Testlauf vollständig grün | `success` |
| Stempeln im Abschluss-Moment | `medium` beim Aufsetzen |
| Schritt im Test ohne Abweichung | keine |

## Barrierefreiheit

- WCAG 2.2 AA für Kontrast (siehe oben), Zielgrößen 44 pt (strenger als AA 2.5.8).
- „Kontrast erhöhen“ (iOS): `--rule` und `--signal-0` rücken näher an `--ink` (hell `#A79C83` bzw. `#5E6470`, dunkel `#4A5163` bzw. `#8A90A0`), Ränder der Bausteine 2 pt.
- Fokusring für externe Tastaturen und Schaltersteuerung: 3 pt `--blue` mit 2 pt Abstand, Radius des Elements.
- Textauswahl und Cursor: Cursor `--blue`, Auswahl `--blue-wash`.
