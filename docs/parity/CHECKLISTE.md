# Parity-Checkliste: Original-Web-IDE → App

Erzeugt von `inventar.mjs` aus `72ef8b1`. Posten nicht löschen oder umformulieren, nur abhaken:

- `[ ]` offen
- `[x] … ⇒ wo in der App, womit geprüft` (Test oder Screenshot)
- `[-] … ⇒ warum es entfällt` (nur mit Entscheidung des Nutzers oder einer Aufgabendatei)

Prüfen: `npm run check:parity`. Offenes je Bereich: `node docs/parity/inventar.mjs --offen chip`.

Nicht inventarisiert: VS-Code-Erweiterung und CLI (nicht Teil der Web-IDE), Aussehen und Layout, sowie
- Telemetrie, laut docs/aufgaben/e1-entschlacken.md entfernt (`/tracking.`)
- im Original über keine Route erreichbar (`pages/home.|pages/guides/`)
- nur Tests und Typen (`editor.mock|.test.|setupTests|/testing/|/locales/|.d.ts$`)
- Verdrahtung und Web-Auslieferung; sichtbares Verhalten steht unter „Verhalten“ (`(index|urls|App).tsx$|preloadError|registerServiceWorker|service-worker|/sw/|lingui.swc|locales.ts|/react.ts$`)

## Hardware Simulator (`chip`)

### Verhalten

- [x] `chip-ff7add` HDL-Änderungen werden ohne Speichern-Knopf gesichert; mit „Builtin“ ist der Editor schreibgeschützt und nichts wird überschrieben _(pages/chip.tsx)_ ⇒ Werkbank: jede Änderung wird gesichert und übersetzt, mit eingebautem Chip ist der Editor schreibgeschützt (`werkbank.tsx`); E2E „Werkbank Menü“, „Werkbank eingebauter Chip“
- [x] `chip-c9117f` Zuletzt gewähltes Projekt und Chip kommen nach Neustart wieder _(stores/chip.store.ts, /chip/project, /chip/chip)_ ⇒ Rückkehr-Regel (30 Minuten, URL-Spiegel) und `progress.last`; E2E „Freier Simulator: Neuer Chip …“ lädt neu und steht wieder in der Werkbank
- [x] `chip-9f0f25` Pins: einzelne Bits umschalten, Mehrbit-Pins auch dezimal eingeben, Anzeige dec/bin umschaltbar _(pinout.tsx)_ ⇒ Werkbank › Reiter „Pins“: Bitreihe zum Umschalten, Tipp auf den Buswert öffnet den Zahlenblock, Segment Dec · Hex · Bin je Chip; E2E „Zahlenblock Not16“, `zahlen.test.ts`, `zahlenblock.test.tsx`

### Bedienelement

- [x] `chip-0c721e` `<MemoryComponent> name={chip.name}` _(chips/visualizations.tsx:50)_ ⇒ Reiter „Geräte“ der Werkbank (werkbank/geraete/speicher.tsx), Liste mit Folgen, Springen, Zeile setzen; e2e geraete.spec.ts „Geräte RAM8“, finden.test.ts
- [x] `chip-28760e` `<ALUComponent>` _(chips/visualizations.tsx:67)_ ⇒ Reiter „Geräte“, ALU-Kasten mit Steuerbits, x, y, out, zr, ng (geraete/alu.tsx, ui/alu_kasten.tsx); finden.test.ts (ALU-Operation), Katalog „ALU“
- [x] `chip-666eeb` `<RegisterComponent> name={chip.name ?? 'Chip ${chip.id}'}` _(chips/visualizations.tsx:84)_ ⇒ Reiter „Geräte“, Wertkarte mit Zahlenblock (geraete/register.tsx); finden.test.ts, e2e „Geräte ROM laden“ (Computer)
- [x] `chip-5d915d` `<RegisterComponent> name="PC"` _(chips/visualizations.tsx:91)_ ⇒ Reiter „Geräte“, Karte „PC“ (geraete/register.tsx); finden.test.ts (PC setzen und lesen)
- [x] `chip-0de75c` `<KeyboardComponent>` _(chips/visualizations.tsx:94)_ ⇒ Reiter „Geräte“, Tastaturkarte mit Code, Zeichen und Hack-Tastatur-Blatt (geraete/tastatur.tsx); e2e „Geräte Tastatur“ (Memory.tst läuft mit K und Y durch), bildschirm.test.ts
- [x] `chip-fa3cb9` `<ScreenComponent>` _(chips/visualizations.tsx:97)_ ⇒ Reiter „Geräte“, Bildschirmkarte mit Vollbild und Zoom 1× bis 4× (geraete/bildschirm.tsx, ui/hack_schirm.tsx); e2e „Geräte Bildschirm hochkant/quer“, bildschirm.test.ts
- [x] `chip-bbd40b` `<RegisterComponent> name={"A"}` _(chips/visualizations.tsx:109)_ ⇒ Reiter „Geräte“ bei CPU und Computer: Karte „A“ (finden.ts, geraete/register.tsx); finden.test.ts, Screenshot Computer
- [x] `chip-bb0cc4` `<RegisterComponent> name={"D"}` _(chips/visualizations.tsx:110)_ ⇒ Reiter „Geräte“ bei CPU und Computer: Karte „D“ (finden.ts); finden.test.ts
- [x] `chip-f74dcc` `<RegisterComponent> name={"PC"}` _(chips/visualizations.tsx:111)_ ⇒ Reiter „Geräte“ bei CPU und Computer: Karte „PC“ (finden.ts); finden.test.ts
- [x] `chip-707393` `<ALUComponent>` _(chips/visualizations.tsx:112)_ ⇒ Reiter „Geräte“ bei CPU und Computer: ALU-Kasten mit x = D, y = A oder M (finden.ts); finden.test.ts
- [x] `chip-0b11a1` `<RegisterComponent> name={"A"}` _(chips/visualizations.tsx:125)_ ⇒ Reiter „Geräte“ beim Computer: Karte „A“ (finden.ts); finden.test.ts („Computer“ Reihenfolge und Namen)
- [x] `chip-7d7521` `<RegisterComponent> name={"D"}` _(chips/visualizations.tsx:126)_ ⇒ Reiter „Geräte“ beim Computer: Karte „D“ (finden.ts); finden.test.ts
- [x] `chip-e5cb0c` `<RegisterComponent> name={"PC"}` _(chips/visualizations.tsx:127)_ ⇒ Reiter „Geräte“ beim Computer: Karte „PC“ (finden.ts); finden.test.ts
- [x] `chip-da4b04` `<ScreenComponent>` _(chips/visualizations.tsx:129)_ ⇒ Reiter „Geräte“ beim Computer, Memory: Bildschirmkarte (geraete/bildschirm.tsx); e2e „Geräte Bildschirm“
- [x] `chip-276bdf` `<PinoutBlock> header="Input pins"` _(pinout.tsx:68)_ ⇒ Reiter „Pins“ › „Inputs“ (`werkbank/pins.tsx`); E2E „Zahlenblock Not16“, E2E „Werkbank Pins“
- [x] `chip-f6c507` `<PinoutBlock> header="Output pins" disabled={props.sim.pending}` _(pinout.tsx:75)_ ⇒ Reiter „Pins“ › „Outputs“, nur lesbar; bei einem Fehler im Text steht dort, dass die Werte alt sind; E2E „Zahlenblock Not16“
- [x] `chip-0431d8` `<PinoutBlock> header="Internal pins" disabled={props.sim.pending}` _(pinout.tsx:83)_ ⇒ Reiter „Pins“ › „Show internal wires“; E2E „Bauteile Liste“
- [x] `chip-189703` `<Pin> disabled={props.disabled}` _(pinout.tsx:116)_ ⇒ Ausgänge und innere Drähte haben keine Schalter (`ui/pin.tsx` ohne `onSchalten`); E2E „Zahlenblock Not16“ liest den Ausgang als Bild
- [x] `chip-d4d63f` `<Pin>` _(pinout.tsx:154)_ ⇒ `ui/pin.tsx` im Reiter „Pins“ und im Blatt eines Bauteils; E2E „Zahlenblock Not16“, E2E „Bauteile Liste“
- [x] `chip-eae75e` `<button> disabled={disabled} onClick={() => toggle?.(pin.pin, i)} data-testid={'pin-${i}'}` _(pinout.tsx:262)_ ⇒ Bitfelder `name[bit]` im Reiter „Pins“; E2E „Zahlenblock Not16“ tippt Bit 0
- [x] `chip-c3515c` `<input> value={decimal} onChange={(e) => { handleDecimalChange(e.target.value); }} disabled={!enableEdit}` _(pinout.tsx:273)_ ⇒ Tipp auf den Buswert öffnet den Zahlenblock (`ui/zahlenblock.tsx`), ohne iOS-Tastatur; E2E „Zahlenblock Not16“, `zahlenblock.test.tsx`
- [x] `chip-d61876` `<button> „dec bin“ onClick={() => toggleBin()}` _(pinout.tsx:286)_ ⇒ Reiter „Pins“ › Segment „Number format“ (Dec · Hex · Bin), in der Layout-Datei des Chips; E2E „Zahlenblock Not16“, `eingaenge.test.ts`
- [x] `chip-55c170` `Dateiauswahl { suffix: "hdl" }` _(pages/chip.tsx:204)_ ⇒ Bauen › Werkzeugkasten › Hardware-Simulator › „Import“ (`werkbank/frei/dateiliste.tsx`, `importieren.ts`); E2E „Freier Simulator“, `importieren.test.ts`
- [x] `chip-6b87f1` `<fieldset> role="group" data-tooltip={t'Open an HDL file using this menu'}` _(pages/chip.tsx:226)_ ⇒ Bauen › Werkzeugkasten › Hardware-Simulator › „Import“ (`werkbank/frei/dateiliste.tsx`, `importieren.ts`); E2E „Freier Simulator“, `importieren.test.ts`
- [x] `chip-fbcb6b` `<select> „Project“ value={state.controls.project} onChange={({ target: { value } }) => { actions.setProject(… data-testid="project-picker"` _(pages/chip.tsx:231)_ ⇒ Bauen › Werkzeugkasten › Hardware-Simulator: Ordner 01 · 02 · 03 · 05 · Eigene, Zeilen mit Stand (`werkbank/frei/dateiliste.tsx`); E2E „Freier Simulator: Werkzeugkasten zeigt die Ordner“
- [x] `chip-999ebf` `<select> value={state.controls.chipName} onChange={({ target: { value } }) => { if (value != "") { … data-testid="chip-picker"` _(pages/chip.tsx:244)_ ⇒ Bauen › Werkzeugkasten › Hardware-Simulator: Ordner 01 · 02 · 03 · 05 · Eigene, Zeilen mit Stand (`werkbank/frei/dateiliste.tsx`); E2E „Freier Simulator: Werkzeugkasten zeigt die Ordner“
- [x] `chip-2f9a85` `<Panel> „HDL Builtin 📂 ⬇️“` _(pages/chip.tsx:268)_ ⇒ Werkbank ⋯ „Try the built-in“, nur wenn der Chip einen eingebauten hat (`werkbank/menue.tsx`, `werkbank.tsx`); E2E „Werkbank eingebauter Chip“
- [x] `chip-344669` `<input> „Builtin“ type="checkbox" role="switch" checked={state.controls.usingBuiltin} onChange={toggleUseBuiltin}` _(pages/chip.tsx:281)_ ⇒ Werkbank ⋯ „Try the built-in“, nur wenn der Chip einen eingebauten hat (`werkbank/menue.tsx`, `werkbank.tsx`); E2E „Werkbank eingebauter Chip“
- [x] `chip-825432` `<button> „📂“ data-tooltip={t'Open an HDL file directly'} onClick={loadFile}` _(pages/chip.tsx:292)_ ⇒ Bauen › Werkzeugkasten › Hardware-Simulator › „Import“ (`werkbank/frei/dateiliste.tsx`, `importieren.ts`); E2E „Freier Simulator“, `importieren.test.ts`
- [x] `chip-49c1de` `<button> „⬇️“ onClick={downloadProject} data-tooltip={t'Download .hdl files'}` _(pages/chip.tsx:300)_ ⇒ Werkbank ⋯ „Share file“ und Platine ⋯ „Share chapter“ als ZIP (`platine/kapitel_teilen.ts`); `kapitel_teilen.test.ts`
- [x] `chip-e1de8e` `<Editor> value={hdl} onChange={async (source) => { setHdl(source); if (!state.c… disabled={state.controls.usingBuiltin || state.controls.ch…` _(pages/chip.tsx:311)_ ⇒ Werkbank › Ansicht „Text“ (`shell/editor`); E2E „Editor“, „Werkbank Syntaxfehler“
- [-] `chip-68e10f` `<button> „Eval“ onClick={evalIfCan} onKeyDown={evalIfCan} disabled={!state.sim.pending || !inputValid}` _(pages/chip.tsx:346)_ ⇒ entfällt nach Entscheidung 2 in `docs/aufgaben/h-hardware-simulator.md` (Abschnitt 5): kein Eval-Knopf, die App wertet sofort aus
- [x] `chip-d0f57c` `<button> „Reset“ onClick={() => { if (state.sim.invalid) { showCannotTestE… disabled={!state.sim.clocked}` _(pages/chip.tsx:353)_ ⇒ Reiter „Pins“ oben „Reset“ neben „Clock“, nur bei getakteten Chips; setzt Takt, Zeit und Zustand auf 0, festgestellte Eingänge bleiben (`werkbank/takt.tsx`); E2E „Takt Bit“
- [x] `chip-734d35` `<button> „Clock :“ onClick={() => { if (state.sim.invalid) { showCannotTestE… disabled={!state.sim.clocked}` _(pages/chip.tsx:366)_ ⇒ „Clock“-Taste im Reiter „Pins“ und in der Fokus-Kapsel, ein Tipp = eine Flanke (`werkbank/takt.tsx`); E2E „Takt Bit“
- [x] `chip-953784` `<Clockface>` _(pages/chip.tsx:378)_ ⇒ Zeit und Phase auf der „Clock“-Taste, Zeit in der Statuszeile („Time 1 · …“); E2E „Takt Bit“
- [x] `chip-371124` `<Panel> „Chip“` _(pages/chip.tsx:396)_ ⇒ Werkbank › dauerhaftes Blatt › Reiter „Pins“; E2E „Zahlenblock Not16“
- [x] `chip-8f17d1` `<FullPinout>` _(pages/chip.tsx:413)_ ⇒ Reiter „Pins“: Eingänge, Ausgänge, innere Drähte, Bauteile; E2E „Zahlenblock Not16“, E2E „Bauteile Liste“
- [x] `chip-902c3c` `<Accordian> „Visualization“ summary={<Trans>Visualization</Trans>}` _(pages/chip.tsx:421)_ ⇒ Der Reiter „Geräte“ der Werkbank ersetzt das Ausklappfeld; er erscheint nur bei Chips mit Geräten (werkbank.tsx, finden.ts); finden.test.ts („Xor“ ohne Geräte)
- [x] `chip-db059c` `<TestPanel> disabled={state.sim.invalid} onSpeedChange={(speed) => { dispatch.current({ action: "updateC…` _(pages/chip.tsx:432)_ ⇒ Werkbank › Reiter „Test“: Segment Table · Script · Compare · Output, Run/Pause, Step, Start over, Tempo bei langen Läufen, Haltepunkte (`werkbank/testansicht.tsx`); E2E „Test CPU Skript“, „Tempo sichtbar“, „Takt Haltepunkt“
- [x] `chip-b5a1e5` `<select> value={state.controls.testName} onChange={({ target: { value } }) => { actions.loadTest(va… data-testid="test-picker"` _(pages/chip.tsx:437)_ ⇒ Werkbank › Reiter „Test“: Menü am Testtitel bei mehreren Tests (CPU, Computer); E2E „Test CPU Skript“

