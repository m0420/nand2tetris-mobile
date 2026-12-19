# A4 Dateien: Spiegel in der Dateien-App, Sicherung, Import, Teilen

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 3, parallel zu B1 und B2. Hängt ab von A1.

## Ziel

Keine Lösung geht verloren, und man sieht seine Dateien in der Dateien-App. iOS darf den WebView-Speicher einer App räumen; deshalb spiegelt die App jede Datei aus dem `localStorage`-Dateisystem als echte Datei in den Dokumentenordner und stellt sie beim Start wieder her, falls der Speicher leer ist.

## Gestaltung

- Spiegel: `Dokumente/nand2tetris/projects/<nn>/<Datei>` (z. B. `projects/01/And.hdl`). Geschrieben wird nach jeder Änderung, entprellt (500 ms), über `platform.appFiles` aus A1.
- Wiederherstellen beim Start: ist das `localStorage`-Dateisystem leer oder fehlen Dateien, die im Spiegel liegen, werden sie zurückgeschrieben. Bei Konflikt gewinnt die neuere Änderungszeit; der Spiegel wird nie gelöscht, nur überschrieben.
- Dateien-App: `UIFileSharingEnabled` und `LSSupportsOpeningDocumentsInPlace` in `Info.plist`, damit der Ordner unter „Auf meinem iPhone“ erscheint. Dort legt der Nutzer später auch `Videos/` ab (B3).
- Teilen: in `Mehr` → `Einstellungen` ein Knopf „Projekt als ZIP teilen“ (vorhandenes `jszip`), über `platform.share`.
- Import: „Dateien importieren“ nimmt `.hdl`, `.tst`, `.asm`, `.vm`, `.jack` und `.zip` über `platform.pickFiles` und legt sie im passenden Projekt ab; vor dem Überschreiben einer vorhandenen Datei fragt die App nach.
- Im Web ändert sich nichts: ohne `platform.appFiles` gibt es keinen Spiegel.

## Betroffene Dateien

- neu `components/src/stores/mirror.ts` (ohne UI-Importe; nimmt ein Ziel-Dateisystem als Parameter, damit es testbar ist)
- `components/src/stores/base.context.ts` (Spiegel anhängen, Wiederherstellen beim Start)
- `web/src/shell/settings.tsx` (Teilen, Importieren)
- `web/ios/App/App/Info.plist`

## Nicht-Ziele

- Keine Ordnerauswahl wie `showDirectoryPicker` auf dem Desktop.
- Keine Cloud-Synchronisation.

## Aufteilung

Die Aufgabe läuft in zwei Teilen.

- **A4-K (Kern, Welle 2b, sofort):** `components/src/stores/mirror.ts` und das Anhängen an `base.context.ts`. Das Ziel-Dateisystem ist ein Parameter; ohne Ziel (Web) passiert nichts. Kein Capacitor, keine Datei unter `web/`. Kriterien 1, 5, K1.
- **A4-O (Oberfläche, nach A1):** Anbindung von `platform.appFiles` als Ziel, `Info.plist`, Teilen und Import in den Einstellungen. Kriterien 2, 3, 4, 5, 6.

## Abnahmekriterien

Alle Befehle aus `web-ide/`.

1. Spiegeln, Entprellen und Wiederherstellen haben Unit-Tests mit einem Speicher-Dateisystem als Ziel, darunter: leerer Speicher wird vollständig wiederhergestellt; neuere Datei gewinnt; Spiegel wird nie gelöscht.
   Prüfung: `npm test -w components -- mirror > "$TMPDIR/m.log" 2>&1; echo $?` → `0`.
2. Import fragt vor dem Überschreiben.
   Prüfung: Unit-Test in `web/src/shell/settings.test.tsx`; `npm test -w web -- settings` → exit 0.
3. Der Dokumentenordner ist in der Dateien-App sichtbar.
   Prüfung: `/usr/libexec/PlistBuddy -c "Print :UIFileSharingEnabled" web/ios/App/App/Info.plist` → `true` und dasselbe für `LSSupportsOpeningDocumentsInPlace` → `true`.
4. Simulator-Build gelingt.
   Prüfung: wie A1, Kriterium 3.
5. Validierung grün.
   Prüfung: `npm run check` → exit 0, `npm test` → exit 0.
6. Sichtprüfung (Hauptsession, Simulator): `And.hdl` ändern, App beenden, `xcrun simctl get_app_container booted <bundle-id> data` → Datei `Documents/nand2tetris/projects/01/And.hdl` enthält die Änderung; danach WebView-Daten löschen (`Library/WebKit` im Container entfernen), App starten → Änderung ist wieder da.
K1. (nur A4-K) Ohne Ziel-Dateisystem verhält sich `base.context.ts` wie vorher: kein Spiegel, kein Wiederherstellen, alle bisherigen Tests grün.
   Prüfung: Unit-Test in `components/src/stores/base.context.test.ts` für den Fall ohne Ziel; `npm test -w components > "$TMPDIR/c.log" 2>&1; echo $?` → `0`.
