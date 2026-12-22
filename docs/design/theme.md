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
| `--signal-1` | = `--blue` | = `--blue` | Draht/Pin führt 1 (im Schaltplan 4 pt) |
| `--signal-0` | `#7D838F` | `#6E7483` | Draht/Pin führt 0 (im Schaltplan 3 pt) |
| `--green` | `#1A6F40` | `#5BCB8A` | Test bestanden, Haken |
| `--green-wash` | `#E2F2E7` | `#16301F` | Hintergrund grüner Testzeilen |
| `--coral` | `#B23F2C` | `#FF8C76` | „Korrekturstift“: Abweichung, Randnotiz, Wellenlinie |
| `--coral-wash` | `#FBE7E1` | `#3A1D18` | Hintergrund der Randnotiz und abweichender Zeilen |
| `--gold` | `#8A5A00` | `#E8B54A` | Zahlen und Bereiche im Code, Serie, Abzeichen |
| `--marker` | `#FFE27A` | `#544413` | Textmarker: laufende Testzeile, Suchtreffer |
| `--scrim` | `#1C2333` | `#000000` | Abdeckung hinter Blättern und Fenstern: dunkelt ab, hellt nie auf (R2) |

Regeln:
- Ein Akzent: Blau. Gold und Koralle sind Bedeutungsfarben, keine zweite Markenfarbe.
- Grün nur für „Test bestanden“. Ein gebauter Chip auf der Platine ist blau (Tinte), weil „gebaut“ und „gerade grün getestet“ zweierlei sind: Wer einen grünen Chip ändert und rot testet, sieht auf der Platine den Korrekturpunkt, nicht ein umgefärbtes Gehäuse.
- Koralle statt Signalrot: Abweichungen sollen auffallen, nicht erschrecken.
- Bedeutung nie nur über Farbe: 1 ist zusätzlich dicker, Abweichungen tragen „soll“, Status trägt Haken oder Punkt.

Leitungen tragen nur ihren Wert als Farbe, keine Kennfarbe je Netz. An Kreuzungen trennt sie ein Hof in Papierfarbe (`stroke.wire-halo`). `kontrast.mjs` verlangt für `--signal-0` und `--signal-1` CIEDE2000 mindestens 15, auch unter Deuteranopie- und Protanopie-Simulation.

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

- Tokens in `tokens.json` unter `type`, in Tabellenreihenfolge: `title-large`, `title`, `title-small`, `reading`, `body`, `callout`, `footnote`, `group`, `code`, `digits`; dazu `code-gutter` (SF Mono 13 / 24, Zeilennummern im Editor).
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
- Striche (`stroke`): Haarlinie 0,5, Baustein-Rand 1,5 (bei erhöhtem Kontrast 2), Draht 0 = 1,5, „zuletzt geöffnet“ 2,5, Draht 1 = 3, Symbole 1,75. Im Schaltplan, der auch verkleinert lesbar sein muss: Leitung 0 = 3, Leitung 1 = 4, Bus 6, Hof 10 (`wire-*`).
- Schatten (`shadow`): `sheet` für Blätter, `sheet-scroll` für Blätter, die als Ganzes rollen (dazu 96 pt Blattfläche unter der Unterkante, damit beim Federn am Ende keine Lücke steht; ein Schatten verlängert die Rollfläche nicht), `float` (`0 8 28`, hell 16 %, dunkel 50 %) für schwebende Karten und die Fokus-Kapsel.
- Maße (`size`): Navigationsleiste 44, Tab-Leiste 49 plus 34 Home-Indikator, Tastaturzeile 48 mit „Bauteil +“ 76 breit, Werkzeugleiste 52, Segment 32, Baustein 76, Weiter-Karte 64, Nand-Zeile 56, Blatt-Stufen 96 / 46 % der Höhe / bis unter die Ansichtswahl (ohne sie bis 59 unter die Oberkante), Griff 36 × 5, Symbole 15 / 22 / 26 (Tab-Leiste).
- Deckkraft (`opacity`): die Abdeckung (`scrim`) hinter Blättern und Fenstern hat 25 %, Leisten mit Unschärfe liegen auf Papier mit 88 %. Der Abschluss-Moment ist eine Karte auf `--sheet` über der Abdeckung, kein Papierschleier.

