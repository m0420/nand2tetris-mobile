# B3 Lernen: Spezifikation und eigene Videos mit Bild-in-Bild

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 4, parallel zu C1. Hängt ab von A2, A4 (Dokumentenordner) und von der Videoliste (siehe unten).

## Ziel

Zu jedem Projekt und jeder Datei liegt das passende Lernmaterial eine Berührung entfernt: was der Chip tun soll, und das Video zur Einheit. Das Video läuft im Bild-in-Bild weiter, während man schreibt.

## Gestaltung

- **Lern-Tab** (`web/src/pages/learn.tsx` aus A2): Liste der Projekte, darunter deren Einheiten mit Video, Status „gesehen“.
- **Lern-Karte in der Werkstatt**: ein Knopf `?` neben dem Dateinamen öffnet ein Blatt mit
  1. der Spezifikation aus dem Kopfkommentar der Vorlage (`projects/src/project_<nn>/…`, nicht der Datei des Nutzers),
  2. den Schnittstellen (IN, OUT),
  3. den passenden Videos,
  4. dem Buchkapitel als Verweis (Text, kein Inhalt aus dem Buch).
- **Videos sind eigene Dateien** des Nutzers. Er legt sie über die Dateien-App in `Auf meinem iPhone/Nand2Tetris/Videos/` ab. Die App liest den Ordner über `platform.appFiles` und spielt sie mit einem `<video>`-Element über `Capacitor.convertFileSrc`. Nichts wird in die App gepackt.
- **Zuordnung Datei → Einheit**: `Videos/videos.json`, falls vorhanden; sonst nach Dateinamen-Muster (wird mit der Liste aus der offenen Frage festgelegt). Eine Beispiel-`videos.json` mit dem Schema liegt in `docs/mobil/videos.example.json`. Fehlt ein Video, zeigt die Karte einen Hinweis, wie man es ablegt.
- **Bild-in-Bild**: `playsinline`, Bild-in-Bild-Knopf; beim Wechsel in die Werkstatt startet Bild-in-Bild automatisch, wenn das Video läuft.
- **Gesehen** ab 90 % Laufzeit; wird an den Fortschritts-Store (B1) gemeldet und fließt in den Wochenrückblick.
- **Lernschutz**: die Karte zeigt nur, was die Vorlage und das Material enthalten, nie Teile einer Lösung.

## Offene Quelle (blockiert diese Aufgabe)

Eine Liste deiner Videodateien: Dateinamen und welche Einheit (z. B. „Unit 1.3 Boolean Functions Synthesis“) bzw. welches Projekt sie abdecken. Zwei Dateinamen als Beispiel reichen, um das Muster festzulegen.

## Betroffene Dateien

- `web/src/pages/learn.tsx`, neu `web/src/shell/learn_sheet.tsx`, neu `web/src/shell/video_player.tsx`
- neu `web/src/learn/units.ts` (Einheiten pro Projekt, ohne Videopfade), neu `web/src/learn/videos.ts` (Ordner lesen, Zuordnung)
- `components/src/stores/progress.store.ts` (Ereignis „Video gesehen“)
- `docs/mobil/videos.example.json`

## Nicht-Ziele

- Kein Herunterladen oder Einbetten fremder Videos.
- Keine Buchinhalte in der App.

## Aufteilung

Die Aufgabe läuft in zwei Teilen.

- **B3-K (Kern, Welle 2b, sofort, ohne Videoliste):** `web/src/learn/spec.ts` (Spezifikation und Schnittstelle aus dem Kopfkommentar der Vorlage im Paket `projects`), `web/src/learn/units.ts` (pro Projekt Titel und Buchkapitel; Projekt n gehört zu Kapitel n; keine erfundenen Einheiten- oder Videotitel), `web/src/learn/videos.ts` nur mit der Zuordnung über `videos.json` (das Namensmuster folgt mit der Videoliste), `docs/mobil/videos.example.json`. Keine Oberfläche. Kriterien 4, 5, K1, K2.
- **B3-O (Oberfläche, nach A2, A4 und Videoliste):** Namensmuster, Lern-Tab, Lern-Blatt, Videoplayer, Bild-in-Bild, Ereignis „Video gesehen“. Kriterien 1, 2, 3, 5, 6.

## Abnahmekriterien

Alle Befehle aus `web-ide/`.

1. Die Zuordnung ist unit-getestet: `videos.json` hat Vorrang; Namensmuster greift ohne `videos.json`; unbekannte Dateien werden ignoriert, nicht als Fehler gemeldet.
   Prüfung: `npm test -w web -- videos > "$TMPDIR/v.log" 2>&1; echo $?` → `0`.
2. Die Spezifikation stammt aus der Vorlage, auch wenn der Nutzer seine Datei geändert hat.
   Prüfung: Unit-Test in `learn_sheet.test.tsx`; `npm test -w web -- learn_sheet` → exit 0.
3. Am iPhone 15 öffnet `?` in der Werkstatt das Blatt mit Spezifikation und Hinweis „Video ablegen“ (ohne Videodateien).
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Lern-Karte"` → exit 0.
4. Das Beispielschema ist gültiges JSON.
   Prüfung: `node -e "JSON.parse(require('fs').readFileSync('docs/mobil/videos.example.json','utf8'))" && echo ok` → `ok`.
5. Validierung grün.
   Prüfung: `npm run check` → exit 0, `npm test` → exit 0.
6. Sichtprüfung (Hauptsession, Simulator): eine Testvideodatei per `xcrun simctl addmedia` bzw. Kopie in den App-Container unter `Documents/nand2tetris/Videos/` legen; Video spielt, Bild-in-Bild bleibt beim Wechsel in die Werkstatt sichtbar.
K1. (nur B3-K) `spec.ts` liefert für `Not`, `Mux16` und `CPU` die Beschreibung und die Pins aus der Vorlage, unabhängig vom Inhalt der Nutzerdatei, und nie Zeilen aus dem `PARTS:`-Teil.
   Prüfung: `npm test -w web -- spec > "$TMPDIR/s.log" 2>&1; echo $?` → `0`.
K2. (nur B3-K) `videos.ts` ordnet über `videos.json` zu und ignoriert Dateien ohne Eintrag, ohne Fehler zu melden.
   Prüfung: `npm test -w web -- videos > "$TMPDIR/v.log" 2>&1; echo $?` → `0`.
