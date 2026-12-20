# E1 Telemetrie entfernen und Projekt entschlacken

Stand 2026-12-20, Basis `mobile/main` (`ec35f40`). Zielgerät ist allein die App auf dem eigenen iPhone.

## Ziel

Keine Analytics, kein Tracking, keine Telemetrie, weder in der App noch beim Bauen. Im Repo liegt nur noch, was die App braucht.

## Befund

### Telemetrie

| Fundstelle | Wirkung heute | Maßnahme |
|---|---|---|
| Capacitor CLI auf diesem Mac: `~/Library/Preferences/capacitor/sysconfig.json` hat `telemetry: true` | **Sendet bei jedem `cap`-Aufruf** (`npm run ios:sync`, `ipa`) | abschalten |
| `web/src/tracking.tsx`, `tracking.scss`, `react-ga4` (GA-ID `G-0VTR5BJFQP`) | In der App stumm (`isNative`, Alias auf `ga-disabled.ts`). Im Web-Build und Dev-Server erscheint das Banner, nach Zustimmung wird gesendet | Code löschen |
| `ga-disabled.ts`, Alias in `vite.config.ts`, `tracking.test.tsx` | Nur dazu da, das Tracking abzuschalten | entfällt mit |

Sonst nichts gefunden: kein Sentry, PostHog o. ä., keine Skripte oder Schriften von fremden Hosts in der App, keine Telemetrie in der VS-Code-Erweiterung, `PrivacyInfo.xcprivacy` erklärt kein Tracking. Die Google-Fonts-Regeln in `sw/routes.ts` gehören zum Service Worker, den die App nicht hat. Gesucht wurde im Quelltext; der Netzverkehr der App wurde nicht mitgeschnitten.

### Ballast

| Was | Umfang | Beleg |
|---|---|---|
| `web/public/user_guide/` | 8,2 MB, landet in der App | kein Verweis aus App-Code |
| Workspaces `cli`, `extension`, `extension/views/hdl`, `runner` | 62 versionierte Dateien, eigene Abhängigkeiten | App hängt nicht davon ab |
| Web/PWA: Service Worker, `sw/`, `registerServiceWorker`, `manifest.json`, `robots.txt`, `predeploy.js`, `vite-plugin-pwa`, `workbox-*`, `@rollup/rollup-linux-x64-gnu` | 7 Pakete plus Code | `--mode ios` schaltet PWA ab |
| Upstream-Beiwerk: `.github/`, `.devcontainer/`, `.vscode/`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `MANUAL_TESTING.md`, `TODO`, `.prettier*` | ohne eigenen GitHub-Fork ohne Funktion | `00-ueberblick.md`, „Fork“ |
| Unerreichter Code: `pages/home.tsx`, `pages/guides/`, `shell/editor.mock.tsx`, `simulator/src/projects/runner.ts`, ungenutzte Beispiele in `projects/src/samples/project_11` | Legacy | nicht vom App-Einstieg importiert |
| Desktop-e2e (`e2e/tests/{asm,chip,cpu,smoke,vm,service-worker}`), Playwright-Projekt `chromium` | Legacy-Referenz | siehe Entscheidung 1 |

Methode: esbuild-Importgraph ab `web/src/index.tsx` (mit `MODE=ios`). „Unerreicht“ heißt nicht automatisch tot.

**Bleibt, obwohl derzeit unerreicht:** `learn/` (B3), `mobil/ui/{fehler,fortschritt,toast}.tsx`, `mobil/ebenen/toast_ebene.tsx`, `mobil/zustand/`, `mobil/katalog/`, `mobil/theme/touch.ts` (laufende K-Aufgaben, Tests, Katalog), `clean_state.ts`, `setupTests.ts`.

## Entscheidungen (vor E1b/E1c zu klären)

1. **Desktop-e2e löschen?** `AGENTS.md` sagt: bleiben als Referenz. „Komplett entschlacken“ spricht dagegen. Vorschlag: löschen, die Git-Historie und `main` behalten sie. Dann Regel in `AGENTS.md` streichen.
2. **Upstream aufgeben?** Nach E1b lassen sich Änderungen aus `nand2tetris/web-ide` nur noch mit Konflikten holen. Vorschlag: ja.
3. **`runner` löschen?** `AGENTS.md` zählt `runner` zum Kern, der getestet bleibt. Die App lädt ihn aber nicht: Nutzer sind nur `cli`, `pages/home.tsx` und `simulator/src/projects/runner.ts`. Vorschlag: löschen und in `AGENTS.md` streichen. Bei Nein bleiben `runner/` und `projects/runner.ts`, Kriterium 1 von E1b prüft dann ohne `runner`.

## Nicht-Ziele

- Die alten Werkzeugseiten (CPU, ASM, VM, Compiler, Bitmap) samt Pico, React Router und `about`: **die App lädt sie über `shell/altes_werkzeug.tsx`**. Sie fallen erst weg, wenn ihre Kapitel neu gestaltet sind.
- `projects/src/samples/project_06/04_pong_asm.ts` (421 KB im Bundle): Beispielprogramm im Assembler, bleibt.
- Kein neues Werkzeug (knip o. ä.) als feste Abhängigkeit.
- Keine Änderung an Verhalten oder Aussehen der App außer dem Wegfall des Banners (nur Web/Dev).
- Sicherungen (`iphone-sicherung-2026-12-20`) werden nicht angefasst.

## Reihenfolge