### Kartenfamilie

Jede Karte der App kommt aus `ui/karte` (`Karte`, oder `karteAttr(art)` für Flächen, die selbst ein `<button>` oder eine Liste sind). Rundung (`--radius-card`, 14), Fläche (`--sheet`), Rand (1,5 pt, durchsichtig, wenn keiner da sein soll) und Innenabstand stehen nur in `ui/karte.module.css`. Jede Karte trägt `data-karte="<Art>"`; der Test „Einheit Karten“ misst sie.

| Art | Wofür | Rand / Schatten | Innenabstand |
|-----|-------|-----------------|--------------|
| `still` | Inhalt: Text und Bilder auf der Fläche | keiner | 16 |
| `betont` | ein Abschluss, der auffallen soll | blauer Rand | 16 |
| `hinweis` | schwebt: Begrüßung, Großansicht einer Taste | Schatten `float` | 16 |
| `aktion` | ganz antippbar: Weiter-Karte | blauer Rand, Druck | 8 oben und unten, 16 seitlich, mindestens 64 hoch |
| `zeile` | ein Eintrag in einer Folge: Schicht | durchsichtiger Rand, bei „aktuell“ blau, Druck | 8 oben und unten, 16 seitlich, mindestens 56 hoch |
| `kachel` | ein Eintrag im Raster: Abzeichen | keiner | 16 oben und unten, 12 seitlich |
| `liste` | trägt Zeilen, die bis an den Rand reichen | keiner | 0 (die Zeilen haben 8 und 16, mindestens 48) |

Bei großer Schrift wachsen die Innenabstände von `still`, `betont` und `hinweis` auf 24. Rand oder Schatten, nie beides.

**Ausnahmen von `--radius-card` und `--schatten-float` außerhalb von `ui/karte.module.css`.** Es sind Zeichnungen und Fenster, keine Karten; die Regel S18 kennt genau diese Dateien: `ui/baustein.module.css` (das Gehäuse eines Bausteins ist Zeichnung), `ui/spickzettel.module.css` (das eingelassene Fenster des Symbols; das Blatt selbst ist eine Karte `still`, siehe unten), `ui/toast.module.css` (Randnotiz, Kapsel), `ui/bildschirm_fokus.module.css` (Fokus-Kapsel) und `ebenen/ebene.module.css` (das Fenster der Ebene `modal`).

### Rhythmus

Alle Abstände sind Schritte des 4-pt-Rasters (`--abstand-N`). Vier feste Regeln, damit zwei Bildschirme nie verschieden atmen:

| Wo | Abstand | Schritt |
|----|---------|---------|
| Seitenrand und oberer Rand der Fläche | 16 | `--abstand-4` |
| Innenabstand einer Karte (`still`, `betont`, `hinweis`) | 16 | `--abstand-4` |
| Karte zu Karte in einer Folge (Schichten, Zeilen) | 8 | `--abstand-2` |
| Karte zu Karte in einem Raster (Abzeichen, Geräte) | 12 | `--abstand-3` |
| Block zu Block auf einem Bildschirm, zum Beispiel Weiter-Karte und Folge | 16 | `--abstand-4` |
| Gruppe zu Gruppe (Abschnitt zu Abschnitt) | 24 | `--abstand-6` |
| Titel und Untertitel, Zahl und Satz | 4 | `--abstand-1` |

### Knöpfe

Es gibt vier Stufen im einen `ui/knopf` (Eigenschaft `variante`):

| Stufe | `variante` | Aussehen | Wofür |
|-------|------------|----------|-------|
| primär | `primaer` | gefülltes Blau, weiße Schrift | die eine Hauptaktion einer Fläche (Testen, Fertig) |
| sekundär | `sekundaer` | Blau-Wash, blaue Schrift | jede weitere Aktion |
| randlos | `still` | ohne Fläche, blaue Schrift | Nebenaktionen in Leisten und Blättern |
| zerstörend | `zerstoerend` | Koralle-Wash, Koralle | Löschen und Zurücksetzen |