### Anzeige

- [x] `chip-5722f5` „RAM“ _(chips/visualizations.tsx:103)_ ⇒ Titel der Speicherkarte im Reiter „Geräte“ („RAM8“, „RAM16K“ …); e2e „Geräte RAM8“
- [x] `chip-9f2c16` „None“ _(pinout.tsx:139)_ ⇒ Reiter „Pins“ › „Show internal wires“ zeigt „None“, wenn es keine gibt; Katalog `werkbank/pins`, `npm test -w web`
- [x] `chip-c2c511` „Name“ _(pinout.tsx:145)_ ⇒ Jede Zeile im Reiter „Pins“ trägt den Namen ihres Pins, ohne Tabellenkopf; E2E „Zahlenblock Not16“
- [x] `chip-d6befa` „Value“ _(pinout.tsx:146)_ ⇒ Jede Zeile im Reiter „Pins“ zeigt den Wert neben oder unter dem Namen, ohne Tabellenkopf; E2E „Zahlenblock Not16“
- [x] `chip-65fb4c` „HDL“ _(pages/chip.tsx:273)_ ⇒ Werkbank: Titel ist der Chipname, das Segment „Text · Schematic“ tritt an die Stelle der Überschrift „HDL“; E2E „Werkbank“
- [x] `chip-ac5c9c` „Chip“ _(pages/chip.tsx:401)_ ⇒ Die Werkbank trägt den Chipnamen als Titel, die Pins stehen im Reiter „Pins“; E2E „Zahlenblock Not16“
- [x] `chip-9656cc` „Syntax errors in the HDL code or test“ _(pages/chip.tsx:408)_ ⇒ Statuszeile „Line N: …“ mit der Meldung; Testfehler nach ▶ ebenfalls in der Statuszeile; E2E „Werkbank Syntaxfehler“
- [x] `chip-d09e31` „Visualization“ _(pages/chip.tsx:421)_ ⇒ Reiter „Geräte“ (Name „Devices“) in der Werkbank; e2e „Geräte RAM8“

### Aktion

- [x] `chip-1e3bc3` `initialize()` _(stores/chip.store.ts:290)_ ⇒ Die Dateiliste liest die Ordner beim Öffnen neu (`werkbank/frei/dateiliste.tsx`); E2E „Freier Simulator“
- [x] `chip-bdf7e6` `reset()` _(stores/chip.store.ts:321)_ ⇒ „Reset“ neben „Clock“ (Reiter „Pins“); E2E „Takt Bit“
- [x] `chip-3bb00b` `setProject()` _(stores/chip.store.ts:329)_ ⇒ Dateiliste öffnet Ordner und Chip, die Werkbank kennt den Ordner (`nav/geruest.tsx`); E2E „Freier Simulator“
- [x] `chip-069c64` `loadChip()` _(stores/chip.store.ts:348)_ ⇒ Zeile der Dateiliste lädt den Chip in die Werkbank (`werkbank.tsx`); E2E „Freier Simulator: … HalfAdder öffnet die Werkbank“
- [x] `chip-3a9d61` `compileChip()` _(stores/chip.store.ts:379)_ ⇒ Jede Änderung im Editor übersetzt den Chip (`compileChip`); E2E „Werkbank erste Abweichung“
- [x] `chip-99ba9c` `replaceChip()` _(stores/chip.store.ts:398)_ ⇒ Nach dem Übersetzen oder mit „Try the built-in“ zeigen Pins und Takt den neuen Chip; E2E „Werkbank eingebauter Chip“, „Zahlenblock Not16“
- [x] `chip-cc4669` `initializeTests()` _(stores/chip.store.ts:415)_ ⇒ Werkbank › Reiter „Test“: die Tests des Chips (`testsOf`) stehen am Testtitel; E2E „Test CPU Skript“
- [x] `chip-a9e095` `loadTest()` _(stores/chip.store.ts:420)_ ⇒ Werkbank › Reiter „Test“: die Wahl am Testtitel lädt `.tst` und `.cmp` des Tests; E2E „Test CPU Skript“
- [x] `chip-624f78` `compileTest()` _(stores/chip.store.ts:439)_ ⇒ `runTest` in `stores/chip.store.ts` übersetzt das Skript bei jedem Lauf auf einen eigenen Chip; `werkbank/testlauf.test.ts`, `chip.store.test.ts`
- [x] `chip-715c34` `updateFiles()` _(stores/chip.store.ts:478)_ ⇒ Die App lädt keine einzelnen Dateien in die Ansicht: Chip und Tests kommen aus dem Dateisystem, jede Textänderung übersetzt neu; E2E „Werkbank“, „Test CPU Skript“
- [x] `chip-b73b2b` `saveChip()` _(stores/chip.store.ts:510)_ ⇒ Jede Änderung wird gesichert, ohne Knopf (`saveChip`); E2E „Werkbank Pins“ und „Werkbank Menü“
- [x] `chip-b0c5a9` `toggle()` _(stores/chip.store.ts:518)_ ⇒ `useEingaenge` (`kippe`, `kippeBit`, `setze`) stellt die Eingänge über `setInputs`; `eingaenge.test.ts`, E2E „Zahlenblock Not16“
- [x] `chip-62e33f` `eval()` _(stores/chip.store.ts:531)_ ⇒ Jede Eingabe wertet sofort aus; E2E „Zahlenblock Not16“ sieht den Ausgang nach „Done“
- [x] `chip-0be9a6` `clock()` _(stores/chip.store.ts:536)_ ⇒ „Clock“-Taste (Reiter „Pins“, Fokus-Kapsel); E2E „Takt Bit“, `werkbank/testlauf.test.ts`
- [x] `chip-b6d5e3` `loadBuiltin()` _(stores/chip.store.ts:544)_ ⇒ Werkbank ⋯ „Try the built-in“, nur wenn der Chip einen eingebauten hat (`werkbank/menue.tsx`, `werkbank.tsx`); E2E „Werkbank eingebauter Chip“
- [x] `chip-57c2e3` `toggleBuiltin()` _(stores/chip.store.ts:557)_ ⇒ Werkbank ⋯ „Try the built-in“, nur wenn der Chip einen eingebauten hat (`werkbank/menue.tsx`, `werkbank.tsx`); E2E „Werkbank eingebauter Chip“
- [x] `chip-377dbc` `tick()` _(stores/chip.store.ts:567)_ ⇒ Werkbank › Reiter „Test“: „Step“ und „Run“ treiben das Skript Anweisung für Anweisung (`use_testlauf.ts`, `runTest`); E2E „Test CPU Skript“, `werkbank/testlauf.test.ts`
- [x] `chip-393178` `stepTest()` _(stores/chip.store.ts:571)_ ⇒ Werkbank › Reiter „Test“: „Step“ zeigt den nächsten Schritt und markiert die Skriptzeile; E2E „Test CPU Skript“, `werkbank/testlauf.test.ts`
- [x] `chip-de6762` `getProjectFiles()` _(stores/chip.store.ts:588)_ ⇒ Werkbank ⋯ „Share file“ und Platine ⋯ „Share chapter“ als ZIP (`platine/kapitel_teilen.ts`); `kapitel_teilen.test.ts`

