# A3 Touch-Editor mit Symbolleiste

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 2, parallel zu A1 und A2. Hängt ab von A0.

## Ziel

Code schreiben am iPhone fühlt sich leicht an. Auf Touch-Geräten ersetzt CodeMirror 6 den Monaco-Editor; Monaco wird dort gar nicht erst geladen. Über der Tastatur liegt eine Symbolleiste mit den Zeichen, die HDL, TST, ASM, VM und Jack ständig brauchen, und ein Knopf zum Einfügen einer Bauteil-Signatur.

## Gestaltung

- Umschaltpunkt ist die vorhandene `Editor`-Komponente in `web/src/shell/editor.tsx`. Bei `matchMedia("(pointer: coarse)")` rendert sie den neuen CodeMirror-Editor, sonst Monaco wie bisher. Alle heutigen Props wirken in beiden: `value`, `onChange`, `error`, `highlight`, `highlightType`, `customDecorations`, `onCursorPositionChange`, `lineNumberTransform`, `disabled`, `dynamicHeight`, `alwaysRecenter`.
- Syntaxfarben: je Sprache ein `StreamLanguage` aus `@codemirror/language`, übertragen aus den Monarch-Definitionen in `web/src/languages/*.ts`. Die Monarch-Dateien bleiben die Quelle; doppelte Schlüsselwortlisten werden in eine gemeinsame Liste gezogen, die beide nutzen.
- Symbolleiste: sitzt per `visualViewport` direkt über der iOS-Tastatur, erscheint nur bei Fokus.
  - HDL: `(` `)` `{` `}` `;` `=` `,` `[` `]` `..` `→|` (Einrücken), Rückgängig, Wiederholen, `Teil +`
  - TST: `;` `,` `%B` `%D` `set` `eval` `output`
  - ASM: `@` `=` `;` `(` `)` `D` `A` `M` `JMP`
  - VM: `push` `pop` `constant` `local` `argument`
  - Jack: `{` `}` `(` `)` `;` `.` `=` `"` `let` `do`
- `Teil +` öffnet eine durchsuchbare Liste der Chips, die im aktuellen Projekt verwendet werden dürfen (Builtins und eigene Chips früherer Projekte), und fügt die Signatur mit **leeren** Anschlüssen ein, z. B. `Mux16(a= , b= , sel= , out= );`. Die Pin-Namen kommen aus den Chip-Schnittstellen in `simulator`.
- **Lernschutz** (siehe Überblick): keine Vorschläge, welches Bauteil oder Signal passt; nach `=` wird nie etwas eingesetzt; keine Autovervollständigung außer Chip-Namen in der `Teil +`-Liste.
- In der App blendet `@capacitor/keyboard` die iOS-eigene Formular-Leiste aus (`setAccessoryBarVisible(false)`), über `platform.ts` aus A1. Läuft A1 noch, bleibt dieser Aufruf als offener Punkt im Bericht.

## Betroffene Dateien

- `web/src/shell/editor.tsx`, neu `web/src/shell/CodeMirror.tsx`, neu `web/src/shell/symbolbar.tsx`, neu `web/src/shell/part_picker.tsx`
- `web/src/languages/*.ts` (gemeinsame Schlüsselwortlisten), neu `web/src/languages/codemirror.ts`
- `web/package.json`: `@codemirror/state`, `@codemirror/view`, `@codemirror/language`, `@codemirror/commands`
- neu `e2e/tests/mobile/editor.spec.ts`

## Nicht-Ziele

- Monaco auf dem Desktop bleibt unverändert.
- Keine Formatierung, kein Linting, keine Autovervollständigung über die `Teil +`-Liste hinaus.
- Kein Layout-Umbau der Seiten (A2).

## Abnahmekriterien

Alle Befehle aus `web-ide/`.

1. `Editor` wählt bei grobem Zeiger CodeMirror, sonst Monaco.
   Prüfung: Unit-Test `web/src/shell/editor.test.tsx` mit gemocktem `matchMedia`; `npm test -w web -- editor > "$TMPDIR/e.log" 2>&1; echo $?` → `0`.
2. Die Signatur von `Nand` und `Mux16` hat leere Anschlüsse.
   Prüfung: Unit-Test `part_picker.test.ts` erwartet exakt `Nand(a= , b= , out= );` und `Mux16(a= , b= , sel= , out= );`; `npm test -w web -- part_picker` → exit 0.
3. Die `Teil +`-Liste für Projekt 01 enthält `Nand` und keine Chips aus Projekt 02 oder später.
   Prüfung: im selben Unit-Test; exit 0.
4. Am iPhone 15 lässt sich `Not.hdl` nur über Tastatur und Symbolleiste fertigschreiben, und der Test besteht.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Not über Symbolleiste"` → exit 0.
5. Auf dem iPhone-Profil wird kein Monaco-Chunk geladen.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "kein Monaco"` → exit 0 (der Test prüft, dass keine Anfrage auf `monaco` passt).
6. Fehlerzeile und hervorgehobene Testzeile erscheinen auch im CodeMirror-Editor.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Hervorhebung"` → exit 0.
7. Desktop-Editor-Tests bleiben grün.
   Prüfung: `npm test -w e2e -- --project=chromium e2e/tests/editor > "$TMPDIR/ed.log" 2>&1; echo $?` → `0`.
8. Validierung grün.
   Prüfung: `npm run check` → exit 0, `npm test` → exit 0.