Alle sind mindestens 44 pt hoch und breit, haben 8 pt Innenabstand oben und unten, 20 pt seitlich und 8 pt zwischen Symbol und Text. Gedrückt skaliert ein Knopf auf 0,97 und dunkelt auf 85 % Deckkraft ab (120 ms, nur `transform` und `opacity`, R3); antippbare Karten (`aktion`, `zeile`) tun dasselbe. Ein gesperrter Knopf bewegt sich nicht. Rohe `<button>` stehen nur in `ui/` und `ebenen/`; ausserhalb gilt S9.

Antippbares trägt app-weit `touch-action: manipulation` (kein Doppeltipp-Zoom, keine 300 ms Wartezeit) und keinen Tipp-Schimmer; die Wurzel zieht kein Gummiband (`overscroll-behavior: none`, gerollt wird in den Bildschirmen mit `contain`). Das steht einmal in `ui/grund.css`.

### Menü und Rückfrage

Jedes Menü ist `ui/menue`: ein Blatt mit Zeilen, jede mit Symbol, bündig zur Überschrift. Löschendes und Verwerfendes steht in Koralle am Ende. Was sich nicht zurücknehmen lässt, fragt über `ui/rueckfrage`: ein Fenster mit einem Satz, dem zerstörenden Knopf und „Cancel“. Ein Listeneintrag, der sich gleich wieder anlegen lässt, hat den Papierkorb `EntfernKnopf` ohne Frage.

Karten und Listen erkennen ihren Grund selbst: Auf einem Blatt oder in einer Karte bekommen `still`, `zeile` und `kachel` einen Rand in Linienfarbe. Eine Liste auf dem Blatt hat keine Fläche und reicht bis an dessen Rand. Getrennt wird nur Lesetext (`reading`) und Text bei AX-Schrift, nie in Reitern und Knöpfen. Den Abstand zwischen Gruppen setzt allein `Stapel`. Die helle Fläche der Reiter gleitet beim Wechsel per `transform` (`--dauer-ui`).

## Symbole

SF Symbols, Gewicht „regular“, Größe passend zur Textrolle. Verwendete Symbole: `play.fill` (Testen), `chevron.left` (zurück), `ellipsis.circle` (Menü), `arrow.up.left.and.arrow.down.right` (Fokus), `plus.square` (Bauteil +), `arrow.uturn.backward` / `arrow.uturn.forward` (Rückgängig / Wiederholen), `keyboard.chevron.compact.down` (Tastatur ab), `book` (Auftrag), `checkmark` (bestanden), `flame` (Serie), `pip.enter` (Bild-in-Bild). In der App stehen an ihrer Stelle eigene SVG-Pfade mit gleicher Strichstärke (`web/src/mobil/assets/symbole/`, Raster 24).

## Bewegung

Grundsatz: Bewegung zeigt Ursache und Wirkung, startet aus einem sichtbaren Zustand und lässt sich jederzeit unterbrechen. Kein Element wartet auf eine Animation, bevor man es bedienen kann.

