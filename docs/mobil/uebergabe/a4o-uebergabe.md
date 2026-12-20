# A4-O: Übergabe (Zweig mobile/a4o-dateien, 4f7c309 f1a1710, nicht gepusht, nicht gemergt)

## Kriterium 6 (Sichtprüfung)
App: /Users/m0420/Library/Developer/Xcode/DerivedData/App-fhsiracgamddghfyglgzzacfkwwe/Build/Products/Debug-iphonesimulator/App.app
(Bundle-ID local.nand2tetris.mobile, gebaut für iPhone 15, iOS 26.3.1)
Zusätzlich ansehen: Einstellungen > Sicherung (ZIP teilen; Importieren: lassen sich .hdl/.zip im iOS-Dateiwähler antippen?).

## Für die Integration
- settings.tsx: nur Import + <SettingsFiles /> ergänzt.
- web/src/versions.ts: Ein-Zeilen-Fix, eigener Commit (Lösungen wurden beim 2. Start überschrieben).
- index.tsx öffnet den Spiegel vor dem Render; App nimmt ihn als Prop.

## Offen
- "Reset browser storage files" überschreibt auch den Ordner in der Dateien-App mit Vorlagen, ohne Sicherung.
- /progress.json (B1) liegt nicht unter /projects und wird weder gespiegelt noch ins ZIP gepackt.

## Nachtrag: Migrationen und Fortschritt
- Was Laden oder Migrieren der Projektdateien ersetzt oder löscht, wird vorher nach `/sicherungen/<zeit>/` im IDE-Dateisystem kopiert (`web/src/versions.ts`), auch im Web. In der App wird der Ordner in die Dateien-App gespiegelt.
- `/progress.json` wird gespiegelt, wiederhergestellt, beim Zurücksetzen gesichert und ins ZIP gepackt. Der Import spielt es nur ein, wenn die App noch keinen Fortschritt hat.
- Beim Zurücksetzen verschwindet der Fortschritt aus dem WebView-Speicher wie bisher; in der App holt ihn der nächste Start aus dem Spiegel zurück, falls bis dahin kein neuer Testlauf stattfand.
