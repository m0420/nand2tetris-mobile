# Umsetzung des Designs für Kapitel 1

Aufgaben, mit denen aus [prinzipien.md](prinzipien.md), [informationsarchitektur.md](informationsarchitektur.md), [kapitel-1.md](kapitel-1.md), [theme.md](theme.md) und [tastenkuerzel.md](tastenkuerzel.md) die App wird. Das Vorbild für Verhalten und Wirkung ist der Prototyp [prototyp/index.html](prototyp/index.html). Er ist eine Skizze mit eigenem Mini-Auswerter; sein Code wird nicht übernommen.

Jede Aufgabe folgt dem Ablauf aus [../aufgaben/00-ueberblick.md](../aufgaben/00-ueberblick.md): Umsetzer in eigener Session und eigenem Zweig `mobile/<kurzname>`, die Kriterien bleiben unverändert, Prüfer `evaluator` erst nach grünen Tests. Es gilt „Nur Mobil“: geprüft wird mit `npm run check`, `npm test` und `--project=iphone15`.

## Was bleibt, was neu ist

| Bleibt (Kern) | Neu |
|---|---|
| `simulator/` (HDL-Parser, Chip-Bau, Testlauf) | Oberfläche unter `web/src/mobil/` |
| `projects/` (Vorlagen, `.tst`, `.cmp`, `CHIP_PROJECTS`, `BUILTIN_CHIP_PROJECTS`) | Design-Token als CSS-Variablen |
| Stores in `components/src/stores`, besonders `chip.store.ts`, `progress.store.ts`, `progress.badges.ts` | Werkbank mit Text- und Schaltplan-Editor |
| Spiegel in die Dateien-App (A4), `web/src/platform.ts` (A1) | Platine, Bauplan, Tab „Ich“ |
| CodeMirror 6 mit `StreamLanguage` (A3), `allowedParts` und `partSignature` aus `web/src/shell/part_picker.tsx` | Tastaturzeile, Bauteil-Blatt, Zeilenmenü |
| `web/src/shell/feedback.ts` (B2, Zuordnung Ereignis → Haptik) | Abschluss-Moment mit Stempel |

Texte: Lingui-Quelle bleibt Englisch (siehe `DEVELOPMENT.md`). Die deutschen Texte aus den Design-Dokumenten sind die deutsche Übersetzung und kommen über D1 in den Katalog. Umsetzer schreiben die englische Quelle sinngemäß und nennen die deutschen Wortlaute im Bericht.

## Reihenfolge

| Welle | Aufgaben | Hängt ab von |
|---|---|---|
| 1 | K0 Token und Theme · K2 Text-Editor und Tastaturzeile · K7 Übrige Tastenkürzel | – |
| 2 | K1 App-Gerüst und Navigation | K0 |
| 3 | K3 Werkbank, Blatt und Testlauf · K5 Platine, Bauplan und Ich | K1 (K3 auch K2) |
| 4 | K4 Schaltplan-Editor · K6 Rückmeldung und Abschluss-Moment | K3 (K6 auch K5) |

K2 und K7 berühren getrennte Dateien. K3 und K5 teilen nur `web/src/mobil/nav/`; dort ändert K3 nichts.

## Was dieses Design überflüssig macht

