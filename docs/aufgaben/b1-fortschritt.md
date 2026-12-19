# B1 Fortschritt: Chip-Status, Bauplan, Serie, Abzeichen, Wochenrückblick

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 3, parallel zu A4 und B2. Hängt ab von A2.

## Ziel

Man sieht, was man schon gebaut hat, und spürt, wie der Computer Stück für Stück entsteht. Belohnt wird nur echte Arbeit: bestandene Tests, gebaute Chips, Arbeit an einem Tag. Wer eine Pause macht, wird nicht bestraft.

## Gestaltung

- **Status pro Datei**: `offen` (nie getestet), `rot` (letzter vollständiger Testlauf mit Abweichungen), `grün` (letzter vollständiger Testlauf ohne Abweichung). Dazu: Datum des ersten Grüns, Anzahl Testläufe.
- **Quelle des Status**: die Vergleiche, die heute schon in den Stores stattfinden, z. B. `components/src/stores/chip.store.ts:227` (`compare(cmp, out)`), und die entsprechenden Stellen in `cpu.store.ts`, `vm.store.ts` und `asm.store.ts`. `compiler.store.ts` vergleicht heute nichts; Projekte 9 bis 12 zählen über die Tests, die danach im VM-Emulator laufen. Jede dieser Stellen meldet ein Ereignis `testRun({ project, file, passed })` an einen neuen Store; der Vergleich selbst wird nicht dupliziert.
- **Fortschritts-Store** `components/src/stores/progress.store.ts`, ohne UI-Importe, gespeichert als `/progress.json` im vorhandenen Dateisystem (wird damit von A4 mitgespiegelt).
- **Projekte-Seite** (`web/src/pages/projects.tsx` aus A2): pro Projekt ein Fortschrittsring; pro Datei ein Punkt in Statusfarbe; oben die Karte „Weiter: <Datei> (Projekt <nn>)“ = zuletzt geöffnete Datei, die nicht grün ist, sonst die nächste offene in `CHIP_ORDER`.
- **Bauplan Nand → Tetris**: eine Ansicht, die die Ebenen des Kurses von unten nach oben zeigt (Nand → Gatter → ALU → Speicher → CPU → Computer → Assembler → VM → Compiler → OS). Eine Ebene leuchtet auf, sobald ihr Projekt vollständig grün ist. Reine Anzeige, keine Sperre.
- **Serie**: ein Tag zählt, wenn an ihm mindestens ein vollständiger Testlauf stattfand (bestanden oder nicht; Ausprobieren ist Lernen). Pro Kalenderwoche wird ein ausgelassener Tag automatisch überbrückt. Reißt die Serie, zeigt die App „Willkommen zurück“ und die beste Serie, nie eine Verlustmeldung. Zeitzone: Gerätezeit.
- **Abzeichen** für Meilensteine, datengetrieben in einer Liste: erstes Grün, Projekt 01 komplett, ALU, RAM16K, CPU, Computer, erstes eigenes Hack-Programm (Mult oder Fill), Assembler, VM-Übersetzer Teil 1 und 2, Compiler Teil 1 und 2, OS, erste Serie von 7 Tagen. Ein Abzeichen nennt, was man gebaut hat, nie, wie.
- **Wochenrückblick**: ab Montag eine Karte mit den Zahlen der Vorwoche (neue grüne Dateien, Testläufe, Lerntage, gesehene Videos aus B3). Wegtippbar.
- **Lernschutz**: keine Anzeige verrät Inhalte einer Lösung.

## Betroffene Dateien

- neu `components/src/stores/progress.store.ts`, `progress.badges.ts`
- `components/src/stores/{chip,cpu,vm,asm}.store.ts` (nur das Melden des Ereignisses)
- `web/src/pages/projects.tsx`, neu `web/src/pages/blueprint.tsx`, neu `web/src/shell/week_card.tsx`
- neu `e2e/tests/mobile/progress.spec.ts`

## Nicht-Ziele

- Keine Sperren, keine Ranglisten, keine Benachrichtigungen oder Push-Erinnerungen.
- Keine Animation und keine Haptik (B2 hängt sich an die Ereignisse dieses Stores).

## Aufteilung

Die Aufgabe läuft in zwei Teilen.

- **B1-K (Kern, Welle 2b, sofort):** `progress.store.ts`, `progress.badges.ts`, Serienrechnung, Wochenzahlen (Werte für die Karte, keine Anzeige) und das Ereignis `testRun` in den vier Stores. Keine Datei unter `web/` außer Tests, die den Store nutzen. Kriterien 1, 2, 3, 6, K1.
- **B1-O (Oberfläche, nach A2):** Projekte-Seite mit Ringen und Punkten, Weiter-Karte, Bauplan, Wochenkarte. Kriterien 4, 5, 6.

## Abnahmekriterien

Alle Befehle aus `web-ide/`.

1. Der Store hat Unit-Tests für: Statuswechsel offen → rot → grün; Datum des ersten Grüns bleibt bei späterem Rot erhalten; Speichern und Laden über `/progress.json`.
   Prüfung: `npm test -w components -- progress > "$TMPDIR/p.log" 2>&1; echo $?` → `0`.
2. Serienrechnung mit festen Daten: 5 Tage in Folge → 5; eine Lücke von einem Tag in derselben Woche → Serie läuft weiter; zwei Lücken in einer Woche → Serie neu, beste Serie bleibt; Zeitzonenwechsel verschiebt keinen Tag doppelt.
   Prüfung: `npm test -w components -- progress --reporter=verbose > "$TMPDIR/p.log" 2>&1`, Testnamen beginnen mit `Serie`; `grep -c "Serie" "$TMPDIR/p.log"` → mindestens `4`.
3. Jeder Store meldet genau ein Ereignis pro vollständigem Testlauf.
   Prüfung: `grep -rn "testRun(" components/src/stores/*.store.ts | grep -v '\.test\.ts' | wc -l` → `4`, und `npm test -w components` → exit 0.
4. Am iPhone 15: `Not.hdl` richtig schreiben, Test laufen lassen → auf der Projekte-Seite ist `Not` grün, das Abzeichen „Erstes Grün“ ist sichtbar, die Serie zeigt 1.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Fortschritt nach Not"` → exit 0.
5. Die Weiter-Karte zeigt nach grünem `Not` die nächste offene Datei aus `CHIP_ORDER["01"]`.
   Prüfung: im selben Test.
6. Validierung grün.
   Prüfung: `npm run check` → exit 0, `npm test` → exit 0.
K1. (nur B1-K) Wochenzahlen mit festen Daten: Testläufe, neue grüne Dateien und Lerntage der Vorwoche stimmen; eine Woche ohne Aktivität liefert Nullen und keinen Fehler; Abzeichen werden je Meilenstein genau einmal vergeben.
   Prüfung: `npm test -w components -- progress --reporter=verbose > "$TMPDIR/p.log" 2>&1; echo $?` → `0`, und `grep -cE "Woche|Abzeichen" "$TMPDIR/p.log"` → mindestens `3`.
