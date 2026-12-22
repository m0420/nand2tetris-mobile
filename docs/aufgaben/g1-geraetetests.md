# G1–G3 Automatische Tests auf dem echten iPhone 15

Teil von [00-ueberblick.md](00-ueberblick.md). Nach den K-Aufgaben. Reihenfolge G1 → G2 → G3, jede Stufe in eigener Session (Sonnet).

## Ziel

Ein Befehl baut die App, signiert sie, installiert sie auf dem iPhone 15, fährt Abläufe durch und liefert Ergebnis und Screenshots, ohne dass jemand das Gerät anfasst:

```bash
npm run geraet -w web
```

## Ansatz

- **XCUITest** (in Xcode enthalten), UI-Test-Target `AppUITests` in `App.xcodeproj`. Keine neue Abhängigkeit.
- Playwright (`--project=iphone15`) bleibt die vollständige Logik-Suite. Es kann kein echtes iPhone steuern. Am Gerät läuft nur, was die Nachbildung nicht zeigt: WKWebView, iOS-Tastatur, Randwischen, Neustart, Bildrate.
- Verworfen: Appium (neue Abhängigkeit, eigener signierter WebDriverAgent).
- XCUITest sieht die Weboberfläche nur über die Barrierefreiheit: Elemente nach Beschriftung suchen, `data-testid` ist unsichtbar.

## Befund am 2026-12-20

| Punkt | Stand |
|---|---|
| iPhone 15, iOS 27.0.1 | gekoppelt, Entwicklermodus an, per WLAN erreichbar |
| Xcode | 27.2 |
| Signieren | „Apple Development“ gehört zu einem **kostenlosen Team** (Profile gelten 7 Tage) |
| Profil für diese App | keines, muss beim ersten Lauf angelegt werden |
| Apps auf dem Gerät | mehrere selbst installierte; die Nand2Tetris-App ist nicht dabei |

## Feste Regeln

1. Signiert wird nur mit „Apple Development“, nie mit „iPhone Distribution“ (von dir freigegeben am 2026-12-20). `docs/mobil/signieren.md` wird in G1 entsprechend geändert.
2. Die Test-App hat immer die ID `local.nand2tetris.mobile.uitest`. Das Skript lässt keine andere zu und deinstalliert nichts anderes. Eine normal installierte App und ihr Fortschritt bleiben unberührt.
3. Daten zurücksetzen darf nur ein Debug-Build mit Endung `.uitest` und dem Startargument `-uitest-reset`. Gelöscht wird, bevor die WebView lädt, einschließlich des Datei-Spiegels in `Documents`.
4. Team-ID, Geräte-ID, Zertifikate und Profile kommen nie ins Repo. Das Skript liest die Team-ID aus dem Zertifikat (`N2T_TEAM_ID` überschreibt) und findet das Gerät selbst (`N2T_DEVICE` überschreibt).
5. Ein Gerät, ein Lauf: `lockf` auf `/tmp/n2t-geraet.lock`; der Kernel gibt die Sperre beim Ende des Laufs frei.
6. Exit-Codes: `0` grün, `1` Test oder Build rot, `2` Gerät nicht bereit (fehlt, gesperrt, App-Limit, Signieren). Bei `2` melden, nicht wiederholen.

## Einmalig von dir (vor G1)

- iPhone: Einstellungen › Entwickler › „UI-Automation aktivieren“. Während Läufen entsperrt, Auto-Sperre „Nie“, Stromsparmodus aus, am besten per USB.
- Mac: Apple-ID in Xcode angemeldet; fragt `codesign` nach dem Schlüsselbund, „Immer erlauben“.
- Zustimmen, dass der erste Lauf (`-allowProvisioningUpdates`) zwei App-IDs in deinem Apple-Konto anlegt und zwei Apps installiert (App und Test-Runner).

**Risiko:** Ein kostenloses Team darf höchstens 3 selbst signierte Apps gleichzeitig auf dem Gerät haben. Ist kein Platz für zwei, scheitert die Installation. Dann entscheidest du, was weicht. Kein Skript löscht fremde Apps.

## G1 Gerüst und Rauchtest

Dateien: `web/ios/App/App.xcodeproj` (Target, geteiltes Schema), neu `web/ios/App/AppUITests/`, `web/ios/App/App/AppDelegate.swift` (Zurücksetzen), neu `web/scripts/geraetetest.sh`, `web/package.json`, `docs/mobil/signieren.md`, `DEVELOPMENT.md` (dort steht „Agents never sign“).

