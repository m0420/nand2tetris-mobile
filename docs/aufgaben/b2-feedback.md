# B2 Rückmeldung: Haptik, Testlauf-Animation, Abschluss-Moment

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 3, parallel zu A4 und B1. Hängt ab von A1 (`platform.haptic`) und A2 (Laufleiste).

## Ziel

Ein Testlauf fühlt sich an wie ein kleines Ereignis: Zeilen werden nacheinander grün, das Handy tippt kurz, ein fertiger Chip bekommt einen eigenen Moment. Fehler sind deutlich, aber nicht laut.

## Gestaltung

- **Zuordnung an einer Stelle** (`web/src/shell/feedback.ts`): Ereignis → Haptik, Animation.
  - Schritt im Test ohne Abweichung: keine Haptik (zu häufig).
  - Testlauf vollständig grün: `success`-Haptik, Zeilen der Vergleichstabelle werden gestaffelt grün (30 ms Abstand, höchstens 1,5 s insgesamt; bei mehr Zeilen nur die letzten sichtbaren).
  - Erste Abweichung: `warning`-Haptik, Ansicht springt zur ersten abweichenden Zeile, Soll und Ist nebeneinander.
  - Fehler beim Übersetzen (HDL, ASM, VM, Jack): `error`-Haptik, Sprung zur Fehlerzeile.
  - Datei zum ersten Mal grün (Ereignis aus B1): Abschluss-Karte mit kurzer Partikel-Animation über die Web Animations API (keine neue Abhängigkeit) und dem Satz „<Chip> gebaut“. Ist der Chip in späteren Projekten ein Bauteil, nennt die Karte, wo er wieder vorkommt (z. B. „steckt ab jetzt in Or, Mux, …“), damit man sieht, dass das Eigene weiterlebt.
  - Neues Abzeichen (B1): eigene kleine Karte, `success`-Haptik.
- **Bewegung reduzieren** (`prefers-reduced-motion`): keine Partikel, kein Staffeln, nur Farbe und Text.
- **Einstellungen**: Haptik an/aus, Animationen an/aus. Ton gibt es nicht.

## Betroffene Dateien

- neu `web/src/shell/feedback.ts`, neu `web/src/shell/celebration.tsx`
- `web/src/shell/test_panel.tsx`, `components/src/difftable.tsx` (gestaffeltes Grün, Sprung zur ersten Abweichung)
- `web/src/shell/settings.tsx` (zwei Schalter)
- neu `e2e/tests/mobile/feedback.spec.ts`

## Nicht-Ziele

- Keine Töne, keine Konfetti-Bibliothek, keine Belohnung für App-Öffnen.
- Keine eigene Fortschrittslogik; Ereignisse kommen aus B1.

## Abnahmekriterien

Alle Befehle aus `web-ide/`.

1. Die Zuordnung Ereignis → Haptik ist unit-getestet, inklusive „Schritt ohne Abweichung löst keine Haptik aus“ und „Haptik aus in den Einstellungen unterdrückt alle Aufrufe“.
   Prüfung: `npm test -w web -- feedback > "$TMPDIR/f.log" 2>&1; echo $?` → `0`.
2. Am iPhone 15 erscheint nach dem ersten grünen `Not` die Abschluss-Karte.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Abschluss-Karte"` → exit 0.
3. Mit `reducedMotion: "reduce"` erscheint die Karte ohne Partikel-Element.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "reduzierte Bewegung"` → exit 0.
4. Bei einem absichtlich falschen `Not` ist die erste abweichende Zeile sichtbar, ohne zu scrollen.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "erste Abweichung"` → exit 0.
5. Die Abschluss-Karte für `Not` nennt mindestens einen späteren Chip, der `Not` als Bauteil nutzt, und keine Anschlüsse oder Verdrahtung.
   Prüfung: Unit-Test in `celebration.test.tsx`; `npm test -w web -- celebration` → exit 0.
6. Validierung grün.
   Prüfung: `npm run check` → exit 0, `npm test` → exit 0.
7. Sichtprüfung (Hauptsession, Simulator): Abschluss-Karte und gestaffeltes Grün wirken flüssig; Haptik kann nur am Gerät geprüft werden und bleibt als Punkt für deine erste Installation offen.