### Meldung

- [x] `chip-2726e8` `passed ? { message: 'Simulation successful: The output file is identical to the compare file', severity: "SUCCESS", } : { message: 'Simulation error: The output file differs from the compare file', severity: "ERROR", }` _(stores/chip.store.ts:230)_ ⇒ Statuszeile „All N rows match ✓“ oder „N of M rows differ“, rote Zeilen in der Tabelle; E2E „Werkbank“, „Takt Haltepunkt“
- [x] `chip-e7d307` `{ message: Err(maybeChip).message, severity: "ERROR", }` _(stores/chip.store.ts:384)_ ⇒ Marke am Rand und Satz in der Statuszeile „Line N: …“; E2E „Werkbank Syntaxfehler“
- [x] `chip-ab9cb3` `{ message: 'Could not find ${name}.tst. Please load test file separately.', severity: "WARNING", }` _(stores/chip.store.ts:431)_ ⇒ Fehlt die `.tst`, steht im Reiter „Test“ und nach ▶ in der Statuszeile „This chip has no test.“ (`werkbank.tsx`, `testansicht.tsx`); Katalog, Codeprüfung
- [x] `chip-d9885d` `{ message: 'Failed to parse test ${Err(tst).message}', severity: "ERROR", }` _(stores/chip.store.ts:444)_ ⇒ Statuszeile „Failed to parse test …“ nach ▶ (`runTest` wirft, `use_testlauf.ts` zeigt die Meldung); Codeprüfung
- [x] `chip-1fde56` `{ message: Err(maybeTest).message, severity: "ERROR", }` _(stores/chip.store.ts:465)_ ⇒ Statuszeile zeigt die Meldung des Kerns (`runTest` wirft, `use_testlauf.ts`); Codeprüfung
- [x] `chip-f5d9bc` `{ message: display(e), severity: "ERROR", }` _(stores/chip.store.ts:499)_ ⇒ Ein Fehler beim Übersetzen steht in der Statuszeile und am Rand, ein Fehler im Testlauf in der Statuszeile; E2E „Werkbank Syntaxfehler“, Codeprüfung
- [x] `chip-c99de1` `'HDL code: No syntax errors'` _(stores/chip.store.ts:506)_ ⇒ Ohne Fehler steht keine Marke und kein Fehlersatz; die Statuszeile zeigt den Teststand („Not tested yet“); E2E „Werkbank“
- [x] `chip-d0ce6c` `{ message: 'Failed to load builtin ${builtinName}: ${display(Err(nextChip))}', severity: "ERROR", }` _(stores/chip.store.ts:548)_ ⇒ Werkbank ⋯ „Try the built-in“, nur wenn der Chip einen eingebauten hat (`werkbank/menue.tsx`, `werkbank.tsx`); E2E „Werkbank eingebauter Chip“; ein fehlender eingebauter Chip bietet den Schalter gar nicht erst an
- [x] `chip-5d16e8` `{ message: (e as Error).message, severity: "ERROR", }` _(stores/chip.store.ts:580)_ ⇒ Statuszeile zeigt die Meldung des fehlgeschlagenen Schritts (`runTest` wirft, `use_testlauf.ts`); Codeprüfung
- [x] `chip-c863fb` `t'Cannot test a chip that has syntax errors'` _(pages/chip.tsx:333)_ ⇒ ▶ und „Step“ starten bei einem Fehler im Text nicht; die Statuszeile nennt Zeile und Fehler, „Go to the error“; E2E „Werkbank Syntaxfehler“

## CPU Emulator (`cpu`)

### Bedienelement

- [ ] `cpu-2304fe` `Dateiauswahl { suffix: [".asm", ".hack"], }` _(pages/cpu.tsx:115)_
- [ ] `cpu-df6e8e` `<MemoryComponent> name="ROM" onSetFormat={(format: Format) => { dispatch.current({ action:… onClear={() => actions.clear()} loadTooltip={{ value: "Load an .asm or .hack file", placement…` _(pages/cpu.tsx:140)_
- [ ] `cpu-a0de49` `<MemoryComponent> name="RAM" excludedFormats={["asm"]} onChange={onMemoryChange} onSetFormat={(format: Format) => { dispatch.current({ action:…` _(pages/cpu.tsx:158)_
- [ ] `cpu-7939f5` `<Runbar> overrideTooltips={{ step: t'Step Code', run: t'Run Code' }} onSpeedChange={(speed) => { dispatch.current({ action: "updateC…` _(pages/cpu.tsx:177)_
- [ ] `cpu-1fdbe4` `<Screen> onScale={onScale}` _(pages/cpu.tsx:193)_
- [ ] `cpu-f827d7` `<Keyboard>` _(pages/cpu.tsx:200)_
- [ ] `cpu-24c50e` `<Accordian> „Registers“ summary={<Trans>Registers</Trans>}` _(pages/cpu.tsx:201)_
- [ ] `cpu-c16dd8` `<dd> data-testid="register-PC"` _(pages/cpu.tsx:206)_
- [ ] `cpu-f93ce9` `<dd> data-testid="register-A"` _(pages/cpu.tsx:208)_
- [ ] `cpu-65610b` `<dd> data-testid="register-D"` _(pages/cpu.tsx:210)_
- [ ] `cpu-4cbbfb` `<TestPanel> disabled={!state.test.valid} overrideTooltips={{ step: t'Step Test', run: t'Run Test' }} onSpeedChange={(speed) => { dispatch.current({ action: "updateC…` _(pages/cpu.tsx:217)_
- [ ] `cpu-43d653` `<select> value={state.test.name} onChange={({ target: { value } }) => { actions.loadTest(va… data-testid="test-picker"` _(pages/cpu.tsx:237)_

### Anzeige

- [ ] `cpu-afcd8c` „Registers“ _(pages/cpu.tsx:201)_
- [ ] `cpu-6a9987` „PC“ _(pages/cpu.tsx:205)_

### Aktion

- [ ] `cpu-45211b` `tick()` _(stores/cpu.store.ts:161)_
- [ ] `cpu-ebbc10` `setAnimate()` _(stores/cpu.store.ts:165)_
- [ ] `cpu-8a903b` `setPath()` _(stores/cpu.store.ts:169)_
- [ ] `cpu-d0f237` `testStep()` _(stores/cpu.store.ts:189)_
- [ ] `cpu-5e2b49` `resetRAM()` _(stores/cpu.store.ts:208)_
- [ ] `cpu-63f365` `toggleUseTest()` _(stores/cpu.store.ts:214)_
- [ ] `cpu-74c30b` `reset()` _(stores/cpu.store.ts:218)_
- [ ] `cpu-d73b73` `clear()` _(stores/cpu.store.ts:223)_
- [ ] `cpu-4735a5` `clearTest()` _(stores/cpu.store.ts:232)_
- [ ] `cpu-2b7d7a` `replaceROM()` _(stores/cpu.store.ts:239)_
- [ ] `cpu-31c191` `compileTest()` _(stores/cpu.store.ts:244)_
- [ ] `cpu-883293` `loadTest()` _(stores/cpu.store.ts:307)_

### Meldung

- [ ] `cpu-4ddea2` `passed ? { message: 'Simulation successful: The output file is identical to the compare file', severity: "SUCCESS", } : { message: 'Simulation error: The output file differs from the compare file', severity: "ERROR", }` _(stores/cpu.store.ts:134)_
- [ ] `cpu-2adb7a` `{ message: (e as Error).message, severity: "ERROR", }` _(stores/cpu.store.ts:200)_
- [ ] `cpu-98d67f` `"Reset RAM"` _(stores/cpu.store.ts:211)_
- [ ] `cpu-5f440e` `{ message: 'Failed to parse test - ${Err(tst).message}', severity: "ERROR", }` _(stores/cpu.store.ts:250)_
- [ ] `cpu-9be4fb` `{ message: Err(maybeTest).message, severity: "ERROR", }` _(stores/cpu.store.ts:294)_
- [ ] `cpu-08e1c9` `{ message: 'Failed to load test', severity: "ERROR", }` _(stores/cpu.store.ts:311)_

## Assembler (`asm`)

### Verhalten

- [ ] `asm-0abe62` Assembler: Cursor in Quelle oder Binärcode markiert die zugehörige Zeile der anderen Seite und das Symbol _(pages/asm.tsx)_

### Bedienelement

- [ ] `asm-03f069` `Dateiauswahl { suffix: ".asm" }` _(pages/asm.tsx:64)_
- [ ] `asm-9d9d3c` `Dateiauswahl { suffix: "hack" }` _(pages/asm.tsx:82)_
- [ ] `asm-925b9d` `<Panel> „Source ⬇️“` _(pages/asm.tsx:149)_
- [ ] `asm-058ce8` `<Runbar> disabled={state.error != undefined} overrideTooltips={{ step: "Translate", run: "Translate all" }} onSpeedChange={onSpeedChange}` _(pages/asm.tsx:159)_
- [ ] `asm-b32dad` `<button> „📂“ onClick={loadAsm} data-tooltip={t'Load file'}` _(pages/asm.tsx:163)_
- [ ] `asm-d98441` `<button> „⬇️“ data-tooltip={t'Download'} onClick={downloadAsm}` _(pages/asm.tsx:180)_
- [ ] `asm-d4264a` `<Editor> value={state.asm} onChange={(source: string) => { actions.setAsm(source); }} onCursorPositionChange={(index) => { if (index == sourceCursorPos.curren…` _(pages/asm.tsx:192)_
- [ ] `asm-94b254` `<Panel> „Binary Code ↩️ ⬇️“` _(pages/asm.tsx:224)_
- [ ] `asm-08dfdb` `<Link> to={URLs["cpu"].href}` _(pages/asm.tsx:234)_
- [ ] `asm-8af77d` `<button> „↩️“ data-tooltip={t'Load in CPU Emulator'} onClick={loadToCpu}` _(pages/asm.tsx:240)_
- [ ] `asm-dd563a` `<button> „⬇️“ data-tooltip={t'Download'} onClick={downloadHack}` _(pages/asm.tsx:248)_
- [ ] `asm-a7f176` `<Editor> value={state.result} disabled={true} onChange={function (_source: string): void { return; }} onCursorPositionChange={(index) => { if (index == resultCursorPos.curren…` _(pages/asm.tsx:261)_
- [ ] `asm-0d619a` `<Panel> „Symbol Table“` _(pages/asm.tsx:282)_
- [ ] `asm-224910` `<input> type="checkbox" role="switch" checked={showSymbolTable} onChange={() => setShowSymbolTable(!showSymbolTable)}` _(pages/asm.tsx:290)_
- [ ] `asm-dbf349` `<Table>` _(pages/asm.tsx:300)_
- [ ] `asm-c4509a` `<Panel> „Compare Code : 📂 Compare“` _(pages/asm.tsx:303)_
- [ ] `asm-83902c` `<button> „📂“ onClick={loadCompare}` _(pages/asm.tsx:312)_
- [ ] `asm-04f4cb` `<button> „Compare“ onClick={compare}` _(pages/asm.tsx:316)_
- [ ] `asm-d33a7d` `<Editor> value={state.compare} onChange={function (_source: string): void { return; }} disabled={true} onCursorPositionChange={(index) => { if (index == resultCursorPos.curren…` _(pages/asm.tsx:323)_

