# A1 iOS-Hülle mit Capacitor

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 2, parallel zu A2 und A3. Hängt ab von A0.

## Ziel

Der bestehende Web-Build läuft als iPhone-App: offline, randlos mit sauberen Safe Areas, ohne Service Worker und ohne Tracking. Alle Unterschiede zwischen Web und App laufen über ein einziges Modul `web/src/platform.ts`.

## Betroffene Dateien

- `web/package.json`: Abhängigkeiten `@capacitor/core`, `@capacitor/cli`, `@capacitor/ios`, `@capacitor/haptics`, `@capacitor/share`, `@capacitor/filesystem`, `@capacitor/keyboard`, `@capacitor/status-bar`, `@capacitor/splash-screen` (jeweils die aktuelle Hauptversion mit iOS-27-Unterstützung). Skripte `build:ios` (`vite build --mode ios`) und `ios:sync` (`npm run build:ios && cap sync ios`).
- `web/capacitor.config.ts` (neu): `appId` aus der Umgebungsvariable `N2T_BUNDLE_ID`, Ersatzwert `local.nand2tetris.mobile`; `appName: "Nand2Tetris"`; `webDir: "build"`; Keyboard `resize: "body"`; Inline-Wiedergabe von Videos erlaubt.
- `web/ios/` (neu, von `cap add ios` erzeugt, Swift Package Manager): Mindestversion iOS 26, Hochformat und Querformat, App-Symbol aus `web/public/logo_512.png`, Startbildschirm in der Themenfarbe.
- `web/vite.config.ts`: im Modus `ios` gilt `base: "/"` und das `VitePWA`-Plugin entfällt. Der Standard-Build bleibt bei `base: "/web-ide/"`.
- `web/index.html`: `viewport-fit=cover` im Viewport-Meta.
- `web/src/platform.ts` (neu): `isNative`, `haptic(kind: "light" | "success" | "warning" | "error")`, `share(file: { name: string; data: Blob })`, `pickFiles(accept: string[]): Promise<File[]>`, `appFiles` (Zugriff auf den App-Dokumentenordner über `@capacitor/filesystem`, im Web `undefined`). Im Web: `haptic` tut nichts, `share` nutzt `navigator.share` oder einen Download, `pickFiles` ein verstecktes `<input type="file">`.
- `web/src/registerServiceWorker.ts`, `web/src/tracking.tsx`: tun in der App nichts, gesteuert über `isNative`.
- `web/src/pico/pico.scss` oder `web/public/root.css`: Abstände über `env(safe-area-inset-*)`.

## Nicht-Ziele

- Kein Umbau von Seiten oder Layout (A2), kein Editor (A3), keine Dateispiegelung (A4).
- Keine Signierung. Gebaut wird für den Simulator; das unsignierte `.ipa` kommt in C2.
- `isNative` wird außerhalb von `platform.ts` nur in den beiden genannten Dateien abgefragt.

## Abnahmekriterien

Alle Befehle aus `web-ide/`.

1. Der iOS-Build verweist auf Wurzelpfade, der Web-Build unverändert auf `/web-ide/`.
   Prüfung: `npm run build:ios -w web > "$TMPDIR/ios-web.log" 2>&1 && grep -c 'src="/assets/' web/build/index.html` → mindestens `1`; danach `npm run build -w web > "$TMPDIR/web.log" 2>&1 && grep -c 'src="/web-ide/assets/' web/build/index.html` → mindestens `1`.
2. Der iOS-Build enthält keinen Service Worker.
   Prüfung: `npm run build:ios -w web > /dev/null 2>&1; test ! -e web/build/service-worker.js && echo ok` → `ok`.
3. Synchronisation und Simulator-Build gelingen.
   Prüfung: `npm run ios:sync -w web > "$TMPDIR/sync.log" 2>&1; echo $?` → `0`, danach `xcodebuild -project web/ios/App/App.xcodeproj -scheme App -sdk iphonesimulator -destination 'platform=iOS Simulator,name=iPhone 15' build > "$TMPDIR/xcb.log" 2>&1; tail -n 3 "$TMPDIR/xcb.log"` → enthält `BUILD SUCCEEDED`.
4. `platform.ts` hat Unit-Tests für den Web-Fall: `isNative` ist `false`, `haptic` wirft nicht, `share` fällt ohne `navigator.share` auf einen Download zurück.
   Prüfung: `npm test -w web -- platform > "$TMPDIR/p.log" 2>&1; echo $?` → `0` und `grep -c "platform.test" "$TMPDIR/p.log"` → mindestens `1`.
5. Service Worker und Tracking starten in der App nicht.
   Prüfung: Unit-Tests in `registerServiceWorker.test.ts` und `tracking.test.tsx` mit `isNative = true`; `npm test -w web > "$TMPDIR/w.log" 2>&1; echo $?` → `0`.
6. `isNative` wird nur an den erlaubten Stellen abgefragt.
   Prüfung: `grep -rln "isNative" web/src --include=*.ts --include=*.tsx | grep -v test | sort` → genau `web/src/platform.ts`, `web/src/registerServiceWorker.ts`, `web/src/tracking.tsx`.
7. Validierung des Repos grün.
   Prüfung: `npm run check > "$TMPDIR/check.log" 2>&1; echo $?` → `0`.
8. Die App lädt keine Ressourcen aus dem Netz.
   Prüfung: `grep -rlE "https?://(fonts|cdn|unpkg|www\.google)" web/build --include=*.html --include=*.css | wc -l` → `0` (nach `npm run build:ios -w web`).
9. Sichtprüfung (Hauptsession, iOS-Simulator iPhone 15): App startet, die Chip-Seite erscheint, nichts liegt unter Dynamic Island oder Home-Indikator.
