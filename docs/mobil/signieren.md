# Unsigniertes .ipa selbst signieren

Das Repo baut ein `.ipa` ohne Signatur. Signieren und Installieren machst du selbst, mit deinem eigenen Zertifikat und Profil. Agenten signieren dieses `.ipa` nie, und Zertifikate, Profile oder Schlüssel gehören nicht ins Repo.

Einzige Ausnahme (seit 2026-12-20): Die [Gerätetests](../../DEVELOPMENT.md#device-tests) (`npm run geraet -w web`) signieren die Test-App `local.nand2tetris.mobile.uitest` selbst, nur mit „Apple Development“.

## 1. Bauen

Die Bundle-ID muss genau die App-ID aus deinem Provisioning-Profil sein. Standard ist `local.nand2tetris.mobile`.

```bash
N2T_BUNDLE_ID=deine.app.id npm run ipa -w web
```

Ergebnis: `web/build/ios/Nand2Tetris-<version>.ipa`. Die Version kommt aus der Root-`package.json`. Ältere `.ipa`-Dateien werden beim Bauen entfernt.

## 2. Signieren

Signiere mit deinem Distributionszertifikat und dem Provisioning-Profil, die auf deinem Mac im Schlüsselbund liegen. Nimm das Werkzeug deiner Wahl. Das Profil muss zur Bundle-ID aus Schritt 1 passen. Ist es ein Ad-hoc- oder Entwicklungsprofil, muss es außerdem dein iPhone enthalten.

## 3. Entitlements

Die App braucht keine besonderen Entitlements. Sie nutzt keine Push-Benachrichtigungen, kein iCloud und keine App Groups. Das Profil muss also nur die App-ID abdecken, ohne Zusatzfunktionen.

## 4. Installieren

Installiere das signierte `.ipa` auf dem iPhone 15 mit dem Werkzeug, das du beim Signieren gewählt hast. Die App braucht mindestens iOS 26.

## Prüfen

Ein unsigniertes `.ipa` hat keine Signatur. Erst das Ergebnis nach dem Signieren zeigt, ob alles passt. Ein Fehler wie „Bundle-ID passt nicht zum Profil“ bedeutet, dass `N2T_BUNDLE_ID` und die App-ID im Profil nicht übereinstimmen.
