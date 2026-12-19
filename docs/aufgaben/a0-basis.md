# A0 Basis: Build, iPhone-15-Testprofil, Ist-Zustand

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 1, läuft allein.

## Ziel

Ein grüner Ausgangspunkt, auf dem alle weiteren Aufgaben aufbauen: der Zweig `mobile`, ein Playwright-Profil, das ein iPhone 15 in WebKit nachbildet, und ein festgehaltener Ist-Zustand aller Seiten auf dem Handy.

## Betroffene Dateien

- `e2e/playwright.config.ts`: zweites Projekt `iphone15` mit `devices["iPhone 15"]` (WebKit). `chromium` bleibt unverändert.
- `package.json` (Wurzel): `playwright:install` installiert zusätzlich `webkit`.
- `e2e/tests/mobile/ist-zustand.spec.ts` (neu): besucht `/chip`, `/cpu`, `/asm`, `/vm`, `/compiler`, `/bitmap`, `/util`, `/about` und legt je einen Screenshot in `docs/mobil/ist/<seite>.png` ab. Dieser Test läuft nur im Projekt `iphone15` und trägt das Tag `@ist`, damit er nicht in jedem Lauf Dateien schreibt.
- `docs/mobil/ist/BEFUNDE.md` (neu): pro Seite gemessen, nicht geschätzt: horizontaler Überlauf ja/nein (`scrollWidth > innerWidth`), Anzahl sichtbarer Bedienelemente unter 44 × 44 px, ob der Lauf-Knopf ohne Scrollen sichtbar ist, ob sich der Editor fokussieren und beschreiben lässt.

## Nicht-Ziele

- Nichts am Layout oder Verhalten der App ändern. Fehlschläge im Profil `iphone15` werden dokumentiert, nicht behoben.
- Keine Capacitor-Dateien (das ist A1).

## Abnahmekriterien

Alle Befehle aus `web-ide/`.

1. Der Zweig heißt `mobile` und ist vom Stand `72ef8b1` (Release 2026.46.1) abgezweigt.
   Prüfung: `git merge-base --is-ancestor 72ef8b1 HEAD && git rev-parse --abbrev-ref HEAD` → Ausgabe beginnt mit `mobile`.
2. Prüfungen und Unit-Tests grün.
   Prüfung: `npm run check > "$TMPDIR/check.log" 2>&1; echo $?` → `0`, danach `npm test > "$TMPDIR/test.log" 2>&1; echo $?` → `0`.
3. Das Profil `iphone15` existiert und listet Tests.
   Prüfung: `npm test -w e2e -- --list --project=iphone15 | tail -n 3` zeigt eine Gesamtzahl größer 0.
4. Die Desktop-Rauchtests bleiben grün.
   Prüfung: `npm run test:e2e:smoke -- --project=chromium > "$TMPDIR/smoke.log" 2>&1; echo $?` → `0`.
5. Ist-Screenshots für alle acht Seiten liegen vor.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep @ist` → exit 0, danach `ls docs/mobil/ist/*.png | wc -l` → `8`.
6. `BEFUNDE.md` enthält für jede der acht Seiten eine Zeile mit allen vier Messwerten.
   Prüfung: `grep -cE '^\| /(chip|cpu|asm|vm|compiler|bitmap|util|about) ' docs/mobil/ist/BEFUNDE.md` → `8`.