### Anzeige

- [ ] `asm-740cc8` „Source“ _(pages/asm.tsx:155)_
- [ ] `asm-bb74c7` „Binary Code“ _(pages/asm.tsx:230)_
- [ ] `asm-1833b0` „Symbol Table“ _(pages/asm.tsx:288)_
- [ ] `asm-3643b5` „Compare Code“ _(pages/asm.tsx:308)_

### Aktion

- [ ] `asm-49a48d` `loadAsm()` _(stores/asm.store.ts:306)_
- [ ] `asm-ffd99c` `setAsm()` _(stores/asm.store.ts:315)_
- [ ] `asm-477e49` `saveAsm()` _(stores/asm.store.ts:328)_
- [ ] `asm-2ac014` `compileAsm()` _(stores/asm.store.ts:334)_
- [ ] `asm-82ffb9` `setAnimate()` _(stores/asm.store.ts:365)_
- [ ] `asm-580766` `step()` _(stores/asm.store.ts:369)_
- [ ] `asm-46b3e7` `compare()` _(stores/asm.store.ts:395)_
- [ ] `asm-f7d474` `updateHighlight()` _(stores/asm.store.ts:401)_
- [ ] `asm-76a94b` `resetHighlightInfo()` _(stores/asm.store.ts:419)_
- [ ] `asm-db9143` `reset()` _(stores/asm.store.ts:425)_
- [ ] `asm-d3f461` `clear()` _(stores/asm.store.ts:434)_
- [ ] `asm-3eb83f` `overrideState()` _(stores/asm.store.ts:441)_

### Meldung

- [ ] `asm-52fbb8` `"Loaded compare file"` _(stores/asm.store.ts:236)_
- [ ] `asm-f38989` `{ message: error.message, severity: "ERROR", }` _(stores/asm.store.ts:241)_
- [ ] `asm-7017d2` `{ message: "Comparison failed - different lengths", severity: "ERROR", }` _(stores/asm.store.ts:265)_
- [ ] `asm-84f41a` `{ message: 'Comparison failure: Line ${line}', severity: "ERROR", }` _(stores/asm.store.ts:274)_
- [ ] `asm-705acb` `{ message: "Comparison successful", severity: "SUCCESS", }` _(stores/asm.store.ts:288)_
- [ ] `asm-184e3f` `{ message: "Translation done.", severity: "SUCCESS", }` _(stores/asm.store.ts:387)_
- [ ] `asm-5079a4` `"Reset"` _(stores/asm.store.ts:428)_
- [ ] `asm-b076f2` `LOADING` _(pages/asm.tsx:65)_

## VM Emulator (`vm`)

### Bedienelement

- [ ] `vm-06fe82` `Dateiauswahl { suffix: "vm", allowFolders: true, }` _(pages/vm.tsx:138)_
- [ ] `vm-3f7993` `<Panel> „VM Code“` _(pages/vm.tsx:222)_
- [ ] `vm-f75aa3` `<Runbar> disabled={!state.controls.valid} onSpeedChange={(speed) => onSpeedChange(speed, false)}` _(pages/vm.tsx:232)_
- [ ] `vm-234403` `<button> „📂“ onClick={load} data-tooltip={t'Load files'}` _(pages/vm.tsx:234)_
- [ ] `vm-e2fbe3` `<Editor> value={state.files.vm} onChange={(source: string) => { actions.setVm(source); }}` _(pages/vm.tsx:253)_
- [ ] `vm-62fd0d` `<Panel> „VM Structures“` _(pages/vm.tsx:265)_
- [ ] `vm-5b76b6` `<VMStackFrame>` _(pages/vm.tsx:268)_
- [ ] `vm-14c5e2` `<CallStack>` _(pages/vm.tsx:274)_
- [ ] `vm-790a50` `<Screen> onScale={(scale) => { dispatch.current({ action: "updateC…` _(pages/vm.tsx:281)_
- [ ] `vm-58f30b` `<Keyboard>` _(pages/vm.tsx:292)_
- [ ] `vm-57627e` `<Memory> name="RAM" onSetFormat={(format: Format) => { dispatch.current({ action:…` _(pages/vm.tsx:294)_
- [ ] `vm-2ace07` `<Memory> name="RAM" onSetFormat={(format: Format) => { dispatch.current({ action:… onChange={() => { stackRef.current?.rerender(); }}` _(pages/vm.tsx:308)_
- [ ] `vm-53c983` `<TestPanel> onSpeedChange={(speed) => onSpeedChange(speed, true)} disabled={!state.controls.valid}` _(pages/vm.tsx:343)_

### Anzeige

- [ ] `vm-d58c75` „VM Code“ _(pages/vm.tsx:228)_
- [ ] `vm-9ffece` „VM Structures“ _(pages/vm.tsx:265)_
- [ ] `vm-23ab90` „Call-stack:“ _(pages/vm.tsx:418)_
- [ ] `vm-570b82` „Stack:“ _(pages/vm.tsx:438)_
- [ ] `vm-bb954b` „local:“ _(pages/vm.tsx:443)_
- [ ] `vm-e57eaa` „argument:“ _(pages/vm.tsx:449)_
- [ ] `vm-216787` „static:“ _(pages/vm.tsx:455)_
- [ ] `vm-d2ccef` „pointer:“ _(pages/vm.tsx:461)_
- [ ] `vm-fe70ff` „this:“ _(pages/vm.tsx:467)_
- [ ] `vm-559b2c` „that:“ _(pages/vm.tsx:473)_
- [ ] `vm-151e3b` „temp:“ _(pages/vm.tsx:479)_

### Aktion

- [ ] `vm-1c8a2f` `load()` _(stores/vm.store.ts:231)_
- [ ] `vm-30b1f9` `setVm()` _(stores/vm.store.ts:272)_
- [ ] `vm-73817c` `loadVm()` _(stores/vm.store.ts:293)_
- [ ] `vm-9fdcaf` `replaceVm()` _(stores/vm.store.ts:335)_
- [ ] `vm-0149bd` `loadTest()` _(stores/vm.store.ts:349)_
- [ ] `vm-4398bb` `setAnimate()` _(stores/vm.store.ts:391)_
- [ ] `vm-e1890b` `testStep()` _(stores/vm.store.ts:395)_
- [ ] `vm-59f8fb` `setPaused()` _(stores/vm.store.ts:418)_
- [ ] `vm-e9f031` `step()` _(stores/vm.store.ts:421)_
- [ ] `vm-b2a267` `reset()` _(stores/vm.store.ts:447)_
- [ ] `vm-6dc0ef` `toggleUseTest()` _(stores/vm.store.ts:455)_
- [ ] `vm-b5d9c0` `initialize()` _(stores/vm.store.ts:459)_

### Meldung

- [ ] `vm-bb8677` `{ message: error?.message, severity: "ERROR", }` _(stores/vm.store.ts:163)_
- [ ] `vm-10785b` `passed ? { message: 'Simulation successful: The output file is identical to the compare file', severity: "SUCCESS", } : { message: 'Simulation error: The output file differs from the compare file', severity: "ERROR", }` _(stores/vm.store.ts:184)_
- [ ] `vm-bd8c96` `{ message: 'Failed to parse test', severity: "ERROR", }` _(stores/vm.store.ts:355)_
- [ ] `vm-5be392` `'Parsed tst'` _(stores/vm.store.ts:362)_
- [ ] `vm-49ef45` `{ message: Err(maybeTest).message, severity: "ERROR", }` _(stores/vm.store.ts:379)_
- [ ] `vm-782390` `{ message: 'Runtime error: ${error.message}', severity: "ERROR", }` _(stores/vm.store.ts:410)_
- [ ] `vm-c8fe07` `{ message: 'Runtime error: ${error.message}', severity: "ERROR", }` _(stores/vm.store.ts:439)_
- [ ] `vm-562534` `state.controls.exitCode == 0 ? "Program halted" : 'Program exited with error code ${state.controls.exitCode}${ isSysError(state.controls.exitCode) ? ': ${ERROR_MESSAGES[state.controls.exitCode]}' : "" }'` _(pages/vm.tsx:73)_
- [ ] `vm-7b0dac` `"Reset"` _(pages/vm.tsx:99)_
- [ ] `vm-9facfd` `"Reset"` _(pages/vm.tsx:119)_

## Jack Compiler (`compiler`)

### Verhalten

- [ ] `compiler-f738c4` Jack Compiler: eine Registerkarte je Datei, Fehler schon beim Tippen, Compile schreibt .vm-Dateien neben die Quellen _(stores/compiler.store.ts)_

### Bedienelement

- [ ] `compiler-433317` `<NameDialog> title={t'Create New File'} onExit={onCreateFile}` _(pages/compiler.tsx:160)_
- [ ] `compiler-5022e5` `<input> type="file" onChange={onLoad}` _(pages/compiler.tsx:175)_
- [ ] `compiler-bb8af0` `<Link> to={URLs["vm"].href}` _(pages/compiler.tsx:182)_
- [ ] `compiler-6caa67` `<Panel> „Source 📂 + Compile Run“` _(pages/compiler.tsx:188)_
- [ ] `compiler-d5f6b7` `<button> „📂“ data-tooltip={t'Open a folder containing Jack file(s)'} onClick={uploadFiles}` _(pages/compiler.tsx:196)_
- [ ] `compiler-f7f8e1` `<button> „+“ data-tooltip={t'Create a new file in the currently opened fold… onClick={createFile}` _(pages/compiler.tsx:205)_
- [ ] `compiler-70cc7b` `<button> „Compile“ data-tooltip={'Compile all the opened Jack files'} onClick={compileFiles} disabled={!state.isValid}` _(pages/compiler.tsx:214)_
- [ ] `compiler-1fd0df` `<button> „Run“ disabled={!state.isCompiled} data-tooltip={t'Load the compiled code into the VM emulator'} onClick={runInVm}` _(pages/compiler.tsx:224)_
- [ ] `compiler-565daa` `<TabList>` _(pages/compiler.tsx:237)_
- [ ] `compiler-dcf1d6` `<Tab> title={'${file}.jack'} onSelect={() => onSelect(file)}` _(pages/compiler.tsx:239)_
- [ ] `compiler-83a161` `<Editor> value={state.files[file]} onChange={(source: string) => { actions.writeFile(file, so… disabled={!editable}` _(pages/compiler.tsx:249)_
- [ ] `compiler-f5a445` `<dialog>` _(pages/compiler.tsx:289)_
- [ ] `compiler-bd91ad` `<a> href="#root" onClick={(e) => { e.preventDefault(); onExit(); dialog.cl…` _(pages/compiler.tsx:293)_
- [ ] `compiler-6948b7` `<input> value={value} onChange={(e) => setValue(e.target.value)}` _(pages/compiler.tsx:305)_
- [ ] `compiler-b5e0ef` `<button> disabled={!isValid(value ?? "")} onClick={() => { dialog.close(); setValue(""); onExit(val…` _(pages/compiler.tsx:311)_