| Token | Wert | Verwendung |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | fast alles: Einblenden, Blätter, die aufsteigen, Stempeln |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Ausbreitung von Signalen, Tinte füllt sich, Blatt, das der Finger losgelassen hat oder das die Stufe wechselt (mit `--ease-out` spränge es im ersten Bild den halben Weg) |
| `tap` | 120 ms | Knopfdruck (Skalierung auf 0,97) |
| `ui` | 220 ms | Segmentwechsel, Randnotiz, Menüs |
| `fade` | 150 ms | Überblendung; läuft auch bei „Bewegung reduzieren“ (R6) |
| `sheet` | 350 ms | Blattstufen; Blatt, das aufsteigt, zurückfedert oder hinausgleitet |
| `row-write` | 60 ms je Zeile | Wahrheitstabelle schreibt sich (Maske von links nach rechts) |
| `row-stagger`, `row-stagger-long`, `row-stagger-threshold`, `row-stagger-max` | Hat der Test höchstens 8 Zeilen, 120 ms je Zeile; hat er mehr, 30 ms je Zeile. Der ganze Lauf dauert höchstens 1500 ms; bei mehr als 50 Zeilen schrumpft der Abstand auf 1500 ms ÷ Zeilenzahl | Testzeilen werden nacheinander geprüft und grün |
| `signal-step` | 70 ms je Schaltplan-Stufe, höchstens 600 ms | Signal läuft durch die Drähte |
| `stamp` | 500 ms | Chip wird gestempelt (1,08 → 1,0, Tinte füllt von unten) |
| `celebrate` | 900 ms | Tintenlinien des Abschluss-Moments, Busleitung bei Kapitelende |

Die lehrenden Bewegungen, nach Wichtigkeit:
1. **Signalfluss** in der Grafik: Ein Draht wechselt seine Farbe in der Reihenfolge, in der das Signal ihn erreicht. Man sieht, warum `out` 1 wird.
2. **Testlauf**: Zeilen erscheinen nacheinander, Marker auf der laufenden Zeile, bei Abweichung zieht sich der Korrekturstift-Rahmen um die erste falsche Zeile.
3. **Wahrheitstabelle** im Auftrag schreibt sich beim ersten Öffnen eines Chips, danach steht sie.
4. **Stempeln** beim ersten Grün, und die Tinte wandert auf der Platine in den Baustein.

Bewegung reduzieren (`prefers-reduced-motion: reduce` bzw. iOS „Bewegung reduzieren“) oder Einstellung „Animationen aus“: Alle vier werden zu Überblendungen von 150 ms oder entfallen. Blätter blenden statt zu gleiten. Alle `--dauer-*` werden 0, nur `tap` und `fade` bleiben.

### Ruhe: Regeln R1 bis R7

Diese Regeln gelten für jede Fläche und jeden Übergang der App. `web/src/mobil/theme/start_farben.test.ts` prüft R1, `web/src/mobil/theme/bewegung.test.ts` prüft R3, R4 und dass dieser Abschnitt steht, `e2e/tests/mobile/ruhe.spec.ts` misst R2, R4, R5 und R6 im laufenden Bild.

- **R1: Kein weißer oder fremder Grund.** Papier und `color-scheme` stehen statisch in `index.html` und `root.css`, ein Inline-Skript setzt `data-theme` vor dem Bundle. `capacitor.config.ts` trägt `backgroundColor`, der LaunchScreen hat die Papierfarbe (Asset-Farbe `Papier`, hell und dunkel), und `CapacitorView.swift` setzt sie auf die WebView. Pico färbt nie `:root`; `pico_ebene.css` setzt Papier und Tinte ungeschichtet darüber, im alten Werkzeug trägt nur `.altseite` Pico-Grund.
- **R2: Kein Blitz.** Keine Fläche über 25 % des Bildschirms ändert ihre Helligkeit um mehr als ΔL\* 20 in unter 150 ms. Abdeckungen dunkeln ab (Tinte, höchstens 40 %, derzeit 25 %), sie blenden nie mit Papier aus. Die Randnotiz (`toast`) nimmt im dunklen Thema `--sheet`, nicht Tinte.
- **R3: Nur `transform` und `opacity`.** Alles andere ändert Layout oder Farbe und ruckelt. Ausnahme ist der Signalfluss im Schaltplan (Farbe, Strichstärke, mindestens 80 ms je Stufe). Weitere Ausnahmen stehen mit Grund in der Liste in `bewegung.test.ts`; jede muss gebraucht werden.
- **R4: Kurz und selten.** Oberfläche höchstens 250 ms, Blatt höchstens 350 ms, nichts sonst über 500 ms, außer einer einmaligen Feier bis 900 ms und dem Ladezeichen. Höchstens drei Helligkeitswechsel pro Sekunde (WCAG 2.3.1). Puls und Takt halten jede Phase mindestens 333 ms. Die Feier hat acht Teilchen.
- **R5: Endzustand zuerst.** Bevor eine Animation abgebrochen wird oder endet, steht ihr Endzustand schon im DOM (`commitStyles`, Inline-Stil oder `flushSync`). Sonst springt die alte Seite für ein Bild zurück.
- **R6: Reduzierte Bewegung** heißt: alles ist eine Überblendung von höchstens 150 ms, keine Teilchen, kein Versatz je Zeile.
- **R7: Wartebild ist Papier.** Ein Suspense-Ersatz ist immer eine deckende Papierfläche (`.papierschirm`), nie `null` und nie roher Text. Werkbank und altes Werkzeug werden nach dem Start im Leerlauf vorgeladen.