| Aufgabe | Stand | Folge |
|---|---|---|
| **B1-O** Projekte-Seite, Ringe, Weiter-Karte, Bauplan, Wochenkarte | nicht begonnen | **Nicht mehr starten.** K5 übernimmt Ziel und Kriterien 4 und 5 in neuer Form (Platine statt Projektliste mit Ringen). Der Kern B1-K bleibt unverändert die Datenquelle. |
| **B2** Rückmeldung | gemergt | `feedback.ts`, die Haptik-Zuordnung und die zwei Schalter bleiben. K6 ersetzt die Partikel durch Tintenlinien und Stempel, ändert die Staffelung (120 ms je Zeile bis 8 Zeilen) und **ändert den Text der Abschluss-Karte**. Das widerspricht **B2-Kriterium 5** („nennt mindestens einen späteren Chip, der `Not` als Bauteil nutzt“): Ein solcher Satz verrät, welche Bauteile in einem noch offenen Chip stecken, und bricht den Lernschutz. K6 nennt nur das Kapitel („Xor kommt in Kapitel 2 wieder vor“). `CHIP_USES` in `web/src/shell/celebration.tsx:16` entfällt. Punkt 1 der B2-Übergabe (Sprung unsichtbar außerhalb des Segments „Test“) erledigt sich in der Werkbank, weil das Blatt nach jedem Lauf auf „mittel / Test“ steigt. |
| **A2** Handy-Layout | gemergt | Tab-Leiste `Projekte | Werkstatt | Lernen | Mehr` wird zu `Bauen | Lernen | Ich` (K1). `web/src/pages/projects.tsx` und `more.tsx` entfallen; Werkzeuge stehen im Werkzeugkasten des Bauplans, Einstellungen unter „Ich“. Für Hardware-Dateien ersetzt die Werkbank (K3) den Panel-Umschalter `HDL | Pins | Test`, das Wischen zwischen Panels und die Laufleiste. CPU, Assembler, VM, Compiler und Bitmap behalten das A2-Layout, bis ihre Kapitel gestaltet sind. |
| **A3** Mobil-Editor | gemergt | CodeMirror, Syntaxfarben, `allowedParts` und `partSignature` bleiben. Für HDL ersetzt die Tastaturzeile (K2) die Symbolleiste aus `web/src/shell/symbolbar.tsx` und das Bauteil-Blatt den Dialog aus `part_picker.tsx`. Die Symbolleisten für TST, ASM, VM und Jack bleiben. Monaco entfällt ganz (K2); das ändert die A3-Entscheidung „Monaco bleibt auf dem Desktop“, die mit „Nur Mobil“ ohnehin keine Rolle mehr spielt. |
| B3 Lernen | offen | Bleibt. Ort ist der Tab „Lernen“ (K1) und die Videokarte im Auftrag (K3). Weiter blockiert durch die Videoliste. |
| D1 Sprache | offen | Bleibt; bekommt die deutschen Texte dieser Aufgaben. |
| C1 Zugänglichkeit | offen | Bleibt; prüft danach die neue Oberfläche. Die Kontrastprüfung `docs/design/kontrast.mjs` ist schon da. |

---

## K0 Token und Theme

**Ziel.** Die Farben, Schriften (Typo-Skala `type`), Abstände, Radien, Striche, Schatten, Maße, Deckkraft und Bewegungen aus [tokens.json](tokens.json), dazu die Farben für „Kontrast erhöhen“ (`color-more`), stehen als CSS-Variablen bereit, in Hell und Dunkel, und folgen der Einstellung „Darstellung: Auto | Hell | Dunkel“. Die neue Oberfläche nutzt nur diese Variablen. Die Gruppe `touch` (Griffigkeit, [theme.md](theme.md) Abschnitt „Griffigkeit“) braucht der Code auch als Zahlen, für Trefferflächen, Fangradius und Zoomgrenzen im Schaltplan.

**Dateien.** neu `web/src/mobil/theme/tokens.scss`, neu `web/src/mobil/theme/theme.ts` (liest die Einstellung, setzt `data-theme` am Wurzelelement), neu `web/src/mobil/theme/touch.ts` (die Gruppe `touch` als Konstanten in pt), neu `web/src/mobil/theme/tokens.test.ts`.

**Nicht-Ziele.** Keine Änderung an Pico-CSS oder den alten Seiten. Keine Webfonts: Schriften über `ui-serif` (New York), `system-ui` (SF Pro), `ui-monospace` (SF Mono).

**Abnahmekriterien.** Alle Befehle aus `web-ide/`.

1. Jede Farbe aus `tokens.json` steht in beiden Modi in `tokens.scss`, mit gleichem Wert.
   Prüfung: `npm test -w web -- tokens > "$TMPDIR/k0.log" 2>&1; echo $?` → `0`.
2. Alle Text- und Grafikpaare erfüllen WCAG AA.
   Prüfung: `node docs/design/kontrast.mjs; echo $?` → `0`.