### Anzeige

- [ ] `compiler-0bab36` „Source“ _(pages/compiler.tsx:193)_
- [ ] `compiler-1d937d` „.jack“ _(pages/compiler.tsx:309)_

### Aktion

- [ ] `compiler-02220d` `loadProject()` _(stores/compiler.store.ts:125)_
- [ ] `compiler-3a5ccd` `loadFiles()` _(stores/compiler.store.ts:140)_
- [ ] `compiler-c16b7d` `writeFile()` _(stores/compiler.store.ts:150)_
- [ ] `compiler-2fa3a0` `reset()` _(stores/compiler.store.ts:165)_
- [ ] `compiler-6dcdf4` `compile()` _(stores/compiler.store.ts:172)_

### Meldung

- [ ] `compiler-d220a9` `current.valid ? "" : (current.error?.message ?? "")` _(pages/compiler.tsx:40)_
- [ ] `compiler-1f7aa5` `"No .jack files in the selected folder"` _(pages/compiler.tsx:74)_
- [ ] `compiler-ee49d6` `"Compiled successfully"` _(pages/compiler.tsx:118)_
- [ ] `compiler-3c4429` `"No project folder loaded"` _(pages/compiler.tsx:145)_

## Bitmap Editor (`bitmap`)

### Verhalten

- [ ] `bitmap-0df5d5` Bitmap: Zeichnen und Radieren durch Ziehen, Code entsteht live, Zeichnung und Einstellungen bleiben erhalten _(pages/bitmap.tsx)_

### Bedienelement

- [ ] `bitmap-5ce3ae` `<div> onMouseUp={stopDraw} onMouseLeave={stopDraw}` _(pages/bitmap.tsx:701)_
- [ ] `bitmap-c5934e` `<Panel> „Canvas Size: x Pixel size: Resize Reset“` _(pages/bitmap.tsx:707)_
- [ ] `bitmap-2df8e2` `<label> „Canvas Size:“` _(pages/bitmap.tsx:711)_
- [ ] `bitmap-2d720a` `<input> type="text" placeholder={t'width'}` _(pages/bitmap.tsx:714)_
- [ ] `bitmap-eca729` `<input> type="text" placeholder={t'height'}` _(pages/bitmap.tsx:723)_
- [ ] `bitmap-046c91` `<label> „Pixel size:“` _(pages/bitmap.tsx:731)_
- [ ] `bitmap-d6167c` `<input> type="text" placeholder={t'px'}` _(pages/bitmap.tsx:734)_
- [ ] `bitmap-8d2a85` `<button> „Resize“ onClick={handleResize} title={t'Resize Canvas Preserving Upper-left Contents'}` _(pages/bitmap.tsx:742)_
- [ ] `bitmap-e5b8a3` `<button> „Reset“ onClick={handleReset} title={t'Reset Canvas Size, Settings, and Clear Content…` _(pages/bitmap.tsx:748)_
- [ ] `bitmap-1674d6` `<table> onMouseLeave={stopDraw}` _(pages/bitmap.tsx:758)_
- [ ] `bitmap-30248d` `<td> onMouseDown={() => startDraw(i, j)} onMouseOver={() => moveDraw(i, j)}` _(pages/bitmap.tsx:786)_
- [ ] `bitmap-ef0cf6` `<Panel> „Generated Jack Code Generated Hack Assembly“` _(pages/bitmap.tsx:804)_
- [ ] `bitmap-f525dd` `<button> „Generated Jack Code“ onClick={() => setCodeMode("jack")}` _(pages/bitmap.tsx:808)_
- [ ] `bitmap-b87c5f` `<button> „Generated Hack Assembly“ onClick={() => setCodeMode("hack")}` _(pages/bitmap.tsx:814)_
- [ ] `bitmap-0f40a4` `<textarea> value={generatedCode}` _(pages/bitmap.tsx:823)_
- [ ] `bitmap-772500` `<input> type="file" accept=".bmp, .png, image/bmp, image/png" onChange={handleFileSelect}` _(pages/bitmap.tsx:830)_
- [ ] `bitmap-d8ce4e` `<button> „Import Image“ onClick={() => fileInputRef.current?.click()} title={t'Import BMP (24-bit) or PNG (black and white) f…` _(pages/bitmap.tsx:837)_
- [ ] `bitmap-40d8ff` `<button> „Shift left <“ onClick={shiftLeft}` _(pages/bitmap.tsx:845)_
- [ ] `bitmap-fd6a62` `<button> „Shift right >“ onClick={shiftRight}` _(pages/bitmap.tsx:848)_
- [ ] `bitmap-63706d` `<button> „Shift up ^“ onClick={shiftUp}` _(pages/bitmap.tsx:851)_
- [ ] `bitmap-8bd418` `<button> „Shift down v“ onClick={shiftDown}` _(pages/bitmap.tsx:854)_
- [ ] `bitmap-95e20f` `<button> „Clear Shifting“ onClick={clearShifting}` _(pages/bitmap.tsx:857)_
- [ ] `bitmap-42035b` `<button> „Rotate right“ onClick={rotateBitmapRight} disabled={width !== height}` _(pages/bitmap.tsx:865)_
- [ ] `bitmap-4e58bf` `<button> „Flip horizontally“ onClick={mirrorBitmap}` _(pages/bitmap.tsx:868)_
- [ ] `bitmap-e99506` `<button> „Invert“ onClick={invertBitmap}` _(pages/bitmap.tsx:871)_
- [ ] `bitmap-5f9e1b` `<input> „Inverted Mode“ type="checkbox" checked={invertMode} onChange={(e) => setInvertMode(e.target.checked)}` _(pages/bitmap.tsx:878)_
- [ ] `bitmap-1a6e86` `<input> „Pause Code Generation“ type="checkbox" checked={pauseCode} onChange={(e) => setPauseCode(e.target.checked)}` _(pages/bitmap.tsx:891)_
- [ ] `bitmap-600390` `<input> „Comments On“ type="checkbox" checked={comments} onChange={(e) => setComments(e.target.checked)}` _(pages/bitmap.tsx:899)_
- [ ] `bitmap-af07cf` `<input> „Obvious Word Edges“ type="checkbox" checked={obviousStyling} onChange={(e) => setObviousStyling(e.target.checked)}` _(pages/bitmap.tsx:907)_
- [ ] `bitmap-ff7117` `<input> „Fit to drawing“ type="radio" name="marginType" checked={marginType === "fitToDrawing"} onChange={() => setMarginType("fitToDrawing")}` _(pages/bitmap.tsx:921)_
- [ ] `bitmap-100371` `<input> „Rectangular“ type="radio" name="marginType" checked={marginType === "rectangular"} onChange={() => setMarginType("rectangular")}` _(pages/bitmap.tsx:930)_
- [ ] `bitmap-a16708` `<input> „Full Canvas“ type="radio" name="marginType" checked={marginType === "fullCanvas"} onChange={() => setMarginType("fullCanvas")}` _(pages/bitmap.tsx:939)_
- [ ] `bitmap-4a8626` `<label> „# horizontal shifts per animation frame:“` _(pages/bitmap.tsx:951)_
- [ ] `bitmap-6d78e8` `<input> type="text" onChange={handleMarginFramesChange}` _(pages/bitmap.tsx:954)_
- [ ] `bitmap-a385d5` `<input> „Top Left“ type="radio" name="baseRowFrom" checked={baseTopLeft} onChange={() => setBaseTopLeft(true)}` _(pages/bitmap.tsx:973)_
- [ ] `bitmap-4aa1db` `<input> „Bottom Left“ type="radio" name="baseRowFrom" checked={!baseTopLeft} onChange={() => setBaseTopLeft(false)}` _(pages/bitmap.tsx:982)_

### Anzeige

- [ ] `bitmap-0e8287` „Base address:“ _(pages/bitmap.tsx:969)_

### Gespeichert

- [ ] `bitmap-88d055` `getItem bitmap_editor_state` _(pages/bitmap.tsx:53)_
- [ ] `bitmap-8c172e` `getItem bitmap_editor_grid` _(pages/bitmap.tsx:69)_
- [ ] `bitmap-e5f224` `setItem bitmap_editor_state` _(pages/bitmap.tsx:132)_
- [ ] `bitmap-486859` `setItem bitmap_editor_grid` _(pages/bitmap.tsx:146)_

## Converter Tool (`util`)

### Verhalten

- [ ] `util-bbf5c9` Converter: alle fünf Darstellungen (binär, dezimal, unsigned, hex, Hack-ASM) folgen jeder Eingabe _(pages/util.tsx)_

### Bedienelement

- [ ] `util-16f34d` `<input> type="text" value={ selected ? rawValue : props.value !== undefined… onChange={onChange} onFocus={() => { setSelected(true); setRawValue(props.val… onBlur={() => setSelected(false)}` _(pages/util.tsx:71)_
- [ ] `util-f4ddee` `<label> „Binary“` _(pages/util.tsx:105)_
- [ ] `util-1c60c2` `<FormattedInput> value={value}` _(pages/util.tsx:110)_
- [ ] `util-14e013` `<label> „Decimal“` _(pages/util.tsx:121)_
- [ ] `util-69b1aa` `<FormattedInput> value={value}` _(pages/util.tsx:126)_
- [ ] `util-ef20a9` `<label> „Unsigned“` _(pages/util.tsx:137)_
- [ ] `util-ea171b` `<FormattedInput> value={value}` _(pages/util.tsx:142)_
- [ ] `util-a9f6ae` `<label> „Hex“` _(pages/util.tsx:153)_
- [ ] `util-a26356` `<FormattedInput> value={value}` _(pages/util.tsx:158)_
- [ ] `util-f2b565` `<label> „HACK ASM“` _(pages/util.tsx:169)_
- [ ] `util-e5f728` `<FormattedInput> value={value}` _(pages/util.tsx:172)_

### Anzeige

- [ ] `util-19154a` „Convert Hack Number Types“ _(pages/util.tsx:99)_