Textauswahl: Die ganze App wählt keinen Text aus und zeigt kein Kontextmenü (`user-select: none`, `-webkit-touch-callout: none` in `ui/grund.css`). Ausnahmen sind Editor, Eingabefelder, Fehlermeldungen (`role="alert"`) und Elemente mit `data-auswaehlbar`.

## Spickzettel

Das Blatt des Grundsteins (Nand in Kapitel 1, DFF in Kapitel 3) ist eine Karte der Familie (`karteAttr("still")`: Rundung, Rand und Innenabstand wie jede Karte) mit eigener Palette, damit es sich von den übrigen Blättern abhebt. Karten dürfen Fläche und Randfarbe über `--karte-flaeche` und `--karte-rand` ersetzen, nie Rundung oder Abstände; der Spickzettel setzt beide. Seine Tokens: eine warme Karte statt der Blattfläche, ein eingelassenes Fenster für das Symbol, große Ziffern, hohe Zeilen. Sie stehen als Gruppe `spick` in [tokens.json](tokens.json) und heißen `--spick-<name>`. Farben gibt es in Hell und Dunkel, Maße in pt. Nur `ui/spickzettel.*` und der `gross`-Zweig von `ui/tabelle.*` benutzen sie.

| Token | Hell | Dunkel | Bedeutung |
|---|---|---|---|
| `--spick-karte` | `#FFF8E6` | `#262A36` | Fläche der ganzen Karte |
| `--spick-rand` | `#E8D9AE` | `#3A4054` | Rand der Karte, Linien zwischen den Zeilen, Raster im Symbol (trägt keine Information) |
| `--spick-grund` | `#F7EDD0` | `#1A1D26` | Fenster des Symbols; ersetzt dort `--farbe-paper` |
| `--spick-zeile` | `#FFE69B` | `#43391A` | Zeile der Tabelle, die der Belegung entspricht |

| Token | Wert | Bedeutung |
|---|---|---|
| `--spick-luecke` | 16 | Abstand zwischen Symbol, Knopf und Tabelle |
| `--spick-symbol-hoehe` | 176 | Höhe des Fensters; ein Nand zeigt sich dort bei 100 % |
| `--spick-symbol-breite` | 312 | Breite des Fensters im Querformat, wo es links neben der Tabelle steht |
| `--spick-zeile-hoehe` | 48 | Zeile der Tabelle, jede ein Druckfeld (≥ `target-min`) |
| `--schrift-spick-ziffer-*` | Mono 24/32, 600 | Ziffern der Tabelle; 0 in `--farbe-ink-2`, 1 in `--farbe-blue` |

Kontrast (`kontrast.mjs`, alle vier Varianten): `ink`, `ink-2` und `blue` stehen mit mindestens 4,5:1 auf Karte, Grund und markierter Zeile (kleinster Wert: `blue` auf `--spick-zeile` dunkel, 4,93:1; `ink-3` nur auf der Karte). `--signal-0` und `--signal-1` erreichen auf `--spick-grund` mindestens 3:1 (kleinster Wert: `--signal-0` hell, 3,26:1).