| Schritt | Inhalt | Wann | Modell |
|---|---|---|---|
| E1a | Telemetrie | sofort; K3 berührt keine dieser Dateien | Sonnet |
| E1b | Workspaces, Web/PWA, Beiwerk, `user_guide` | nach Merge von K3 | Sonnet |
| E1c | Toter Code und Pakete | nach E1b und den K-Aufgaben | Sonnet |

Je Schritt ein eigener Zweig `mobile/e1x-…`. Alle Befehle aus der Repo-Wurzel.

## E1a Telemetrie

**Dateien.** löschen `web/src/{tracking.tsx,tracking.scss,tracking.test.tsx,ga-disabled.ts}`; ändern `App.tsx`, `App.context.ts`, `pages/chip.tsx`, `pages/compiler.tsx`, `shell/test_panel.tsx`, `vite.config.ts`, `web/package.json`, `package-lock.json`, `e2e/tests/mobile/navigation.spec.ts` (Test „Tracking-Banner“ entfällt).

Zusätzlich: `npx cap telemetry off` auf dem Mac (globale Einstellung) und im Skript `ios:sync` `CAP_TELEMETRY_DISABLED=1` setzen, damit es auch auf frischen Rechnern gilt. `build-ipa.sh` ruft `ios:sync` auf und erbt das.

**Abnahmekriterien.**

1. Keine Tracking-Reste.
   Prüfung: `git grep -niE "react-ga4|google analytics|googletagmanager|trackEvent|trackPage|useTracking|TrackingBanner" -- web/src components/src e2e web/package.json web/vite.config.ts` → keine Ausgabe.
2. Capacitor-Telemetrie ist aus.
   Prüfung: `npx cap telemetry` → meldet „Telemetry is off“; `grep -c CAP_TELEMETRY_DISABLED web/package.json` → mindestens `1`.
3. Die gebaute App enthält keinen Tracker.
   Prüfung: `npm run build -w web -- --mode ios && grep -rlE "googletagmanager|google-analytics|G-0VTR5BJFQP" web/build | wc -l` → `0`.
4. `npm run check`, `npm test` und `npm test -w e2e -- --project=iphone15` enden mit 0.

## E1b Workspaces, Web/PWA, Beiwerk

**Dateien.** löschen `cli/`, `extension/`, `runner/`, `simulator/src/projects/runner.ts`, `web/src/pages/home.tsx`, `web/src/{service-worker.ts,registerServiceWorker*.ts,sw/}`, `web/public/{user_guide/,manifest.json,robots.txt}`, `web/scripts/predeploy.js`, das Beiwerk aus der Tabelle; bei Entscheidung 1 auch die Desktop-e2e. Ändern: Wurzel-`package.json` (Workspaces, Skripte), `tsconfig.json`, `simulator/package.json`, `web/{index.html,package.json,vite.config.ts,src/index.tsx}` (PWA-Meta, `base` fest `/`), `e2e/playwright.config.ts` (`base`-URL), `AGENTS.md`, `DEVELOPMENT.md` (Paketrollen, Build-Reihenfolge, Verweise auf `CONTRIBUTING.md` und `MANUAL_TESTING.md`), `README.md`. `LICENSE` bleibt (MIT verlangt es).

Zu prüfen vor dem Löschen: `preloadError.ts` und `versions.ts` nutzt die App, sie bleiben.

**Abnahmekriterien.**

1. Verzeichnisse sind weg.
   Prüfung: `git ls-files cli extension runner web/public/user_guide web/src/sw | wc -l` → `0`.
2. Keine PWA-Reste.
   Prüfung: `git grep -nE "vite-plugin-pwa|workbox|serviceWorker\.register|registerServiceWorker|/web-ide/" -- web e2e package.json` → keine Ausgabe.
3. Sauberer Neuaufbau.
   Prüfung: `npm ci && npm run check && npm test` → exit 0.
4. App unverändert lauffähig.
   Prüfung: `npm run ios:sync -w web` → exit 0; `npm test -w e2e -- --project=iphone15` → exit 0; im Simulator (iPhone 15) starten, Kapitel 1 › Xor und je einmal CPU und Assembler öffnen.
5. Build ist kleiner.
   Prüfung: `du -sk web/build` nach `--mode ios` → unter 4000 (vorher rund 11000, Web-Build).

## E1c Toter Code und Pakete

Importgraph nach E1b neu erheben, einmalig mit `npx knip` (lädt ein Paket herunter, wird nicht eingetragen). Jeden Fund vor dem Löschen mit `git grep` bestätigen. Kandidaten: `pages/guides/`, `shell/editor.mock.tsx`, `testing/`, `lingui.swc.ts`-Umfeld, `samples/project_11`, `source-map-explorer`, `@types/error-cause`, `fs-extra`, doppeltes `typescript` in `dependencies` und `devDependencies`. Keine Datei aus der Liste „Bleibt“.

**Abnahmekriterien.**

1. `npm ci && npm run check && npm test` → exit 0.
2. `npm test -w e2e -- --project=iphone15` → exit 0.
3. Der Bericht nennt je gelöschter Datei und je Paket den `git grep`-Beleg.

## Außerhalb des Repos (nur auf Zuruf)

`web-ide/.claude/worktrees` belegt 13 GB (überwiegend `node_modules` abgeschlossener Aufgaben). Aufräumen erst, wenn jeder Worktree sauber und sein Zweig gemergt ist; `k3-werkbank` hat derzeit ungespeicherte Änderungen. In der Projektwurzel liegen außerdem 15 Screenshots und `roadmap.alt.html`.