## About und Startseite (`about`)

### Bedienelement

- [ ] `about-39b79c` `<Markdown>` _(pages/about.tsx:18)_
- [ ] `about-2b1ea3` `<ReactMarkdown>` _(shell/markdown.tsx:13)_

### Anzeige

- [ ] `about-834995` „Version“ _(pages/about.tsx:21)_

## Einstellungen (`einstellungen`)

### Verhalten

- [ ] `einstellungen-47074e` Thema „System“ folgt Hell/Dunkel des Geräts; Sprache folgt dem Gerät _(App.tsx)_
- [ ] `einstellungen-738041` „Reset browser storage files“ leert auch die Einstellungen und setzt auf Projekt 1, Not _(shell/settings.tsx)_

### Bedienelement

- [ ] `einstellungen-701212` `<dialog>` _(shell/settings.tsx:102)_
- [ ] `einstellungen-8d2fde` `<button> „Ok“ onClick={async () => { await requestPermission(); loadFs(…` _(shell/settings.tsx:109)_
- [ ] `einstellungen-177c7b` `<button> „Cancel“ onClick={() => { permissionPrompt.close(); }}` _(shell/settings.tsx:119)_
- [ ] `einstellungen-d2ff8d` `<dialog>` _(shell/settings.tsx:134)_
- [ ] `einstellungen-306ec3` `<button> „Reset“ onClick={async () => { await resetFiles(); resetWarning.c…` _(shell/settings.tsx:143)_
- [ ] `einstellungen-9c54d6` `<button> „Cancel“ onClick={() => { resetWarning.close(); }}` _(shell/settings.tsx:153)_
- [ ] `einstellungen-2530ad` `<dialog> „Your files were reset“` _(shell/settings.tsx:168)_
- [ ] `einstellungen-993b07` `<button> „Ok“ onClick={resetConfirm.close}` _(shell/settings.tsx:174)_
- [ ] `einstellungen-02f507` `<dialog> „Incomplete Setup“` _(shell/settings.tsx:193)_
- [ ] `einstellungen-df7d79` `<button> „Select Folder“ onClick={() => { closeWarning.close(); // Optionally trig…` _(shell/settings.tsx:205)_
- [ ] `einstellungen-88d235` `<button> „Use Browser Storage“ onClick={() => { setStorageMode("browser"); closeWarning.…` _(shell/settings.tsx:215)_
- [ ] `einstellungen-a21fce` `<dialog> „Settings“` _(shell/settings.tsx:233)_
- [ ] `einstellungen-f39c81` `<a> href="#root" onClick={(e) => { e.preventDefault(); handleClose(); }}` _(shell/settings.tsx:239)_
- [ ] `einstellungen-a3e8c0` `<a> „File System User Guide“ href="#" onClick={(e) => { e.preventDefault(); window.open( import…` _(shell/settings.tsx:254)_
- [ ] `einstellungen-d1753a` `<input> „Use browser storage“ type="radio" name="storage-mode" checked={storageMode === "browser"} onChange={async () => { setStorageMode("browser"); if (loc…` _(shell/settings.tsx:274)_
- [ ] `einstellungen-37bb4e` `<input> „Use Desktop Storage“ type="radio" name="storage-mode" checked={storageMode === "pc"} onChange={() => { setStorageMode("pc"); // Do NOT trigger …` _(shell/settings.tsx:298)_
- [ ] `einstellungen-3b0758` `<button> „Change folder Select Projects Folder“ disabled={upgrading} onClick={async () => { // Check if we are already in PC m… data-tooltip={t'Select the folder where the projects are store…` _(shell/settings.tsx:360)_
- [ ] `einstellungen-626fbd` `<button> „Download the projects folder“ onClick={() => window.open( "https://drive.google.com/ope… data-tooltip={t'Download (one time) before using PC Storage'}` _(shell/settings.tsx:397)_
- [ ] `einstellungen-0bd596` `<input> „Use Monaco Editor“ type="checkbox" name="switch" role="switch" checked={monaco.wants} disabled={!monaco.canUse} onChange={(e) => monaco.toggle(e.target.checked)}` _(shell/settings.tsx:419)_
- [ ] `einstellungen-f0d724` `<input> „Light“ type="radio" name="theme" value="light" checked={theme === "light"} onChange={() => setTheme("light")}` _(shell/settings.tsx:438)_
- [ ] `einstellungen-a277ae` `<input> „Dark“ type="radio" name="theme" value="dark" checked={theme === "dark"} onChange={() => setTheme("dark")}` _(shell/settings.tsx:448)_
- [ ] `einstellungen-47bf07` `<input> „System“ type="radio" name="theme" value="system" checked={theme === "system"} onChange={() => setTheme("system")}` _(shell/settings.tsx:458)_
- [ ] `einstellungen-6b29ce` `<button> „Reset browser storage files“ onClick={async () => { resetWarning.open(); }}` _(shell/settings.tsx:485)_
- [ ] `einstellungen-7b6f41` `<a> „nand2tetris.org (course website)“ href="https://nand2tetris.org"` _(shell/settings.tsx:501)_
- [ ] `einstellungen-245a2e` `<a> „nand2tetris/web-IDE on Github (open source)“ href="https://github.com/davidsouther/nand2tetris"` _(shell/settings.tsx:510)_

### Anzeige

- [ ] `einstellungen-349519` „Your files were reset“ _(shell/settings.tsx:171)_
- [ ] `einstellungen-f2ba18` „Incomplete Setup“ _(shell/settings.tsx:196)_
- [ ] `einstellungen-32a40d` „You chose use pc storage but didn't select a folder in your PC“ _(shell/settings.tsx:200)_
- [ ] `einstellungen-02fa48` „Settings“ _(shell/settings.tsx:237)_
- [ ] `einstellungen-aab72d` „Project files“ _(shell/settings.tsx:252)_
- [ ] `einstellungen-c1abbd` „Works on Chrome, Edge, Opera, and other Chromium-based browsers“ _(shell/settings.tsx:319)_
- [ ] `einstellungen-23f310` „Projects folder location (on your PC)“ _(shell/settings.tsx:342)_
- [ ] `einstellungen-94d867` „Not selected“ _(shell/settings.tsx:356)_
- [ ] `einstellungen-93c7c9` „Editor“ _(shell/settings.tsx:415)_
- [ ] `einstellungen-343964` „Theme“ _(shell/settings.tsx:433)_
- [ ] `einstellungen-14d2e6` „Browser Storage Reset“ _(shell/settings.tsx:482)_
- [ ] `einstellungen-af94a9` „References“ _(shell/settings.tsx:497)_

### Meldung

- [ ] `einstellungen-fd9847` `t'Failed to load local file system.'` _(shell/settings.tsx:56)_

### Gespeichert

- [ ] `einstellungen-3766f3` `getItem /theme` _(App.context.ts:15)_
- [ ] `einstellungen-a0b436` `setItem /theme` _(App.context.ts:20)_
- [ ] `einstellungen-66b2cd` `fs.writeFile /locale` _(shell/settings.tsx:72)_

## Dateien und Speicher (`dateien`)

### Verhalten

- [ ] `dateien-793ac3` Nach einer neuen Kursdatei-Version werden betroffene Dateien bzw. Tests beim Start erneuert, fehlende Dateien neu angelegt _(versions.ts)_

### Bedienelement

- [ ] `dateien-327f8e` `<button> onClick={onClickCB}` _(shell/file_select.tsx:114)_
- [ ] `dateien-3ab120` `<dialog> „Choose file close“` _(shell/file_select.tsx:255)_
- [ ] `dateien-f63055` `<input> type="file" onChange={onLoadLocal}` _(shell/file_select.tsx:256)_
- [ ] `dateien-fe8059` `<a> „close“ href="#root" onClick={(e) => { e.preventDefault(); filePicker.close();…` _(shell/file_select.tsx:268)_
- [ ] `dateien-1f43d1` `<FileEntry> onClick={() => select(file.name, file.isDirectory())} onDoubleClick={() => { if (file.isDirectory()) { cd(file.name);… disabled={ !(file.name == "..") && file.name.includes(".")…` _(shell/file_select.tsx:287)_
- [ ] `dateien-82c989` `<button> „Select“ disabled={ !chosen || chosen.path == ".." || (filePicker.s… onClick={confirm}` _(shell/file_select.tsx:308)_
- [ ] `dateien-2e15f2` `<button> „Select local file“ onClick={loadLocal}` _(shell/file_select.tsx:322)_
- [ ] `dateien-44953d` `<button> „Download“ onClick={downloadFolder} data-tooltip={t'Download all files in this folder into a zip'} disabled={chosen.path == "" || chosen.path.includes(".")}` _(shell/file_select.tsx:327)_

### Anzeige

- [ ] `dateien-a6c781` „Choose file“ _(shell/file_select.tsx:266)_

### Meldung

- [ ] `dateien-51c94c` `{ message: "Permission denied. Please allow access to your file system.", severity: "ERROR", }` _(stores/base.context.ts:105)_

### Gespeichert

- [ ] `dateien-57f2c6` `getItem version` _(versions.ts:8)_
- [ ] `dateien-5fa83d` `setItem version` _(versions.ts:12)_

## Editor und Sprachen (`editor`)

### Verhalten

- [ ] `editor-a50cef` Editor: Syntaxfarben für HDL, ASM, VM, Jack, TST, CMP _(languages/)_
- [x] `editor-7f7cc3` Editor: Vervollständigung und Bauteil-Schnipsel, auch für eigene Chips _(languages/loader.js, hdl.ts)_ ⇒ HDL-Editor der Werkbank: Liste über der Tastaturzeile (Chips im `PARTS:`-Block nach `allowedParts` mit Signatur und Sprungmarken auf die Pins, Pins des Chips nach `Name(`, rechts vom `=` nur eigene Namen), Bauteil-Blatt mit Suche und Pins, eigene Chips über `HdlSignatures` (`shell/vervollstaendigung.ts`); `vervollstaendigung.test.ts`, E2E „Editor Vervollständigung“
- [ ] `editor-931a5f` Editor: Suchen/Ersetzen, Rückgängig/Wiederholen, Zeilennummern (Monaco-Bordmittel)
- [x] `editor-167f12` Parse-Fehler wird mit Stelle im Editor markiert und als Fehlertext angezeigt _(shell/editor.tsx, Monaco.tsx)_ ⇒ Fehler erst nach 500 ms Ruhe (`fehler_ruhe.ts`), Stelle auf dem fehlenden oder falschen Token (`fehlertexte.ts` `stelle`), Wellenlinie leise beim Tippen, danach Zeile, Randnotiz und Statuszeile, ein Fehler im Kopfkommentar klappt ihn auf; `fehler_ruhe.test.ts`, `fehlertexte.test.ts`, E2E „Editor ruhig“, „Hervorhebung der Fehlerzeile“

### Bedienelement

