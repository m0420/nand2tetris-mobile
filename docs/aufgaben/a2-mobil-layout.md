# A2 Handy-Layout: Projekt-Navigation, Panel-Umschalter, Daumen-Laufleiste

Teil von [00-ueberblick.md](00-ueberblick.md). Welle 2, parallel zu A1 und A3. Hängt ab von A0.

## Ziel

Auf einem Bildschirm bis 600 px Breite ist jede Seite mit einer Hand bedienbar. Man navigiert nach Projekten, nicht nach Werkzeugen. Pro Seite ist genau ein Panel sichtbar; die wichtigsten Knöpfe liegen unten im Daumenbereich. Über 600 px bleibt alles wie heute.

## Gestaltung

- **Tab-Leiste unten** (nur Handy): `Projekte` | `Werkstatt` | `Lernen` | `Mehr`.
  - `Projekte`: Liste 01 bis 12 mit Titel. Tippen öffnet das Projekt mit seinen Dateien (aus `projects/src/base.ts`, z. B. `CHIP_PROJECTS`, `CHIP_ORDER`). Tippen auf eine Datei öffnet das passende Werkzeug mit dieser Datei. Fortschrittsanzeigen kommen in B1; hier nur Platzhalter-Slots ohne Logik.
  - `Werkstatt`: das zuletzt benutzte Werkzeug (heute `LAST_ROUTE_KEY` in `web/src/urls.tsx`).
  - `Lernen`: leere Seite mit Überschrift; Inhalt kommt in B3.
  - `Mehr`: alle Werkzeuge direkt (Hardware, CPU, Assembler, VM, Compiler, Bitmap, Umrechner), Anleitung, Einstellungen, Über.
  - Alle Projekte sind offen. Fehlen eigene Chips aus früheren Projekten, zeigt das Projekt einen neutralen Hinweis, dass dafür die Builtin-Versionen laufen.
- **Panel-Umschalter** oben auf jeder Werkzeugseite als Segment-Steuerung, zusätzlich Wischen nach links und rechts:
  - Hardware: `HDL | Pins | Test`
  - CPU: `ROM | RAM | Bildschirm`
  - Assembler: `Quelle | Ergebnis | Vergleich`
  - VM: `Code | Stack | Speicher`
  - Compiler: `Dateien | Code | Ausgabe`
  - Bitmap: unverändert einspaltig, nur Größen anpassen.
- **Laufleiste** unten über der Tab-Leiste, immer sichtbar: die Knöpfe der heutigen `components/src/runbar.tsx` (Schritt, Lauf, Pause, Reset, Tempo). Schalter, die selten gebraucht werden, wandern in ein Überlaufmenü.
- **Querformat** (Höhe bis 500 px): zwei Panels nebeneinander, Tab-Leiste und Laufleiste werden zu einer schmalen Seitenleiste.
- Mindestgröße aller Bedienelemente 44 × 44 px. Schriftgröße in Eingabefeldern mindestens 16 px, damit iOS nicht zoomt.
- Der Haltepunkt liegt an einer Stelle: ein SCSS-Mixin in `web/src/pages/page.scss`, das alle Seiten nutzen.

## Betroffene Dateien

- `web/src/shell/header.tsx`, neu `web/src/shell/tabbar.tsx`, `web/src/App.tsx` (Tab-Leiste statt Kopfzeile auf dem Handy)
- neu `web/src/pages/projects.tsx` und `web/src/pages/learn.tsx` (Platzhalter), Routen in `web/src/urls.tsx`
- neu `web/src/shell/segments.tsx` (Segment-Steuerung mit Wischen, ohne neue Abhängigkeit)
- `web/src/pages/{chip,cpu,asm,vm,compiler,bitmap}.tsx` und deren `.scss`, `web/src/pages/page.scss`
- `components/src/runbar.tsx` nur, falls die Laufleiste dort ein Überlaufmenü braucht
- neu `e2e/tests/mobile/layout.spec.ts`

## Nicht-Ziele

- Kein Editor-Umbau (A3), keine Fortschrittslogik (B1), keine Lerninhalte (B3), keine Haptik (B2).
- Kein Umbau der Desktop-Ansicht.

## Abnahmekriterien

Alle Befehle aus `web-ide/`. `layout.spec.ts` läuft im Projekt `iphone15` und prüft jede Route `/projects`, `/chip`, `/cpu`, `/asm`, `/vm`, `/compiler`, `/bitmap`, `/util` jeweils im Hoch- und im Querformat.

1. Kein horizontaler Überlauf (`document.documentElement.scrollWidth <= innerWidth`).
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "kein Überlauf"` → exit 0.
2. Jedes sichtbare `button`, `a`, `select`, `[role=tab]` misst mindestens 44 × 44 px.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Touch-Ziele"` → exit 0.
3. Auf Werkzeugseiten liegt die Laufleiste vollständig im Viewport, ohne Scrollen.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Laufleiste sichtbar"` → exit 0.
4. Der Panel-Umschalter zeigt genau ein Panel; Wischen nach links wechselt zum nächsten.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Segmente"` → exit 0.
5. Eingabefelder haben mindestens 16 px Schriftgröße.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Schriftgröße"` → exit 0.
6. Projekt 01 → Datei `Mux` öffnet den Hardware-Simulator mit `Mux.hdl`.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Projekt öffnet Werkzeug"` → exit 0.
7. Alle bestehenden Desktop-Tests bleiben grün.
   Prüfung: `npm test -w e2e -- --project=chromium > "$TMPDIR/e2e.log" 2>&1; echo $?` → `0`.
8. Validierung grün.
   Prüfung: `npm run check > "$TMPDIR/c.log" 2>&1; echo $?` → `0`, `npm test > "$TMPDIR/t.log" 2>&1; echo $?` → `0`.
9. Neue Texte sind mit Lingui-Makros umschlossen.
   Prüfung: `npm run extract -w web > "$TMPDIR/x.log" 2>&1; grep -E "en-PL" "$TMPDIR/x.log"`; Prüfer sichtet zusätzlich die neuen `.tsx`-Dateien auf unumschlossene Texte.