Ablauf des Skripts: Sperre → Gerät und Sperrzustand prüfen → `npm run ios:sync` → `xcodebuild test -configuration Debug` → Screenshots mit `xcrun xcresulttool export attachments` nach `web/build/geraet/<zeit>/`. Als Argumente gehen nur die zur Testauswahl an `xcodebuild`, alles andere weist das Skript ab (Regeln 1 und 2).

Rauchtest: Kaltstart, drei Tabs „Build“, „Learn“, „Me“ sichtbar, Screenshot. Die Tests starten mit `-AppleLanguages (en)`. Ob das in der WKWebView greift, klärt G1 zuerst; sonst setzt der Debug-Build die Sprache beim Zurücksetzen.

Kriterien:

1. Rauchtest grün am Gerät. Prüfung: `npm run geraet -w web; echo $?` → `0`.
2. Screenshot liegt vor. Prüfung: `ls web/build/geraet/*/*.png | wc -l` → größer `0`.
3. Fehlendes Gerät wird erkannt. Prüfung: `N2T_DEVICE=00000000-0000000000000000 npm run geraet -w web; echo $?` → `2`.
4. Gesperrtes Gerät wird erkannt. Prüfung (mit dir): iPhone sperren, `npm run geraet -w web; echo $?` → `2`.
5. Keine Team-ID im Repo. Prüfung: `git grep -nE 'DEVELOPMENT_TEAM = "?[A-Z0-9]{10}' -- web/ios` → keine Ausgabe.
6. Bestehende Prüfungen grün. Prüfung: `npm run check` und `npm test` → Exit `0`.

## G2 Abläufe

Dateien: nur `web/ios/App/AppUITests/`, ein Satz in `00-ueberblick.md` (Ablauf, Schritt 4: nach jeder Welle auch `npm run geraet`).

1. **Navigation:** Kapitel 1 → Xor, mit echtem Wischen vom linken Rand zurück.
2. **Editor:** `Not` über iOS-Tastatur und Tastaturzeile lösen, „▶ Testen“ wird grün. Die Tastaturzeile liegt vollständig über der Tastatur.
3. **Neustart:** App beenden, ohne Zurücksetzen neu starten: `Not` ist auf der Platine noch grün.
4. **Zurücksetzen:** Mit `-uitest-reset` starten: `Not` ist nicht mehr grün.

Kriterien:

1. Alle vier Abläufe grün, je mit Screenshot. Prüfung: `npm run geraet -w web; echo $?` → `0`.
2. Nicht wacklig. Prüfung: `npm run geraet -w web -- -test-iterations 3 -run-tests-until-failure; echo $?` → `0`.

## G3 Barrierefreiheit und Bildrate

Ergänzt [c1-a11y-leistung.md](c1-a11y-leistung.md) und ersetzt dessen Handmessung (Kriterium 6).

Dateien: `web/ios/App/AppUITests/`, `web/ios/App/App/` (Messung, nur Debug und `.uitest`), neu `docs/mobil/leistung.md`.

- `performAccessibilityAudit()` auf Platine, Werkbank und „Me“. Ausnahmen nur einzeln, mit Begründung im Testcode.
- Bildrate: Ein natives Debug-Skript in der WebView misst `requestAnimationFrame`-Abstände und zeigt Mittel und p95 als lesbares Element. Der Webcode bleibt unverändert. Messung: 10 s `Fill.asm` mit Bildschirm.

Kriterien:

1. Audit ohne unbegründete Befunde. Prüfung: `npm run geraet -w web -- -only-testing:AppUITests/AuditTest; echo $?` → `0`.
2. Mittel ≥ 55 Bilder/s und p95 ≤ 20 ms. Prüfung: `npm run geraet -w web -- -only-testing:AppUITests/LeistungTest; echo $?` → `0`.
3. Messwerte stehen mit Datum in `docs/mobil/leistung.md`. Prüfung: `grep -c p95 docs/mobil/leistung.md` → größer `0`.

Verfehlt die App Kriterium 2, ist das ein Befund für C1, kein Grund, die Schwelle zu senken.

## Nicht-Ziele

- Keine neuen App-Funktionen, keine Änderung am Webcode.
- Haptik und VoiceOver-Bedienung bleiben Handprüfung.
- Kein nächtlicher Zeitplan: Das iPhone muss entsperrt und erreichbar sein. Gelaufen wird nach Zusammenführungen.
- Kein Distribution-Signieren, kein TestFlight.
