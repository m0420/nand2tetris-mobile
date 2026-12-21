# L1 Lernen: die ersten drei Einheiten (1.1 bis 1.3)

Stand 2026-12-21. Eine Umsetzer-Session im Worktree, Zweig `mobile/l1-lektionen` ab `mobile/main`. Alle Pfade und Befehle ab `integration/`.

## Ziel

Im Tab „Lernen“ stehen drei Einheiten zu Kapitel 1. Jede führt Karte für Karte durch den Stoff, endet mit Fragen und merkt sich, dass sie erledigt ist. Nach 1.3 geht es mit einem Knopf zur Platine, wo `Not`, `And` und `Or` warten.

Inhalt, Kartenfolge und Fragen: [kapitel-1.md](../design/lektionen/kapitel-1.md), Abschnitte 1.1 bis 1.3 (18 Karten, 7 Fragen). Regeln für Inhalte: [lektionen/README.md](../design/lektionen/README.md).

## Vor dem Start

1. S1 (Schaltplan neu) ist committet. S1 ändert Bausteine, die hier wiederverwendet werden (`ui/eingangs_taste.tsx`).
2. `docs/design/lernkonzept.md`, `docs/design/lektionen/` und diese Datei sind committet, sonst fehlen sie im Worktree.

## Gestaltung

### Sprache

Quelle Englisch über Lingui, wie in der ganzen App (`DEVELOPMENT.md`, Internationalization). Code-Namen in Backticks, Fachbegriffe in Sternchen, Anzeige über `markiert()`. Die deutschen Wortlaute aus `kapitel-1.md` kommen mit [D1](d1-sprache.md) Stufe 2 in den Katalog. Pin- und Drahtnamen im Beispiel werden englisch: `door`, `window`, `armed`, `siren`, `open`.

### Dateien

| Datei | Aufgabe |
|---|---|
| neu `web/src/mobil/lektionen/typen.ts` | `Lektion`, `Karte` (`text`, `schalter`, `tabelle`, `code`), `Frage` |
| neu `web/src/mobil/lektionen/verzeichnis.ts` | Nummer, Kapitel und Titel je Einheit; einziger Teil im Start-Bündel |
| neu `web/src/mobil/lektionen/kapitel01.ts` | Karten und Fragen von 1.1 bis 1.3 |
| neu `web/src/mobil/lektionen/lektion.tsx`, `lektion.zustaende.tsx` | der Bildschirm einer Einheit, mit allen Zuständen für den Katalog |
| `web/src/mobil/nav/kurs.tsx` | Liste der Einheiten mit Erledigt-Zeichen statt des Platzhalters |
| `web/src/mobil/nav/geruest.tsx` | `einheit` öffnet die Lektion, nachgeladen wie die Werkbank; Sprung zur Platine |
| `components/src/stores/progress.store.ts` | `lessons?: Record<string, Day>` und `lessonDone(id)` |
| `web/src/learn/units.ts`, `units.test.ts` | löschen: leerer Platzhalter, von nichts benutzt |

Die Navigation kennt `einheit` schon (`nav/modell.ts`), die URL kodiert den Punkt in `1.1` (`nav/url.ts`).

### Karten

- Eine Karte je Bildschirm, „Weiter“ und „Zurück“, dazu der Stand („3 von 7“). „Weiter“ ist nie gesperrt.
- **Schalter und Tabelle rechnen mit einer reinen Funktion in den Daten** (`rechne(werte) → 0 | 1`). Kein Simulator im Bildschirm. Ein Test hält den HDL-Text der Code-Karte gegen die Funktion.
- **Vorhandenes nutzen:** `ui/eingangs_taste`, `ui/wahrheitstabelle` (Ausfüllen über `onZeile`, ein Tipp schaltet die Zelle weiter), `ui/code` (`marke` für die hervorgehobene Zeile), `ui/karte`, `ui/knopf`, `ui/fortschritt`, `ui/liste`. Was fehlt, entsteht in `ui/` (Regeln S8, S9).
- **Tabelle ausfüllen:** Sind alle Zellen gesetzt, werden falsche markiert. Die richtige Zahl wird nicht eingetragen.
- **Frage:** Eine falsche Antwort bietet „Zur Karte“ mit der Kartennummer aus `kapitel-1.md`. Danach geht es bei derselben Frage weiter.
- **Erledigt** ist eine Einheit, wenn alle ihre Fragen richtig beantwortet sind. Das zählt nicht für Serie, Tage oder Abzeichen.

### Ende von 1.3

Der Knopf „Not, And, Or bauen“ wechselt in den Tab „Bauen“ und öffnet die Platine von Kapitel 1. Er öffnet keinen Chip und nennt keine Bauteile.

## Nicht-Ziele

- Einstiegskarten, Einheiten 1.4 bis 1.7, Kapitel 2 und 3.
- Übungen (T1), Videos (B3).
- Lektionen auf „Weiter“-Karten von Bauplan oder Platine, Öffnen beim ersten Start.
- Deutsche Oberfläche (D1 Stufe 2).
- Alte Web-IDE.

## Abnahmekriterien

1. 1.1, 1.2 und 1.3 haben 4, 7 und 7 Karten und 2, 3 und 2 Fragen. Jede Frage hat eine gültige richtige Antwort und verweist auf eine vorhandene Karte.
   Prüfung: `npm test -w web -- lektionen` → exit 0.
2. Der HDL-Text der Code-Karte baut im Simulator und stimmt für alle 8 Belegungen mit `rechne` überein, auch mit vertauschten Zeilen.
   Prüfung: derselbe Befehl.
3. Lernschutz: Kein `CHIP`-Name in den Lektionen kommt in einem Kapitel-Manifest vor.
   Prüfung: derselbe Befehl, Test „Lernschutz“.
4. `lessonDone` schreibt nur `lessons`; `days` und `badges` bleiben. Ein alter Fortschritt ohne `lessons` lädt unverändert.
   Prüfung: `npm test -w components -- progress` → exit 0.
5. Weg durch die App: Lernen › 1.1, eine falsche Antwort führt zur Karte zurück, Abschluss setzt das Zeichen in der Liste, es übersteht einen Neustart. Am Ende von 1.3 landet der Knopf auf `bauen/platine/01`.
   Prüfung: `CI=true npm test -w e2e -- --project=iphone15 --grep "Lektion"` → exit 0.
6. Jede der 18 Karten passt am iPhone 15 bei Standardschrift ohne senkrechtes Scrollen.
   Prüfung: derselbe Befehl.
7. Die neuen Zustände bestehen die Wächter.
   Prüfung: `CI=true npm test -w e2e -- --project=iphone15 --grep "UI-Wächter|Einheit"` → exit 0.
8. Das Start-Bündel bleibt im Budget (≤ 120 kB gzip).
   Prüfung: `npm run leistung -w e2e` → exit 0.
9. Validierung grün.
   Prüfung: `npm run check` → exit 0, `npm test` → exit 0.
10. Die drei Einheiten lassen sich im iOS-Simulator mit dem Finger durchspielen, hell und dunkel.
    Prüfung: Sichtprüfung im iOS-Simulator.