3. „Bewegung reduzieren“ des Systems setzt alle Dauern aus `motion` außer `tap` auf 0.
   Prüfung: im selben Unit-Test, Testname beginnt mit `reduziert`; `grep -c "reduziert" "$TMPDIR/k0.log"` → mindestens `1`.
4. Jeder Schlüssel der Gruppe `touch` aus `tokens.json` steht mit gleichem Wert in `touch.ts`; `pin-hit` und `target-min` sind mindestens 44.
   Prüfung: im selben Unit-Test, Testname beginnt mit `touch`; `grep -c "touch" "$TMPDIR/k0.log"` → mindestens `1`.
5. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Haiku.

## K1 App-Gerüst und Navigation

**Ziel.** Die App startet in der neuen Oberfläche: Tabs `Bauen | Lernen | Ich`, im Tab „Bauen“ der Stapel Bauplan › Platine › Werkbank mit iOS-Übergängen und Zurück per Wischen vom linken Rand. Innerhalb von 30 Minuten nach dem letzten Verlassen öffnet die App genau dort, wo man war; sonst auf der Platine des aktuellen Kapitels mit der Weiter-Karte ([informationsarchitektur.md](informationsarchitektur.md)).

**Dateien.** neu `web/src/mobil/nav/` (Tabs, Stapel, Rückkehr), `web/src/App.tsx` (Einstieg), `web/src/shell/tabbar.tsx` (entfällt), `web/src/pages/projects.tsx` und `more.tsx` (entfallen), `components/src/stores/progress.store.ts` (neue Methode `opened(project, file)`, speichert Datei und Zeitpunkt in `/progress.json`), neu `e2e/tests/mobile/navigation.spec.ts`.

**Nicht-Ziele.** Inhalte von Platine, Werkbank und „Ich“ (K3, K5). Keine Sperren.

**Abnahmekriterien.**

1. Am iPhone 15 zeigt der Start drei Tabs mit den Beschriftungen aus dem Design; Bauen › Kapitel 1 › Xor öffnet die Werkbank, Zurück-Wischen führt zur Platine.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Navigation Kapitel 1" > "$TMPDIR/k1.log" 2>&1; echo $?` → `0`.
2. Rückkehr: Unit-Test mit festen Zeiten; 29 Minuten nach dem Verlassen der Werkbank führt der Start in die Werkbank, 31 Minuten auf die Platine.
   Prüfung: `npm test -w web -- rueckkehr > "$TMPDIR/k1u.log" 2>&1; echo $?` → `0`.
3. `opened` ist unit-getestet und ändert keinen Status und keine Serie.
   Prüfung: `npm test -w components -- progress > "$TMPDIR/k1p.log" 2>&1; echo $?` → `0`.
4. Die Tab-Leiste aus A2 ist weg. Prüfung: `test ! -e web/src/shell/tabbar.tsx; echo $?` → `0`.
5. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## K2 Text-Editor und Tastaturzeile

