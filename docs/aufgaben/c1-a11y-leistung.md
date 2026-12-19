# C1 Barrierefreiheit und Leistung

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 4, parallel zu B3. Hängt ab von B1 und B2.

## Ziel

Die App ist mit VoiceOver bedienbar, folgt der iOS-Textgröße, hat genug Kontrast in hell und dunkel und läuft auf einem iPhone 15 flüssig, auch wenn die CPU-Emulation den Bildschirm zeichnet.

## Gestaltung

- Jedes Bedienelement ohne sichtbaren Text hat ein `aria-label` (Lingui-übersetzt).
- Textgröße: in der App folgt die Grundschrift `-apple-system-body`, damit Dynamic Type wirkt; Layout aus A2 hält bis zur Stufe „Sehr groß“ ohne Überlauf.
- Kontrast nach WCAG 2.2 AA in beiden Themen; geprüft mit `@axe-core/playwright` (neue Testabhängigkeit nur in `e2e`).
- Leistung: CPU-Emulator mit `Fill.asm` und dem Bildschirm, VM-Emulator mit einem Programm aus Projekt 09. Ziel 60 Bilder/s auf dem iPhone 15 (60 Hz). Zeichnen nur bei Änderung, Arbeit pro Bild begrenzen; Laufgeschwindigkeit bleibt über den Tempo-Regler einstellbar.
- Akku: läuft keine Simulation, wird kein Bild gezeichnet und kein Timer ausgelöst.

## Betroffene Dateien

- Seiten und Shell-Komponenten aus A2, A3, B1, B2 (Beschriftungen)
- `components/src/` Bildschirm-Komponente und Uhr (`Clock`) für die Leistung
- `e2e/package.json`, neu `e2e/tests/mobile/a11y.spec.ts`, `e2e/tests/mobile/leistung.spec.ts`

## Nicht-Ziele

- Keine neuen Funktionen.

## Abnahmekriterien

Alle Befehle aus `web-ide/`.

1. axe meldet auf allen Routen aus A2 in beiden Themen keine Verstöße der Stufen „serious“ und „critical“.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "axe"` → exit 0.
2. Kein Bedienelement ohne zugänglichen Namen.
   Prüfung: im selben Test (Regel `button-name`, `link-name`).
3. Bei 200 % Textgröße (`html { font-size: 200% }` im Test) kein horizontaler Überlauf.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "große Schrift"` → exit 0.
4. Ohne laufende Simulation feuert über 5 s kein `requestAnimationFrame`-Rückruf der App.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Leerlauf"` → exit 0.
5. Validierung grün.
   Prüfung: `npm run check` → exit 0, `npm test` → exit 0.
6. Messung am Gerät (Hauptsession mit dir): Instruments „Animation Hitches“ beim Lauf von `Fill.asm`, Ergebnis in `docs/mobil/leistung.md`. Kann nur mit deinem iPhone erfolgen.