Das Symbol zeichnet `ui/schaltbild` wie der Schaltplan (`ui/chip_zeichnung.ts`): ein Baustein, Eingänge links als Schalter, Ausgänge rechts mit ihrem Wert. Die Leitung am Ausgang liegt eine Stufe hinter denen am Eingang, das Signal läuft also nach `signal-step` von links nach rechts. Ein Tipp auf einen Eingang schaltet ihn um; ein Tipp auf eine Zeile setzt alle Eingänge.

## Griffigkeit

Maße für Daumenbedienung, als Gruppe `touch` in [tokens.json](tokens.json). Längen in pt bei 100 % Zoom; „am Bildschirm“ heißt: unabhängig vom Zoom.

| Token | Wert | Bedeutung |
|---|---|---|
| `target-min` | 44 | kleinste Trefferfläche jedes Bedienelements, am Bildschirm |
| `pin-dot` | 12 | sichtbarer Pin; schrumpft beim Herauszoomen mit |
| `pin-dot-active` | 18 | Pin gewählt oder beim Ziehen eingerastet |
| `pin-hit` | 44 | Trefferdurchmesser eines Pins, am Bildschirm |
| `pin-pitch` | 36 | Abstand der Pins einer Bausteinseite |
| `part-width` | 72 | Mindestbreite eines Bausteins |
| `part-head` | 28 | Zeile über einem Baustein mit seinem Namen |
| `part-gap` | 40 | Abstand automatisch gesetzter Bausteine |
| `io-width` | 52 | Breite einer Kachel für Ein- oder Ausgang, am Bildschirm |
| `io-pitch` | 56 | Abstand der Kacheln, am Bildschirm |
| `io-edge` | 8 | Abstand der Kacheln vom Bildschirmrand |
| `wire-hit` | 28 | Trefferbreite einer Leitung, am Bildschirm |
| `snap-radius` | 36 | Umkreis, in dem ein Pin beim Ziehen einrastet, am Bildschirm |
| `drag-slop` | 8 | Bewegung, ab der ein Druck zum Ziehen wird |
| `zoom-min` / `zoom-max` | 0,4 / 2,0 | Zoombereich |
| `long-press` | 500 ms | langer Druck |
| `double-tap` | 300 ms | Fenster für Doppeltippen |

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
- „Kontrast erhöhen“ (iOS): `--rule` und `--signal-0` rücken näher an `--ink` (hell `#A79C83` bzw. `#5E6470`, dunkel `#4A5163` bzw. `#8A90A0`; Token `color-more`), Ränder der Bausteine 2 pt (`stroke.part-more`). `kontrast.mjs` prüft beide Varianten.
- Fokusring für externe Tastaturen und Schaltersteuerung: 3 pt `--blue` mit 2 pt Abstand, Radius des Elements (`size.focus-width`, `size.focus-offset`).
- Große Schrift bis AX5: siehe nächster Abschnitt.
- Textauswahl und Cursor: Cursor `--blue`, Auswahl `--blue-wash`.

## Große Schrift (Dynamic Type bis AX5)

Die App folgt der iOS-Textgröße bis AX5. Maßstab ist die Body-Größe: 17 pt bei Standard, 23 pt bei xxxL, 53 pt bei AX5 (`dynamic-type`). Ab 23 pt gilt das AX-Layout.

**Was wächst.** Alle Textrollen außer `code` und `code-gutter` wachsen im Verhältnis zu Body. Abstände, Radien und Striche bleiben; Innenabstände von Textflächen wachsen mit dem Text. Zielflächen werden nie kleiner als 44 pt.

**Leisten** (Navigationsleiste, Tab-Leiste, Segment, Tastaturzeile, Werkzeugleiste des Schaltplans) wachsen höchstens auf das 1,35-Fache (`dynamic-type.bar-max-scale`), wie bei iOS:

| Leiste | Standard | höchstens |
|---|---|---|
| Navigationsleiste | 44 | 59 |
| Tab-Leiste (ohne Home-Indikator) | 49 | 66 |
| Segment | 32 | 43 |
| Tastaturzeile, Tasten | 48, Tasten 40 × 44 | 65, Tasten 54 × 59 |
| Werkzeugleiste | 52 | 70 |