- [ ] `editor-a91e6b` `<MonacoEditor> value={value} onChange={onValueChange} onMount={onMount}` _(shell/Monaco.tsx:271)_
- [ ] `editor-a428f8` `<details>` _(shell/editor.tsx:18)_
- [ ] `editor-e7dc5b` `<summary> „Parse Error“ role="button"` _(shell/editor.tsx:19)_
- [ ] `editor-fc83f4` `<textarea> data-testid={'editor-${language}'} disabled={disabled} value={text} onChange={(e) => { const value = e.target?.value; setText(…` _(shell/editor.tsx:44)_
- [ ] `editor-71399b` `<Monaco> value={value} onChange={onChange} onCursorPositionChange={onCursorPositionChange} disabled={disabled}` _(shell/editor.tsx:108)_
- [ ] `editor-f3b66d` `<Textarea> value={value} onChange={onChange} disabled={disabled}` _(shell/editor.tsx:126)_
- [ ] `editor-60cb9a` `<ErrorPanel>` _(shell/editor.tsx:132)_

## Test-Panel und Laufleiste (`test`)

### Verhalten

- [ ] `test-45fbd8` Testlauf hebt den aktuellen Befehl im Testskript hervor _(shell/test_panel.tsx)_
- [ ] `test-95ec01` Diff-Tabelle färbt richtige und falsche Zeilen und Zellen und zählt die Vergleichsfehler _(shell/test_panel.tsx)_

### Bedienelement

- [ ] `test-9e3e4e` `<details>` _(difftable.tsx:23)_
- [ ] `test-3bdc66` `<summary> „Failed to parse output“` _(difftable.tsx:24)_
- [ ] `test-bdd788` `<details>` _(difftable.tsx:35)_
- [ ] `test-d01562` `<summary> „Failed to parse compare“` _(difftable.tsx:36)_
- [ ] `test-e3af80` `<DiffCell>` _(difftable.tsx:85)_
- [ ] `test-263bfa` `<button> „➡️“ disabled={props.disabled} onClick={() => runner.actions.frame()} data-tooltip={props.overrideTooltips?.step ?? 'Step'}` _(runbar.tsx:72)_
- [ ] `test-c70c9c` `<button> „⏸ ️⏩“ disabled={props.disabled} onClick={() => runner.state.running ? runner.actions.stop… data-tooltip={ runner.state.running ? (props.overrideTooltips?…` _(runbar.tsx:82)_
- [ ] `test-9615e7` `<button> „⏮“ onClick={() => { if (runner.state.running) { runner.actio… data-tooltip={props.overrideTooltips?.reset ?? 'Reset'}` _(runbar.tsx:101)_
- [ ] `test-0e5a67` `<span> data-testid="test-step-count"` _(runbar.tsx:123)_
- [ ] `test-ad83b9` `<span> data-testid="test-output-count"` _(runbar.tsx:126)_
- [ ] `test-03ac6c` `<input> type="range" min={0} max={4} step={1} value={speedValue} disabled={runner.state.running} onChange={onChange} data-tooltip={"Execution speed"}` _(runbar.tsx:140)_
- [ ] `test-776d91` `<details>` _(shell/panel.tsx:35)_
- [ ] `test-489981` `<summary>` _(shell/panel.tsx:40)_
- [ ] `test-7f2b79` `<input> type="radio" name={props.parent} value={tab} checked={props.checked} onChange={(e) => e.target.checked == true && props.onSelec…` _(shell/tabs.tsx:30)_
- [ ] `test-a5d1e4` `Dateiauswahl { suffix: [".tst", ".cmp"], }` _(shell/test_panel.tsx:126)_
- [ ] `test-d2a6d2` `<dialog> „Warning“` _(shell/test_panel.tsx:166)_
- [ ] `test-dfb625` `<input> type="checkbox" checked={skipWarning} onChange={(e) => { setSkipWarning(e.target.checked); }}` _(shell/test_panel.tsx:180)_
- [ ] `test-478e4d` `<button> „Ok“ onClick={() => { if (skipWarning) { localStorage.setItem(…` _(shell/test_panel.tsx:194)_
- [ ] `test-09ddb5` `<Panel> „Test : Default :“` _(shell/test_panel.tsx:210)_
- [ ] `test-e5607e` `<Runbar> disabled={disabled} overrideTooltips={overrideTooltips} onSpeedChange={onSpeedChange}` _(shell/test_panel.tsx:221)_
- [ ] `test-e9c6e6` `<button> „Clear“ onClick={clear}` _(shell/test_panel.tsx:226)_
- [ ] `test-d57052` `<button> „📂“ onClick={loadTest} data-tooltip={t'Load a test script'}` _(shell/test_panel.tsx:231)_
- [ ] `test-d26a51` `<TabList>` _(shell/test_panel.tsx:254)_
- [ ] `test-3e82a5` `<Tab> title={t'Test Script'} onSelect={() => setSelectedTestTab("tst")}` _(shell/test_panel.tsx:255)_
- [ ] `test-c0e8ed` `<Editor> value={tst} onChange={onChange} disabled={true}` _(shell/test_panel.tsx:256)_
- [ ] `test-4c8f22` `<Tab> title={t'Compare File'} onSelect={() => setSelectedTestTab("cmp")}` _(shell/test_panel.tsx:266)_
- [ ] `test-ea4c82` `<Editor> value={cmp} onChange={setCmp} disabled={true}` _(shell/test_panel.tsx:267)_
- [ ] `test-7766a0` `<Tab> title={t'Output File'} onSelect={() => setSelectedTestTab("out")}` _(shell/test_panel.tsx:277)_
- [ ] `test-8afd5a` `<Editor> value={out} onChange={() => { return; }} disabled={true}` _(shell/test_panel.tsx:283)_
- [ ] `test-30f4e1` `<Tab> title={t'Diff Table'} onSelect={() => setSelectedTestTab("diff")}` _(shell/test_panel.tsx:294)_
- [ ] `test-af0734` `<Editor> value={diffDisplay?.text ?? ""} onChange={() => { return; }} disabled={true}` _(shell/test_panel.tsx:309)_

### Anzeige

- [ ] `test-d195eb` „failure“ _(difftable.tsx:71)_
- [ ] `test-988eaa` „Execute test script to compare output.“ _(difftable.tsx:92)_
- [ ] `test-aae9ef` „Steps:“ _(runbar.tsx:123)_
- [ ] `test-1f71ca` „Outputs:“ _(runbar.tsx:126)_
- [ ] `test-d2f7bb` „Slow“ _(runbar.tsx:139)_
- [ ] `test-c3375f` „Fast“ _(runbar.tsx:152)_
- [ ] `test-ddcab2` „Warning“ _(shell/test_panel.tsx:169)_
- [ ] `test-d2132d` „The test script can be edited during this IDE session. In the next session, the original script wil…“ _(shell/test_panel.tsx:173)_
- [ ] `test-053143` „Do not show this again“ _(shell/test_panel.tsx:188)_
- [ ] `test-862f02` „Test“ _(shell/test_panel.tsx:215)_
- [ ] `test-d5d630` „Execute test script to generate output.“ _(shell/test_panel.tsx:280)_
- [ ] `test-16aa26` „Execute test script to compare output.“ _(shell/test_panel.tsx:297)_

### Meldung

- [ ] `test-7cbd36` `'Failed to load test'` _(shell/test_panel.tsx:132)_

### Ereignis

- [ ] `test-4323c4` `window.addEventListener("keydown")` _(runbar.tsx:59)_
- [ ] `test-303f19` `window.addEventListener("keyup")` _(runbar.tsx:60)_

### Gespeichert

- [ ] `test-b1dfd0` `setItem skipTestEditWarning` _(shell/test_panel.tsx:197)_

## Speicher, Register, Bildschirm, Tastatur (`anzeigen`)

### Verhalten

- [ ] `anzeigen-b1546c` Speicheransichten: Zellen direkt editierbar, Format je Speicher umschaltbar (bin, dec, hex, bei ROM/RAM auch asm), aktuelle Adresse hervorgehoben _(chips/memory.tsx)_
- [ ] `anzeigen-a6a6a5` Aktivierte Hack-Tastatur nimmt echte Tasten samt Pfeil- und Sondertasten an _(chips/keyboard.tsx)_

### Bedienelement

- [ ] `anzeigen-84c9d9` `<button> „Disable Enable Keyboard“ onClick={toggleEnabled}` _(chips/keyboard.tsx:139)_
- [ ] `anzeigen-2fe335` `<RegisterComponent> name="Char code"` _(chips/keyboard.tsx:150)_
- [ ] `anzeigen-3d798c` `<MemoryCell> value={format(v)} onChange={onChange} onFocus={onFocus}` _(chips/memory.tsx:76)_
- [ ] `anzeigen-673b7f` `<InlineEdit> value={value} onChange={(newValue: string) => onChange(index, newValue, … onFocus={() => onFocus(index)}` _(chips/memory.tsx:160)_
- [ ] `anzeigen-b29dd6` `<button> „📂“ onClick={doLoad} data-tooltip={loadTooltip?.value ?? "Load file"}` _(chips/memory.tsx:311)_
- [ ] `anzeigen-c36db9` `<button> „🆑“ onClick={clear} data-tooltip={"Clear"}` _(chips/memory.tsx:321)_
- [ ] `anzeigen-840406` `<input> placeholder="Addr" value={jmp} onKeyDown={({ key }) => key === "Enter" && jumpTo()} onChange={({ target: { value } }) => setJmp(value)}` _(chips/memory.tsx:330)_
- [ ] `anzeigen-34aaf7` `<button> „⤵️“ onClick={jumpTo} data-tooltip={"Scroll to address"}` _(chips/memory.tsx:337)_
- [ ] `anzeigen-e4b35b` `<select> value={fmt} onChange={(e) => doSetFormat(e.target.value)}` _(chips/memory.tsx:346)_
- [ ] `anzeigen-fb78da` `<MemoryBlock> onChange={doUpdate} onFocus={(i) => setHighlighted(i)}` _(chips/memory.tsx:356)_
- [ ] `anzeigen-4b807a` `<button> „x0“ onClick={() => onScaleCB(0)}` _(chips/screen.tsx:103)_
- [ ] `anzeigen-b7c9c3` `<button> „x1“ onClick={() => onScaleCB(1)}` _(chips/screen.tsx:109)_
- [ ] `anzeigen-2efc33` `<button> „x2“ onClick={() => onScaleCB(2)}` _(chips/screen.tsx:115)_
- [ ] `anzeigen-bbe1d6` `<canvas>` _(chips/screen.tsx:139)_
- [ ] `anzeigen-30b45d` `<div> onClick={() => { setMode(Mode.EDIT); }}` _(inline_edit.tsx:30)_
- [ ] `anzeigen-7c4c7d` `<input> onFocus={props.onFocus} onBlur={({ target }) => doChange(target)} onKeyPress={({ key, target }) => { if (key === "Enter") { do… type="text"` _(inline_edit.tsx:58)_
- [ ] `anzeigen-7f5779` `<TableRow> value={entry.value} onClick={() => onClick?.(entry.name, entry.value)}` _(table.tsx:17)_
- [ ] `anzeigen-b16c77` `<div> onClick={onClick}` _(table.tsx:41)_
- [ ] `anzeigen-e74b30` `<div> onScroll={(e) => dispatchScroll((e.target as HTMLDivElemen…` _(virtual_scroll.tsx:199)_
- [ ] `anzeigen-a23a30` `<span> onClick={() => { setMode(Mode.EDIT); }}` _(pico/inline_edit.tsx:28)_
- [ ] `anzeigen-91318f` `<input> onBlur={({ target }) => doChange(target)} onKeyPress={({ key, target }) => { if (key === "Enter") { do… type="text"` _(pico/inline_edit.tsx:53)_

