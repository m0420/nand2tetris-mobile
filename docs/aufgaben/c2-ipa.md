# C2 Unsigniertes .ipa zum Selbstsignieren

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 5. Hängt ab von allen vorherigen Aufgaben.

## Ziel

Ein Befehl erzeugt ein unsigniertes `.ipa` für echte iPhones (arm64). Du signierst und verteilst es selbst mit deinem Distribution-Zertifikat und Provisioning-Profil. Kein App Store, keine Signierung durch Agenten, keine Schlüssel im Repo.

## Gestaltung

- Skript `web/scripts/build-ipa.sh`, aufgerufen über `npm run ipa -w web`:
  1. `npm run ios:sync`
  2. `xcodebuild archive -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' -archivePath build/ios/App.xcarchive CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY=""`
  3. `Payload/App.app` aus dem Archiv kopieren, zu `build/ios/Nand2Tetris-<version>.ipa` zippen.
- Bundle-ID aus `N2T_BUNDLE_ID` (siehe A1), damit sie zu deinem Profil passt. Version und Build-Nummer aus `package.json`.
- Datenschutz-Manifest `PrivacyInfo.xcprivacy`: kein Tracking, genutzte Required-Reason-APIs eingetragen (Capacitor-Plugins bringen eigene mit). Für die Eigeninstallation nicht Pflicht, aber billig und verhindert Warnungen beim Signieren.
- `docs/mobil/signieren.md`: kurze Anleitung, wie du das `.ipa` mit deinem Zertifikat signierst (Werkzeug deiner Wahl), welche Entitlements die App braucht (keine besonderen) und wie die Bundle-ID gesetzt wird.

## Nicht-Ziele

- Kein Zugriff auf deine Zertifikate, keine Signierung, kein Upload.

## Abnahmekriterien

Alle Befehle aus `web-ide/`.

1. Das Skript läuft durch und erzeugt genau ein `.ipa`.
   Prüfung: `N2T_BUNDLE_ID=local.nand2tetris.mobile npm run ipa -w web > "$TMPDIR/ipa.log" 2>&1; echo $?` → `0`, danach `ls web/build/ios/*.ipa | wc -l` → `1`.
2. Das `.ipa` hat die richtige Struktur.
   Prüfung: `unzip -l web/build/ios/*.ipa | grep -c "Payload/App.app/Info.plist"` → `1`.
3. Es ist unsigniert und für arm64.
   Prüfung: `cd "$(mktemp -d)" && unzip -q <pfad>.ipa && (codesign -dv Payload/App.app 2>&1 | grep -c "not signed")` → `1`; `lipo -archs Payload/App.app/App` → enthält `arm64`.
4. Bundle-ID und Version stimmen.
   Prüfung: `/usr/libexec/PlistBuddy -c "Print :CFBundleIdentifier" Payload/App.app/Info.plist` → `local.nand2tetris.mobile`; `Print :CFBundleShortVersionString` → Version aus `web-ide/package.json`.
5. Kein Tracking im Bundle.
   Prüfung: `grep -rl "googletagmanager\|google-analytics" Payload/App.app/public | wc -l` → `0`.
6. Der Ausgabeordner ist von git ausgenommen.
   Prüfung: `git check-ignore web/build/ios/x.ipa && echo ok` → `ok`.