Darüber zeigt **langer Druck** (500 ms) auf ein Element einer Leiste ein großes Popup in der Bildschirmmitte: Symbol und Beschriftung in der aktuellen Body-Größe. Loslassen löst das Element aus, Wegziehen bricht ab (wie die iOS-Großansicht). Damit langer Druck in Leisten frei ist, entfallen bei AX dort die Zweitbelegungen: „Testen“ steht ohnehin als eigene Taste ▶ in der Tastaturzeile, und „Ausrücken“ bekommt eine eigene Taste ⇤ neben ⇥. „Bauteil +“ zeigt bei AX nur das Symbol; die Beschriftung steht im Popup und für VoiceOver.

**Platine** wird bei AX zur Liste: eine Zeile je Chip in voller Breite, links ein Mini-Baustein von 44 pt mit dem Zustand (gefüllt = gebaut, Korrekturpunkt = Abweichung, Punkt = zuletzt geöffnet), rechts der Name in Body und darunter der Zustand als Fußnote („gebaut“, „offen“, „weicht ab“, „als Nächstes“). Chipnamen werden nie getrennt; reicht die Breite nicht, bricht der Name als Ganzes in die nächste Zeile. Gruppenüberschriften, Nand-Zeile und Reihenfolge bleiben. Die Weiter-Karte stapelt: Text oben, Knopf in voller Breite darunter. Im Bauplan stehen Nummer und Titel einer Schicht übereinander.

**Seitentitel.** Der große Titel („Blueprint“, „Learn“, „Me“) rollt mit dem Inhalt und wächst wie eine Leiste höchstens auf das 1,35-Fache. Ist er hinaus, steht er klein und mittig in der Leiste. Eine Leiste ohne Knöpfe nimmt über ihm keinen Platz und erscheint erst dann. Auf jeder Seite steht unter der Leiste eine Haarlinie (`--rule`), solange Inhalt darunter liegt, sonst nicht; ohne sichtbare Leiste steht sie an der Oberkante der Fläche. Passt der Zurück-Text nicht ganz neben den Pfeil, steht nur der Pfeil da; der Text bleibt der Name des Knopfs.

**Werkbank-Blatt.**
- Stufe „klein“ ist so hoch wie ihr Inhalt, mindestens 96. Statuszeile und Knopf stapeln: Text oben, „▶ Testen“ in voller Breite darunter.
- Nach einem Testlauf steigt das Blatt auf „groß“ statt auf „mittel“, weil 46 % bei AX kaum eine Zeile fassen.
- Die Reiter Auftrag · Test · Pins sind ein Segment und folgen der Leisten-Regel.
- Wahrheits- und Testtabelle werden zu Zeilenkarten: oben die Eingänge („a 0 · b 0“), darunter „soll 0 · dein out 1“. Die abweichende Zeile behält den Korrekturstift-Rahmen.
- Im Reiter Pins steht der Name über der Zeile mit Taste und Wert. Eingangstasten wachsen mit, höchstens auf das 1,35-Fache (59 pt).

**Schaltplan.** Er ist eine Zeichnung, kein Text. Bausteinnamen, Pin- und Drahtnamen wachsen höchstens auf das 1,35-Fache; ein Baustein wird breiter, wenn sein Name sonst nicht passt. Pinabstand, Trefferflächen und Fangradius (`touch`) bleiben. Mehr Größe gibt der Zoom: Bei AX geht er bis 300 % (`touch.zoom-max-ax`). Zusätzlich zeigt das Menü ⋯ „Als Liste“: dieselbe Liste „Bauteile und Verbindungen“, die VoiceOver nutzt, als sichtbarer Text in voller Größe, mit „Anschluss wählen“ und „Ziel wählen“ zum Verbinden.

**Editor.** Er behält seine eigene Schriftgröße (14 bis 22 pt). Randnotizen folgen `callout` und stehen bei AX unter der Zeile in voller Breite statt daneben.