**Ziel.** Der HDL-Editor der Werkbank wie in [kapitel-1.md](kapitel-1.md) Abschnitt 2: SF Mono 16, Zeilennummern ab der echten Dateizeile, Kopfkommentar eingeklappt, Randnotiz für Fehler, Zeilenmenü über die Zeilennummer, Tastaturzeile über der iOS-Tastatur, Bauteil-Blatt. Der Editor kennt keine Tastenkürzel außer Enter und Backspace ([tastenkuerzel.md](tastenkuerzel.md)). Bei AX-Schrift wächst die Tastaturzeile höchstens 1,35-fach, langer Druck zeigt die Großansicht, und „Ausrücken“ bekommt die eigene Taste ⇤ ([theme.md, Große Schrift](theme.md#große-schrift-dynamic-type-bis-ax5)).

**Dateien.** `web/src/shell/CodeMirror.tsx` (Keymap auf `insertNewlineAndIndent` und `deleteCharBackward` reduzieren, Faltung, Randnotiz, Zeilenmenü), neu `web/src/mobil/werkbank/tastaturzeile.tsx` und `.test.ts`, neu `web/src/mobil/werkbank/bauteil_blatt.tsx` (nutzt `allowedParts`, `partSignature`), `web/src/shell/editor.tsx` (Monaco entfernen), `web/src/shell/Monaco.tsx`, `monacoSetup.ts` und `monacoReset.scss` (entfallen), `web/package.json` (Monaco-Abhängigkeiten entfernen), neu `e2e/tests/mobile/tastaturzeile.spec.ts`.

**Nicht-Ziele.** Symbolleisten für TST, ASM, VM, Jack (bleiben wie in A3). Keine Vorschläge irgendeiner Art.

**Abnahmekriterien.**

1. Lernschutz Namensliste: Die Namen der Tastaturzeile sind eigene `IN`/`OUT`-Pins in Dateireihenfolge, dann eigene Drahtnamen in Reihenfolge des ersten Auftretens, dann `true`, `false`. Ein Unit-Test setzt den Cursor an drei Stellen und bekommt dreimal dieselbe Liste.
   Prüfung: `npm test -w web -- tastaturzeile > "$TMPDIR/k2.log" 2>&1; echo $?` → `0`.
2. Lernschutz Einfügen: „Bauteil +“ mit `Nand` ersetzt in der unveränderten Xor-Vorlage genau die Zeile `//// Replace this comment with your code.` durch `    Nand(a= , b= , out= );`; ein zweites Bauteil landet unter der Cursorzeile; rechts von jedem `=` steht danach nichts außer Leerzeichen.
   Prüfung: im selben Test, Testnamen beginnen mit `Bauteil`; `grep -c "Bauteil" "$TMPDIR/k2.log"` → mindestens `2`.
3. Keine Tastenkürzel im Mobil-Code außer den zwei erlaubten.
   Prüfung: `grep -rnE "defaultKeymap|historyKeymap|indentWithTab|quickSuggestions|monaco-editor" web/src --include=*.ts --include=*.tsx | grep -v "\.test\." | wc -l` → `0`.
4. Am iPhone 15: Fokus im Editor zeigt die Tastaturzeile mit „Bauteil +“ links und „⌄“ rechts; Tippen auf `a` in der Zeile fügt `a` ein; „⌄“ schließt die Tastatur.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Tastaturzeile" > "$TMPDIR/k2e.log" 2>&1; echo $?` → `0`.
5. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## K3 Werkbank, Blatt und Testlauf

**Ziel.** Die Werkbank aus [kapitel-1.md](kapitel-1.md) Abschnitt 2 und 3 für jede HDL-Datei aus Kapitel 1: Navigationsleiste mit Vollbild und Menü, Segment `Text | Schaltplan` (Schaltplan zeigt bis K4 einen Hinweis), Blatt mit drei Stufen (96 pt, 46 %, groß) und Reitern Auftrag / Test / Pins, Statuszeile, Testlauf mit Zeilen-Staffelung, erste Abweichung mit Soll und Ist, Fehlerzeile mit Randnotiz, Pins mit Auswertung nach jeder Änderung, Fokus-Modus mit Kapsel. Eingänge sind Taster mit Feststellen (kapitel-1.md Abschnitt 2.5): Halten ergibt 1, kurz Tippen einen Impuls von 600 ms (`touch.pulse`), Doppeltippen stellt fest, „↺ Eingänge lösen“ setzt alle auf 0. Ein Tipp auf eine Testzeile stellt deren 1-Eingänge fest; ein Testlauf ändert die Eingänge nicht. Festgestellte Eingänge stehen im Feld `fest` von `/layouts/01/<Chip>.json` und gelten in Pins und Schaltplan gleich. Bei AX-Schrift: Blatt „klein“ wächst mit dem Inhalt, nach dem Lauf steigt es auf „groß“, Tabellen werden Zeilenkarten ([theme.md, Große Schrift](theme.md#große-schrift-dynamic-type-bis-ax5)). Datenquelle ist `chip.store.ts`; der Lauf meldet wie heute `testRun` an den Fortschritts-Store.

**Dateien.** neu `web/src/mobil/werkbank/` (`werkbank.tsx`, `blatt.tsx`, `auftrag.tsx`, `testansicht.tsx`, `pins.tsx`, `fokus.tsx`), neu `web/src/mobil/werkbank/eingaenge.ts` und `.test.ts` (reines Modell der Eingänge: drücken, loslassen, Impuls, feststellen, lösen; liest und schreibt das Feld `fest`), neu `web/src/mobil/werkbank/fehlertexte.ts` (deutsche Fassung der Meldungen aus `simulator/src/chip/builder.ts`, Tabelle in kapitel-1.md Abschnitt 4), neu `e2e/tests/mobile/werkbank.spec.ts`.

**Nicht-Ziele.** Schaltplan-Editor (K4), Abschluss-Moment (K6). Keine Änderung am Simulator. Kein Eval-Knopf, kein Takt (Kapitel 3).

**Abnahmekriterien.**

1. Am iPhone 15: Xor mit `Nand(a=a, b=b, out=out);` testen → Statuszeile „Zeile 1 weicht ab“, Blatt steht auf „mittel“ im Reiter „Test“, die erste Zeile zeigt Soll 0 und Ist 1 und ist ohne Rollen sichtbar.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Werkbank erste Abweichung" > "$TMPDIR/k3.log" 2>&1; echo $?` → `0`.
2. Ohne `;` am Zeilenende: die Randnotiz steht an Zeile 14, das Gutter markiert 14, der Test läuft nicht.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Werkbank Syntaxfehler"` → exit 0.
3. Im Reiter „Pins“ ändert Halten von `a` den Ausgang ohne weiteren Knopfdruck; nach dem Loslassen gilt wieder 0. Doppeltippen auf `a` hält 1 mit doppeltem Rand und Schloss, „↺ Eingänge lösen 1“ erscheint und setzt `a` zurück.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Werkbank Pins"` → exit 0.
4. Eingangsmodell mit festen Zeiten: Loslassen unter 300 ms (`touch.double-tap`) gibt einen Impuls von 600 ms; zwei Tipps innerhalb 300 ms stellen fest oder lösen; Halten ist 1, solange gedrückt; `fest` überlebt Speichern und Laden; ein Testlauf lässt das Modell unverändert; der Tipp auf eine Testzeile stellt genau deren 1-Eingänge fest.
   Prüfung: `npm test -w web -- eingaenge` → exit 0.
5. Jede Meldung aus `builder.ts`, die Kapitel 1 erreichen kann, hat eine deutsche Fassung; ein unbekannter Text fällt auf das Original zurück.
   Prüfung: `npm test -w web -- fehlertexte` → exit 0.
6. Der Auftrag zeigt Spezifikation und Wahrheitstabelle aus `projects/`, nie Inhalte einer Lösung.
   Prüfung: `grep -rn "PARTS" web/src/mobil/werkbank/auftrag.tsx | wc -l` → `0`.
7. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## K4 Schaltplan-Editor

**Ziel.** Der Schaltplan aus [kapitel-1.md](kapitel-1.md) Abschnitt 2.4: Der Text ist die einzige Quelle; der Schaltplan liest ihn, zeigt Bausteine, Pins, Drähte und laufende Signale (70 ms je Stufe, höchstens 600 ms) und schreibt jede Änderung als Text zurück, mit gemeinsamer Rückgängig-Historie. Verbinden durch Ziehen von Quelle zu Ziel (mit Lupe, Fangradius 32 pt und Rollen am Rand) oder durch Antippen von Quelle und Ziel; ein neues Ziel für einen schon belegten Ausgang ersetzt dessen alten Draht. Alle Maße kommen aus `touch.ts` (K0): Pins in 48 pt Abstand, Trefferfläche 44 pt auf dem Bildschirm bei jedem Zoom, der nächste Pin gewinnt; unter 75 % (`zoom-edit-min`) zoomt ein Tipp auf einen Baustein auf 100 %, statt einen Pin zu wählen. Die Eingänge des Chips sind dieselben Taster wie im Reiter „Pins“ (`eingaenge.ts` aus K3) und reagieren bei jedem Zoom. Ein neuer Draht von Bauteil zu Bauteil fragt nach einem Namen (leer ergibt `w1`, `w2`, …). Bei Syntaxfehlern ist der Schaltplan gesperrt und grau, mit „Zum Fehler“. Bei AX-Schrift wachsen Beschriftungen höchstens 1,35-fach, der Zoom geht bis 300 % (`touch.zoom-max-ax`), und ⋯ › „Als Liste“ zeigt die VoiceOver-Liste als Text ([theme.md, Große Schrift](theme.md#große-schrift-dynamic-type-bis-ax5)).

**Dateien.** neu `web/src/mobil/werkbank/schaltplan/` (`modell.ts`, `layout.ts`, `schaltplan.tsx`, `gesten.ts`, `lupe.tsx`, Tests), neu `e2e/tests/mobile/schaltplan.spec.ts`.

- **Nachsichtiges Einlesen:** Die Grammatik verlangt rechts von `=` einen Namen (`simulator/src/languages/grammars/hdl.ohm:18`). `modell.ts` ersetzt vor dem Parsen leere rechte Seiten durch einen reservierten Platzhalter, parst mit dem vorhandenen Parser und markiert diese Pins als leer. Der Simulator bleibt unverändert.
- **Lage der Bausteine:** `/layouts/01/<Chip>.json` im IDE-Dateisystem, nicht unter `/projects`. Das Feld `fest` darin legt K3 an; K4 ergänzt die Lagen und lässt `fest` unberührt. Fehlt die Datei, schichtet `layout.ts` von links nach rechts. Der Spiegel (A4) nimmt sie nicht mit; geht sie verloren, entsteht die Schichtung neu.

**Nicht-Ziele.** Busse und Teilbusse grafisch bearbeiten (Kapitel 1 ab Not16: Anzeige als dicke Linie, Bearbeitung im Text). Automatisches Anordnen nach dem ersten Platzieren.

**Abnahmekriterien.**

1. Lernschutz: Kein Code-Pfad legt einen Draht an, ohne dass eine Geste Quelle und Ziel nennt (Ziehen von einem zum anderen oder zwei Taps). Loslassen ohne Ziel im Fangradius ändert den Text nicht. Unit-Tests: Bauteil hinzufügen ergibt nur leere Pins; Verschieben und Einpassen ändern den Text nicht; Duplizieren ergibt leere Pins.
   Prüfung: `npm test -w web -- schaltplan > "$TMPDIR/k4.log" 2>&1; echo $?` → `0`.
2. Hin und zurück: Text → Modell → Text ist für die Vorlage, eine leere Signatur und eine vollständige Datei mit drei Bausteinen zeichengleich in den `PARTS`.
   Prüfung: im selben Lauf, Testnamen beginnen mit `Rundweg`; `grep -c "Rundweg" "$TMPDIR/k4.log"` → mindestens `3`.
3. Eine Verbindung, die eine Schleife bildet, wird abgelehnt und ändert den Text nicht.
   Prüfung: im selben Lauf, Testname `Schleife`.
4. Griffigkeit, Unit-Tests in `gesten.ts`: Der Trefferradius auf dem Bildschirm ist bei jedem Zoom von 0,5 bis 2 mindestens 22 pt; liegen zwei Pins im Radius, gewinnt der nähere Mittelpunkt; unter `zoom-edit-min` liefert ein Tipp auf einen Pin „Zoom auf 100 %“ und keine Auswahl; der Fang greift innerhalb 32 pt und nicht darüber.
   Prüfung: im selben Lauf, Testnamen beginnen mit `Griff`; `grep -c "Griff" "$TMPDIR/k4.log"` → mindestens `4`.
5. Ersetzen: Ein zweiter Draht auf den schon belegten Ausgang `out` entfernt die alte Zuweisung, sodass `out` genau einmal rechts von `=` steht.
   Prüfung: im selben Lauf, Testname `Ersetzen`.
6. Am iPhone 15: In der Xor-Vorlage im Schaltplan ein Nand hinzufügen, `a` → `Nand.a` und `b` → `Nand.b` tippen, `Nand.out` → `out` ziehen → der Text enthält `Nand(a=a, b=b, out=out);`.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Schaltplan verbinden"` → exit 0.
7. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet. Die Gesten (Ziehen mit Lupe, Rollen am Rand, Zoomen, langer Druck, zwei Daumen auf zwei Eingängen) gehören in die Sichtprüfung im Simulator; der Prototyp zeigt das Soll.

## K5 Platine, Bauplan und Ich

**Ziel.** Bauplan mit 12 Schichten in Kursreihenfolge, oben Nand als Grundstein (00), darunter 01 bis 12; das aktuelle Kapitel rollt in die obere Hälfte. Dieselbe Reihenfolge gilt überall, wo Kapitel aufgelistet sind (Lernen, Abzeichen). Dazu Werkzeugkasten zu den alten Werkzeugseiten; Platine für Kapitel 1 mit Nand als erster Zeile, darunter die Gruppen in der Reihenfolge von `CHIP_PROJECTS["01"]`, dazu Chip-Zuständen (offen, rot, grün, als Nächstes), Weiter-Karte, Hinweiskarten „Erster Start“, „Willkommen zurück“ und „Kapitel komplett“; Tab „Ich“ mit Serie, Wochenpunkten, Abzeichen und Einstellungen ([kapitel-1.md](kapitel-1.md) Abschnitt 1, [informationsarchitektur.md](informationsarchitektur.md)). Alle Zahlen kommen aus `progress.store.ts` und `progress.badges.ts`. Bei AX-Schrift wird die Platine zur Liste mit einer Zeile je Chip ([theme.md, Große Schrift](theme.md#große-schrift-dynamic-type-bis-ax5)).

**Dateien.** neu `web/src/mobil/bauplan/`, neu `web/src/mobil/platine/`, neu `web/src/mobil/ich/`, `web/src/shell/settings.tsx` (Einstellungen wandern nach „Ich“; Sicherung und Spiegel aus A4 bleiben dort erreichbar), neu `e2e/tests/mobile/platine.spec.ts`.

**Nicht-Ziele.** Kapitel 2 bis 12 im Detail (Schicht und Werkzeugkasten genügen). Keine Leiterbahnen zwischen Chips auf der Platine (Lernschutz). Keine Sperren.

**Abnahmekriterien.**

1. (ersetzt B1-O 4) Am iPhone 15: `Not` richtig schreiben und testen → auf der Platine ist `Not` grün, „Ich“ zeigt das Abzeichen „Erstes Grün“ und die Serie 1.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Platine nach Not" > "$TMPDIR/k5.log" 2>&1; echo $?` → `0`.
2. (ersetzt B1-O 5) Weiter-Karte: zuletzt geöffnete Datei, die nicht grün ist; sonst die nächste offene aus `CHIP_PROJECTS["01"]`. Unit-Test mit festen Daten.
   Prüfung: `npm test -w web -- weiter` → exit 0.
3. „Willkommen zurück“ erscheint genau dann, wenn `streak().current` 0 und `best` größer 0 ist, und nennt keine verlorenen Tage.
   Prüfung: `npm test -w web -- willkommen` → exit 0.
4. Jeder Baustein der Platine hat ein Zugänglichkeitslabel mit Name und Zustand.
   Prüfung: im Test aus Kriterium 1, `getByRole("button", { name: /Not, fertig/ })`.
5. Reihenfolge: Der Bauplan listet `00` (Nand) und dann `01` bis `12` von oben nach unten; die Platine zeigt Nand vor der ersten Gruppe, die Chips in der Reihenfolge von `CHIP_PROJECTS["01"]`. Unit-Test auf die Listen, die beide Ansichten rendern.
   Prüfung: `npm test -w web -- reihenfolge` → exit 0.
6. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## K6 Rückmeldung und Abschluss-Moment

**Ziel.** Der Abschluss-Moment aus [kapitel-1.md](kapitel-1.md) Abschnitt 3: Baustein wird gestempelt, Tintenlinien laufen von den Pins nach außen, Text „<Chip> gebaut“, „Dein <n>. eigener Chip.“, „Grün nach <k> Testläufen.“, Verweis nur auf das Kapitel, in dem der Chip wieder vorkommt. „Zur Platine“ führt zurück; dort füllt sich der Baustein. Testzeilen staffeln 120 ms je Zeile bis 8 Zeilen, darüber 30 ms, höchstens 1,5 s.

**Dateien.** `web/src/shell/celebration.tsx` und `celebration.test.tsx` (Text, Stempel, Tintenlinien; `CHIP_USES` entfällt), neu `web/src/mobil/kapitel.ts` (welches Kapitel einen Chip wieder braucht, nur Kapitelnummern), `web/src/shell/feedback.ts` (Staffelung), `e2e/tests/mobile/feedback.spec.ts` (an die Werkbank anpassen).

**Nicht-Ziele.** Konfetti, Töne, Belohnung fürs Öffnen. Keine neue Fortschrittslogik.

**Abnahmekriterien.**

1. Lernschutz: Die Abschluss-Karte für jeden Chip aus Kapitel 1 enthält außer dem eigenen Namen keinen Chip-Namen aus `CHIP_PROJECTS`, aber eine Kapitelnummer, sofern der Chip später gebraucht wird. **Ersetzt B2-Kriterium 5.**
   Prüfung: `npm test -w web -- celebration > "$TMPDIR/k6.log" 2>&1; echo $?` → `0`.
2. Am iPhone 15 erscheint nach dem ersten grünen `Not` die Karte mit „Not gebaut“; „Zur Platine“ zeigt `Not` grün.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Abschluss-Karte"` → exit 0.
3. Mit `reducedMotion: "reduce"` hat die Karte keine Tintenlinien und keinen Stempel.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "reduzierte Bewegung"` → exit 0.
4. Staffelung: Unit-Test für 4, 8 und 64 Zeilen (480 ms, 960 ms, höchstens 1500 ms).
   Prüfung: `npm test -w web -- feedback` → exit 0.
5. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## K7 Übrige Tastenkürzel ersetzen

**Ziel.** Die Einträge 1 bis 6 aus [tastenkuerzel.md](tastenkuerzel.md) Abschnitt 1 haben ihren Ersatz: kein Fenster-Listener in der Laufleiste; Hack-Tastatur als Blatt mit Haltetasten; Adressfeld mit `enterkeyhint="go"` und Knopf „Springen“; 1-Bit-Werte per Antippen, 16-Bit-Werte per Bitzeile und „Fertig“; kein `onKeyDown` am Eval-Knopf.

**Dateien.** `components/src/runbar.tsx`, `components/src/chips/keyboard.tsx` (neues Blatt statt Fenster-Listener; die Abbildung `keyPressToHackCharacter` bleibt für Tests), `components/src/chips/memory.tsx`, `components/src/inline_edit.tsx`, `web/src/pico/inline_edit.tsx`, `web/src/pages/chip.tsx`, neu `e2e/tests/mobile/hack_tastatur.spec.ts`.

**Nicht-Ziele.** `extension/` (außerhalb des Umfangs). Neugestaltung der CPU-Seite.

**Abnahmekriterien.**

1. Keine Tastatur-Listener mehr im App-Code.
   Prüfung: `grep -rnE "addEventListener\(\"key(down|up)\"|onKey(Down|Up|Press)=" web/src components/src --include=*.tsx | grep -v "\.test\." | wc -l` → `0`.
2. Am iPhone 15 auf der CPU-Seite: Taste „A“ im Hack-Tastatur-Blatt halten → Speicher 24576 ist 65; loslassen → 0.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Hack-Tastatur" > "$TMPDIR/k7.log" 2>&1; echo $?` → `0`.
3. 1-Bit-Pin antippen schaltet um, ohne dass ein Eingabefeld erscheint.
   Prüfung: `npm test -w components -- inline_edit` → exit 0.
4. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

---

## Offene Punkte für die Umsetzung

1. **Lage der Layout-Dateien:** `/layouts/01/<Chip>.json` wird nicht gespiegelt. Soll sie mit in die Dateien-App, liegt sie dort neben `projects/`, nicht darin.
2. **Wochenpunkte in „Ich“:** brauchen die Lerntage der laufenden Woche. Liefert `progress.store.ts` sie nicht als Selektor, ergänzt K5 einen reinen Selektor (`thisWeek`) mit Test, ohne das Datenformat zu ändern.
3. **Videos:** Die Videokarte im Auftrag zeigt bis B3 den Zustand „Noch kein Video“.