### Anzeige

- [ ] `anzeigen-eba24b` „ALU“ _(chips/alu.tsx:21)_
- [ ] `anzeigen-ecf661` „Key:“ _(chips/keyboard.tsx:148)_
- [ ] `anzeigen-2d4a3f` „Screen“ _(chips/screen.tsx:100)_

### Meldung

- [ ] `anzeigen-6c960a` `LOADING` _(chips/memory.tsx:240)_
- [ ] `anzeigen-fb8513` `{ message: 'Error loading memory: ${(e as Error).message}', severity: "ERROR", }` _(chips/memory.tsx:261)_

### Ereignis

- [ ] `anzeigen-1d5da0` `window.addEventListener("keydown")` _(chips/keyboard.tsx:127)_
- [ ] `anzeigen-a50cfd` `window.addEventListener("keyup")` _(chips/keyboard.tsx:128)_

## Kopfzeile, Fußzeile, Meldungen, Offline (`rahmen`)

### Verhalten

- [ ] `rahmen-ccf5d6` Zuletzt benutztes Werkzeug öffnet beim Start wieder; jede Seite ist per URL erreichbar _(pages/redirect.tsx, urls.tsx)_
- [ ] `rahmen-0d4a97` Jedes Symbol hat eine Beschriftung (Tooltip) _(shell/Tooltip.tsx)_
- [ ] `rahmen-212456` Benutzbar ohne Netz _(service-worker.ts)_

### Bedienelement

- [ ] `rahmen-c64c94` `<RenderError>` _(ErrorBoundary.tsx:55)_
- [ ] `rahmen-6d3868` `<Navigate> to={route}` _(pages/redirect.tsx:15)_
- [ ] `rahmen-528f0a` `<StatusLine>` _(shell/footer.tsx:6)_
- [ ] `rahmen-384dd7` `Menüeintrag headerButtonFromURL(URLs["chip"], "memory")` _(shell/header.tsx:69)_
- [ ] `rahmen-2b62cb` `Menüeintrag headerButtonFromURL(URLs["cpu"], "developer_board")` _(shell/header.tsx:70)_
- [ ] `rahmen-5d2068` `Menüeintrag headerButtonFromURL(URLs["asm"], "list_alt")` _(shell/header.tsx:71)_
- [ ] `rahmen-db9666` `Menüeintrag headerButtonFromURL(URLs["vm"], "computer")` _(shell/header.tsx:72)_
- [ ] `rahmen-c9101f` `Menüeintrag headerButtonFromURL(URLs["compiler"], "code")` _(shell/header.tsx:76)_
- [ ] `rahmen-3e8024` `Menüeintrag headerButtonFromURL(URLs["bitmap"], "grid_on")` _(shell/header.tsx:77)_
- [ ] `rahmen-b9e181` `Menüeintrag headerButtonFromURL(URLs["util"], "function", "Converter Tool")` _(shell/header.tsx:78)_
- [ ] `rahmen-e6534e` `Menüeintrag „Bug Report“` _(shell/header.tsx:87)_
- [ ] `rahmen-94aae2` `Menüeintrag „Settings“` _(shell/header.tsx:94)_
- [ ] `rahmen-c2f96f` `Menüeintrag headerButtonFromURL(URLs["about"], "info", "About")` _(shell/header.tsx:96)_
- [ ] `rahmen-727944` `<a> „NAND2Tetris“ href="https://nand2tetris.org"` _(shell/header.tsx:120)_
- [ ] `rahmen-5c0b1b` `<li> data-tooltip={tooltip} onClick={() => { setTool(tool); setStatus(""); if (onClic…` _(shell/header.tsx:136)_
- [ ] `rahmen-31b1ca` `<Link> to={href}` _(shell/header.tsx:159)_
- [ ] `rahmen-ae6c4f` `<a> href={href}` _(shell/header.tsx:165)_

### Anzeige

- [ ] `rahmen-717778` „Caused by“ _(ErrorBoundary.tsx:52)_
- [ ] `rahmen-50bc7a` „Unknown Error“ _(ErrorBoundary.tsx:63)_

### Meldung

- [ ] `rahmen-eaa318` `Guide not available for this tool` _(shell/header.tsx:55)_

### Ereignis

- [ ] `rahmen-55d38b` `element.addEventListener("mouseenter")` _(shell/Tooltip.tsx:214)_
- [ ] `rahmen-4e64d8` `element.addEventListener("mouseleave")` _(shell/Tooltip.tsx:215)_

### Gespeichert

- [ ] `rahmen-4904ae` `getItem LAST_ROUTE_KEY` _(pages/redirect.tsx:11)_
- [ ] `rahmen-4bfe02` `setItem LAST_ROUTE_KEY` _(shell/header.tsx:148)_

## Inhalte: Chips, Testprogramme, Beispiele (`inhalte`)

### Inhalt

- [ ] `inhalte-19b382` project_01/00_nand
- [ ] `inhalte-99c04c` project_01/01_not
- [ ] `inhalte-2199f1` project_01/02_and
- [ ] `inhalte-bdda7f` project_01/03_or
- [ ] `inhalte-9a260a` project_01/04_xor
- [ ] `inhalte-c26f57` project_01/05_mux
- [ ] `inhalte-c95c3a` project_01/06_dmux
- [ ] `inhalte-158229` project_01/07_not16
- [ ] `inhalte-731eb0` project_01/08_and16
- [ ] `inhalte-5e5877` project_01/09_or16
- [ ] `inhalte-14c88f` project_01/10_mux16
- [ ] `inhalte-9bf124` project_01/11_mux4way16
- [ ] `inhalte-a960f3` project_01/12_mux8way16
- [ ] `inhalte-bf75f4` project_01/13_dmux4way
- [ ] `inhalte-65baa3` project_01/14_dmux8way
- [ ] `inhalte-c1e65e` project_01/15_or8way
- [ ] `inhalte-a1b87e` project_02/01_half_adder
- [ ] `inhalte-4f9338` project_02/02_full_adder
- [ ] `inhalte-212e25` project_02/03_add16
- [ ] `inhalte-7e50ae` project_02/04_inc16
- [ ] `inhalte-47b8fc` project_02/05_alu_no_stat
- [ ] `inhalte-aac9af` project_02/06_alu
- [ ] `inhalte-c82dcb` project_02/06_alu_all
- [ ] `inhalte-ca74a0` project_03/00_dff
- [ ] `inhalte-a8dee0` project_03/01_bit
- [ ] `inhalte-1f64e6` project_03/02_register
- [ ] `inhalte-1bea32` project_03/03_pc
- [ ] `inhalte-07ad5e` project_03/04_ram8
- [ ] `inhalte-bf1107` project_03/05_ram64
- [ ] `inhalte-d1cd71` project_03/06_ram512
- [ ] `inhalte-c5cce1` project_03/07_ram4k
- [ ] `inhalte-5a5225` project_03/08_ram16k
- [ ] `inhalte-62b2a8` project_04/01_mult
- [ ] `inhalte-83ddc4` project_04/02_fill
- [ ] `inhalte-150cfe` project_05/01_memory
- [ ] `inhalte-28d578` project_05/02_cpu
- [ ] `inhalte-b7eeb8` project_05/03_computer
- [ ] `inhalte-f7dc6e` project_05/04_screen
- [ ] `inhalte-1e8307` project_05/05_keyboard
- [ ] `inhalte-2cb2cd` project_05/06_d_register
- [ ] `inhalte-2fd868` project_05/07_a_register
- [ ] `inhalte-2cefcb` project_05/08_rom32k
- [ ] `inhalte-cb7bdd` project_07/11_simple_add
- [ ] `inhalte-802ced` project_07/12_stack_test
- [ ] `inhalte-117076` project_07/21_basic_test
- [ ] `inhalte-2efa7d` project_07/22_pointer_test
- [ ] `inhalte-c58e71` project_07/23_static_test
- [ ] `inhalte-a65524` project_08/11_basic_loop
- [ ] `inhalte-4a4b8b` project_08/12_fibonacci_series
- [ ] `inhalte-568039` project_08/20_simple_function
- [ ] `inhalte-54e90f` project_08/21_nested_call
- [ ] `inhalte-93275c` project_08/22_fibonacci_element
- [ ] `inhalte-c1824b` project_08/23_statics_test
- [ ] `inhalte-afc23b` samples/Mult
- [ ] `inhalte-31cab0` samples/Mult
- [ ] `inhalte-810f87` samples/asm
- [ ] `inhalte-891f01` samples/hack
- [ ] `inhalte-91acc3` samples/hack/Fill
- [ ] `inhalte-262ff1` samples/hack/FillAlt1
- [ ] `inhalte-918e41` samples/hack/FillAlt2
- [ ] `inhalte-f4378c` samples/hack/Life
- [ ] `inhalte-3189e8` samples/hack/Life
- [ ] `inhalte-2138fd` samples/hack/Max
- [ ] `inhalte-462901` samples/hack/Max
- [ ] `inhalte-c7866a` samples/hack/Mult
- [ ] `inhalte-1495ba` samples/hack/Pong
- [ ] `inhalte-a8f055` samples/hack/zero
- [ ] `inhalte-0c571b` samples/project_06/01_add
- [ ] `inhalte-dff3b9` samples/project_06/02_max
- [ ] `inhalte-1010d0` samples/project_06/03_rect
- [ ] `inhalte-01a437` samples/project_06/04_pong
- [ ] `inhalte-cb64f7` samples/project_06/04_pong_asm
- [ ] `inhalte-862c3c` samples/project_06/05_fill
- [ ] `inhalte-d84283` samples/project_11/average
- [ ] `inhalte-abc63f` samples/project_11/complex_arrays
- [ ] `inhalte-f49ad0` samples/project_11/convert_to_bin
- [ ] `inhalte-828962` samples/project_11/pong/ball
- [ ] `inhalte-57a419` samples/project_11/pong/bat
- [ ] `inhalte-0929df` samples/project_11/pong/main
- [ ] `inhalte-dc87eb` samples/project_11/pong/pong_game
- [ ] `inhalte-d08de8` samples/project_11/seven
- [ ] `inhalte-927aa7` samples/project_11/square/main
- [ ] `inhalte-0f6d29` samples/project_11/square/square
- [ ] `inhalte-8cd07a` samples/project_11/square/square_game
- [ ] `inhalte-0c3b2c` samples/tst
- [ ] `inhalte-2d2849` samples/vm/fibonnaci
- [ ] `inhalte-200a2f` samples/vm/vm

