# D1 Sprache: Deutsch und Englisch nach Gerätesprache

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 4, nach A2, B1, B2 (damit deren neue Texte schon da sind). Kann parallel zu B3 und C1 laufen, wenn D1 nur die Katalogdatei und `settings.tsx` ändert.

## Ziel

Die Oberfläche spricht Deutsch, wenn das iPhone auf Deutsch steht, sonst Englisch. Kursinhalte (Vorlagen, Testdateien, Fehlermeldungen aus `simulator`) bleiben Englisch.

## Gestaltung

- Lingui-Locale `de` in `web/lingui.config.ts`, Ausweichsprache `en`.
- `web/src/.gitignore` so ändern, dass `web/src/locales/de/messages.po` versioniert wird (siehe `DEVELOPMENT.md`, Abschnitt Translations).
- `web/src/shell/settings.tsx` schreibt heute `en` nach `/locale`, wenn die Datei fehlt, und übersteuert damit die Gerätesprache. Neu: fehlt `/locale`, gilt `navigator.language`; `/locale` wird nur geschrieben, wenn der Nutzer in den Einstellungen eine Sprache wählt.
- Sprachwahl in den Einstellungen: `Gerätesprache` | `Deutsch` | `English`.
- Fachbegriffe bleiben, wie sie im Kurs heißen (Chip, Pin, HDL, Test Script, Compare File); übersetzt wird die Bedienung.

## Nicht-Ziele

- Keine Übersetzung von `components`, `simulator`, Vorlagen, Testdateien oder Anleitungs-PDFs.

## Abnahmekriterien

Alle Befehle aus `web-ide/`.

1. Für `de` fehlen keine Übersetzungen.
   Prüfung: `npm run extract -w web > "$TMPDIR/x.log" 2>&1; grep -E "^\W*de\W" "$TMPDIR/x.log"` → Spalte „Missing“ ist `0`.
2. Ohne `/locale` folgt die App der Gerätesprache.
   Prüfung: Unit-Test in `settings.test.tsx`; `npm test -w web -- settings` → exit 0.
3. Am iPhone 15 mit `locale: "de-DE"` heißt der erste Tab „Projekte“, mit `locale: "en-US"` „Projects“.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Sprache"` → exit 0.
4. Die deutsche Katalogdatei ist versioniert.
   Prüfung: `git ls-files web/src/locales/de/messages.po` → eine Zeile.
5. Validierung grün.
   Prüfung: `npm run check` → exit 0, `npm test` → exit 0.
