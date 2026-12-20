# Welle 0: Framework und Prüfungen vor K0 bis K7

Stand 2026-12-20, Zweig `mobile/architektur`. Welle 0 baut das, was [framework.md](framework.md) und [qualitaet.md](qualitaet.md) festlegen, bevor die K-Aufgaben aus [../design/umsetzung.md](../design/umsetzung.md) beginnen. Jede Aufgabe folgt dem Ablauf aus [../aufgaben/00-ueberblick.md](../aufgaben/00-ueberblick.md): Umsetzer in eigener Session und eigenem Zweig `mobile/w0-<kurzname>`, Kriterien bleiben unverändert, Prüfer `evaluator` erst nach grünen Tests. Alle Befehle laufen aus `web-ide/`. Logs gehen nach `"$TMPDIR/<name>.log"`; gelesen wird nur das Ende.

`umsetzung.md` bleibt unverändert. Was die K-Aufgaben zusätzlich erfüllen müssen, steht in Abschnitt 3 dieses Dokuments; der Planer übernimmt es in die jeweilige Aufgabendatei.

## 1. Reihenfolge und Parallelität

| Gruppe | Aufgaben | Hängt ab von | Parallel? |
|---|---|---|---|
| A | W0-1 Token-Generator · W0-2 Biome-Regeln · W0-5 Zustand und Navigationsmodell · W0-7 Kapitel-Manifest · W0-8 Leistungslauf | – | ja, alle fünf; Dateien getrennt |
| B | W0-3a Gerüst und Inhalt · W0-3b Bedienung · W0-4 Ebenen und Gesten · W0-9 Symbole und Assets · W0-10 Test-Locale „lang“ | W0-1 und W0-2 gemergt | ja, alle fünf; Dateien getrennt (kein gemeinsamer Index in `ui/`) |
| C | W0-6 Katalog und Katalog-Lauf | Gruppe B gemergt | – |

Danach beginnt Welle 1 aus `umsetzung.md` (K0, K2, K7). K2 und K7 brauchen das Blatt aus W0-4, deshalb startet Welle 1 erst nach Gruppe C.

Gemeinsam berührte Dateien, die beim Mergen kurz abzugleichen sind: `web/package.json` (Skripte aus W0-1 und W0-10), `e2e/package.json` (Skripte aus W0-6 und W0-8, Abhängigkeit aus W0-6). Sonst berühren sich die Aufgaben nicht.

## 2. Aufgaben

### W0-1 Token-Generator und Bewegung

**Ziel.** `docs/design/tokens.json` und die Ergänzungen aus framework.md 4.2 stehen als CSS-Variablen und als TypeScript-Literaltypen bereit; `dauer(name)` liefert jede Dauer und beachtet „Bewegung reduzieren“.

**Dateien.** neu `web/scripts/tokens.mjs`, neu und erzeugt `web/src/mobil/theme/tokens.gen.css` und `tokens.gen.ts`, neu `web/src/mobil/theme/bewegung.ts`, neu `web/src/mobil/theme/tokens.test.ts`, `web/package.json` (Skript `tokens`).

**Nicht-Ziele.** Kein `theme.ts` und keine Einstellung „Darstellung“ (das bleibt K0). Keine Änderung an `docs/design/`. Kein SCSS.

**Abnahmekriterien.**

1. `npm run tokens -w web` erzeugt beide Dateien; ein zweiter Lauf ändert nichts.
   Prüfung: `npm run tokens -w web > "$TMPDIR/w01.log" 2>&1 && git diff --exit-code web/src/mobil/theme/; echo $?` → `0`.
2. Der Drift-Test schlägt fehl, wenn `tokens.json` und die erzeugten Dateien auseinanderlaufen, und nennt in der Meldung den Befehl `npm run tokens -w web`.
   Prüfung: `npm test -w web -- tokens --reporter=verbose > "$TMPDIR/w01t.log" 2>&1; echo $?` → `0`; `grep -c "Drift" "$TMPDIR/w01t.log"` → mindestens `1`.
3. Jede Farbe steht in Hell und Dunkel mit dem Wert aus `tokens.json` (K0-Kriterium 1, vorgezogen).
   Prüfung: im selben Lauf, Testname beginnt mit `Farbe`.
4. `dauer()` liefert unter reduzierter Bewegung und bei ausgeschalteten Animationen 0 für alle Dauern außer `tap`; `tokens.gen.css` setzt dieselben Variablen unter `@media (prefers-reduced-motion: reduce)` und `[data-bewegung="aus"]` auf `0ms`.
   Prüfung: im selben Lauf, Testnamen beginnen mit `reduziert`; `grep -c "reduziert" "$TMPDIR/w01t.log"` → mindestens `2`.
5. `tokens.gen.ts` exportiert die Typen `Farbe`, `Abstand`, `Radius`, `Dauer`, `Schriftart`, `Groesse`.
   Prüfung: `grep -cE "export type (Farbe|Abstand|Radius|Dauer|Schriftart|Groesse) " web/src/mobil/theme/tokens.gen.ts` → `6`.
6. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Haiku.

### W0-2 Biome-Regeln

**Ziel.** Die Regeln S1 bis S14 aus qualitaet.md 3.1 laufen in `npm run check` und sind mit Beispielen belegt.

**Dateien.** neu `biome/regeln/*.grit`, `biome.json` (`plugins`, `css.parser.cssModules`, `css.linter.enabled`, `files.includes` um `**/src/mobil/**/*.css`), neu `biome/beispiele/` (je Regel eine schlechte und eine gute Datei unter einem Pfad, der wie `src/mobil/...` aussieht), neu `biome/pruefe-regeln.mjs`, `package.json` (Skript `check:regeln`, Teil von `check`).

**Nicht-Ziele.** Keine Regel für Dateien außerhalb von `web/src/mobil/`. Keine Änderung an bestehenden Lint-Regeln. Keine eigene Lint-Bibliothek neben Biome.

**Hinweise aus dem Spike.** Ausnahmen für Ordner über `not $filename <: r".*/mobil/ui/.*"` in der Regel, nicht über `overrides`. Regex mit nicht fangenden Gruppen `(?:…)`. Plugins greifen auf `.module.css` mit Verschachtelung.

**Abnahmekriterien.**

1. Jede schlechte Beispieldatei erzeugt genau die Meldung ihrer Regel; jede gute erzeugt keine.
   Prüfung: `npm run check:regeln > "$TMPDIR/w02.log" 2>&1; echo $?` → `0`; `grep -c "^ok S" "$TMPDIR/w02.log"` → `14`.
2. Die Beispiele zählen nicht im normalen Lint.
   Prüfung: `npm run check:lint > "$TMPDIR/w02l.log" 2>&1; echo $?` → `0`.
3. `npm run check` bleibt unter 5 s.
   Prüfung: `/usr/bin/time -p npm run check 2> "$TMPDIR/w02z.log" >/dev/null; awk '/^real/{print ($2<5)}' "$TMPDIR/w02z.log"` → `1`.
4. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

### W0-3a Grundbausteine: Gerüst und Inhalt

**Ziel.** Die Bausteine aus framework.md 5.1 und 5.2 und `schrift.ts` (Dynamic Type, framework.md 9.1) gibt es, jeder mit Zustandsliste.

**Dateien.** neu `web/src/mobil/ui/` für `bildschirm`, `navigationsleiste`, `tab_leiste`, `stapel` (mit `Reihe`, `Raster`), `abschnitt`, `text`, `code`, `karte`, `liste` (mit `Zeile`), `pin`, `baustein`, `leerzustand`, `fehler`, `laden`, `fortschritt`, je `.tsx`, `.module.css`, `.zustaende.tsx`; neu `web/src/mobil/theme/schrift.ts`; neu `web/src/mobil/struktur.test.ts` (E2); neu `web/src/mobil/ui/laden.test.tsx` (E10).

**Nicht-Ziele.** Keine Seiten, keine Navigation, kein `Symbol` (W0-9; bis dahin nimmt `Leerzustand` ein `ReactNode`). Keine Werte außerhalb der Tokens.

**Abnahmekriterien.**

1. Jede `ui/*.tsx` hat `*.module.css` und `*.zustaende.tsx`; `ui/` importiert nichts aus Seiten oder Stores.
   Prüfung: `npm test -w web -- struktur > "$TMPDIR/w03a.log" 2>&1; echo $?` → `0`.
2. `Laden` zeigt sich erst nach 300 ms und bleibt mindestens 500 ms.
   Prüfung: `npm test -w web -- laden` → exit 0.
3. `schrift.ts` setzt `data-schrift="ax"` ab einer Wurzelgröße über 23 px.
   Prüfung: `npm test -w web -- schrift` → exit 0.
4. Keine Regelverletzung (S1 bis S14). Prüfung: `npm run check` → exit 0.
5. Validierung grün. Prüfung: `npm test` → exit 0.

**Modell.** Sonnet.

### W0-3b Grundbausteine: Bedienung

**Ziel.** Die Bausteine aus framework.md 5.3 gibt es, jeder mit Zustandsliste.

**Dateien.** neu `web/src/mobil/ui/` für `knopf`, `segment`, `schalter`, `eingabe`, `tastaturzeile` (nur die Leiste, ohne Inhalt aus K2), `toast`, je `.tsx`, `.module.css`, `.zustaende.tsx`; neu `web/src/mobil/ui/knopf.test.tsx` (E9).

**Nicht-Ziele.** Kein Inhalt der Tastaturzeile (K2). Toast wird nur dargestellt; die Verwaltung (einer zur Zeit) liegt in W0-4.

**Abnahmekriterien.**

1. Ein zweiter Druck auf `Knopf`, solange das Promise des ersten läuft, löst nichts aus; der Knopf trägt so lange `aria-busy="true"`.
   Prüfung: `npm test -w web -- knopf > "$TMPDIR/w03b.log" 2>&1; echo $?` → `0`.
2. `Knopf` mit `nurSymbol` ohne `label` ist ein Typfehler.
   Prüfung: eine Datei `knopf.typtest.tsx` mit `// @ts-expect-error` vor dem Aufruf ohne `label`; `npm run check` → exit 0.
3. `Eingabe` hat Schriftgröße ≥ 16 px, `enterkeyhint` ist Pflicht-Prop, `autocorrect="off"`, `autocapitalize="off"`, `spellcheck={false}`.
   Prüfung: `npm test -w web -- eingabe` → exit 0.
4. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

### W0-4 Ebenen und Gesten

**Ziel.** Blätter, Modale und Toasts laufen über einen zentralen Stapel mit Fokusführung, `inert` und Schließen per Wischen, Abdeckung, Knopf und Zurück (framework.md 5.4, 8.3).

**Dateien.** neu `web/src/mobil/ebenen/` (`modell.ts`, `blatt.ts` für die Stufen, `geste.ts`, `ebenen_wurzel.tsx`, `blatt.tsx`, `modal.tsx`, `*.module.css`, `*.zustaende.tsx`, Tests).

**Nicht-Ziele.** Kein `<dialog>.showModal()`. Keine Gestenbibliothek. Keine Navigation (W0-5 fragt nur `hatModal()`).

**Abnahmekriterien.**

1. Reducer-Regeln: dieselbe `id` zweimal öffnet einmal; ein Modal über einem Modal ohne `erlaubtDarueber` ersetzt es; Schließen eines tieferen Eintrags schließt alle darüber; das dauerhafte Blatt zählt nicht als Modal.
   Prüfung: `npm test -w web -- ebenen > "$TMPDIR/w04.log" 2>&1; echo $?` → `0`.
2. Zufallstest mit festem Startwert, 1000 Folgen: höchstens ein Modal oben, keine doppelte `id`.
   Prüfung: im selben Lauf, Testname beginnt mit `Zufall`.
3. Gestenreducer erkennt Tippen, langen Druck (500 ms), Ziehen ab 10 pt und Wischen nach Tempo; `cancel` setzt zurück.
   Prüfung: `npm test -w web -- geste` → exit 0.
4. Beim Schließen geht der Fokus an den Auslöser zurück, und kein Element trägt danach `inert`.
   Prüfung: `npm test -w web -- fokus` → exit 0 (jsdom; die Laufzeitprüfung F2 folgt in W0-6).
5. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

### W0-5 Zustand und Navigationsmodell

**Ziel.** `useAutomat`, Generationszähler, `useBildschirmZustand` und der reine Navigationsreducer mit URL-Spiegel stehen bereit (framework.md 6, 8.1).

**Dateien.** neu `web/src/mobil/zustand/` (`automat.ts`, `generation.ts`, `bildschirm_zustand.ts`, Tests), neu `web/src/mobil/nav/modell.ts`, `nav/url.ts`, Tests.

**Nicht-Ziele.** Keine Darstellung von Tabs oder Stapeln (K1). Keine Änderung an `App.tsx` oder `progress.store.ts`.

**Abnahmekriterien.**

1. Ergebnisse mit alter Generation werden verworfen.
   Prüfung: `npm test -w web -- generation > "$TMPDIR/w05.log" 2>&1; echo $?` → `0`.
2. Navigationsreducer: Stapel je Tab, Zurück fragt zuerst `hatModal`, Tippen auf den aktiven Tab springt zur Wurzel, `zurueckBis`, `ersetzen`.
   Prüfung: `npm test -w web -- nav` → exit 0.
3. URL hin und zurück: Jeder Zustand ergibt eine URL, aus der derselbe Zustand entsteht; nur `replaceState`.
   Prüfung: im selben Lauf, Testname beginnt mit `URL`; `grep -rn "pushState" web/src/mobil | grep -v "\.test\." | wc -l` → `0`.
4. `useBildschirmZustand` speichert unter `/mobil/bildschirm/<schluessel>` in `localStorage` und liest beim Mounten.
   Prüfung: `npm test -w web -- bildschirm_zustand` → exit 0.
5. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

### W0-6 Katalog und Katalog-Lauf

**Ziel.** Die Katalogseite zeigt jeden Grundbaustein in jedem Zustand, und der Katalog-Lauf prüft Z1 bis Z8, F2, F3 und B2 bis B4 auf dem iPhone-15-Profil (qualitaet.md 5, 6, 7).

**Dateien.** neu `web/src/mobil/katalog/` (Seite, `window.__katalog`), Einstieg in `web/src/App.tsx` nur im Dev-Server und im Modus `katalog`, neu `e2e/tests/mobile/katalog.spec.ts`, neu `e2e/tests/mobile/ebenen.spec.ts`, neu `e2e/katalog/pruefungen.ts` (die Funktionen für `page.evaluate`), `e2e/package.json` (Skript `katalog`, Abhängigkeit `@axe-core/playwright`).

**Nicht-Ziele.** Kein Bildvergleich. Keine Prüfung der alten Seiten unter `web/src/pages/` (die deckt `layout.spec.ts` ab).

**Abnahmekriterien.**

1. Jede `*.zustaende.tsx` erscheint im Katalog.
   Prüfung: `npm test -w web -- katalog` → exit 0 (vergleicht `import.meta.glob` mit `__katalog.zustaende()`).
2. Der Katalog-Lauf ist grün in vier Varianten (Hell 17, Dunkel 17, Hell 23 mit `lang`, Hell 53 mit `lang`).
   Prüfung: `npm run katalog -w e2e > "$TMPDIR/w06.log" 2>&1; echo $?` → `0`.
3. Jede Prüfung findet einen absichtlich eingebauten Fehler: Der Katalog hat den Zustand `__fehlerprobe` je Prüfung (nur mit `?fehlerprobe=1`), und der Lauf mit `KATALOG_FEHLERPROBE=1` meldet für jede Prüfung Z1 bis Z8 mindestens einen Fund.
   Prüfung: `KATALOG_FEHLERPROBE=1 npm run katalog -w e2e > "$TMPDIR/w06p.log" 2>&1; grep -cE "^Fund Z[1-8]" "$TMPDIR/w06p.log"` → mindestens `8`.
4. Ebenen: F2 und F3.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Ebenen"` → exit 0.
5. Der Lauf bleibt unter 60 s.
   Prüfung: `grep -E "passed \(([0-9]+(\.[0-9]+)?s)\)" "$TMPDIR/w06.log"` zeigt höchstens `60s`.
6. Die Katalogseite ist nicht im iOS-Build.
   Prüfung: `npm run build:ios -w web > "$TMPDIR/w06i.log" 2>&1; grep -rl "__katalog" web/build/assets | wc -l` → `0`.
7. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

### W0-7 Kapitel-Manifest

**Ziel.** Das Manifest für Kapitel 1 und die Typen aus framework.md 7 stehen bereit und sind geprüft.

**Dateien.** neu `web/src/mobil/kapitel/` (`typen.ts`, `index.ts`, `01.ts`, `werkzeuge.ts`, `manifest.test.ts`).

**Nicht-Ziele.** Keine Darstellung. Keine Manifeste für Kapitel 2 bis 12 außer dem Gerüst mit `werkzeug` und leeren `gruppen`. `wiederIn` nennt nur Kapitelnummern, keine Bauteile.

**Abnahmekriterien.**

1. Die Chips der Gruppen von Kapitel 1 sind genau die von `CHIP_PROJECTS["01"]`, in derselben Reihenfolge; jeder hat einen Auftrag; `wiederIn` enthält nur Kapitel > 1.
   Prüfung: `npm test -w web -- manifest > "$TMPDIR/w07.log" 2>&1; echo $?` → `0`.
2. Texte sind `msg`-Deskriptoren.
   Prüfung: `grep -c "msg\`" web/src/mobil/kapitel/01.ts` → mindestens die Zahl der Chips plus Gruppen.
3. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Haiku.

### W0-8 Leistungslauf

**Ziel.** L1 bis L6 aus qualitaet.md 8 laufen als eigener Playwright-Lauf gegen den Produktions-Build. Bis K5 die Platine liefert, misst L1 `/projects`.

**Dateien.** neu `e2e/tests/leistung/*.spec.ts`, `e2e/playwright.config.ts` (Projekt `leistung` mit iPhone-15-Profil und `webServer` für `vite preview`), `e2e/package.json` (Skript `leistung`).

**Nicht-Ziele.** Keine Optimierung der App. Keine Messung im Dev-Server.

**Abnahmekriterien.**

1. Der Lauf misst L1, L2 und L6 und schreibt die Mediane aus drei Läufen in die Ausgabe.
   Prüfung: `npm run leistung -w e2e > "$TMPDIR/w08.log" 2>&1; echo $?` → `0`; `grep -cE "^L[126] " "$TMPDIR/w08.log"` → `3`.
2. L3, L4 und L5 sind als `test.fixme` mit Verweis auf K3 und K6 angelegt.
   Prüfung: `grep -c "fixme" e2e/tests/leistung/*.spec.ts | awk -F: '{s+=$2} END{print s}'` → mindestens `3`.
3. Der normale e2e-Lauf nimmt die Leistungstests nicht mit.
   Prüfung: `npm test -w e2e -- --project=iphone15 --list 2>/dev/null | grep -c leistung` → `0`.
4. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

### W0-9 Symbole und Assets

**Ziel.** `<Symbol name>` mit typisierter Liste und die Asset-Prüfung E8.

**Dateien.** neu `web/src/mobil/assets/symbole/` (die im Prototyp `docs/design/prototyp/index.html` eingebetteten Symbole, als einzelne SVG mit `currentColor`), neu `web/src/mobil/ui/symbol.tsx`, `.module.css`, `.zustaende.tsx`, neu `web/src/mobil/assets.test.ts`.

**Nicht-Ziele.** Keine Änderung am App-Symbol selbst. Material Symbols bleibt für alte Seiten.

**Abnahmekriterien.**

1. Ein unbekannter Symbolname ist ein Typfehler.
   Prüfung: `symbol.typtest.tsx` mit `// @ts-expect-error`; `npm run check` → exit 0.
2. App-Symbol 1024 × 1024 ohne Alphakanal; `logo_192.png` und `logo_512.png` in Nenngröße; jedes SVG hat `viewBox` und nur `currentColor` als Farbe.
   Prüfung: `npm test -w web -- assets > "$TMPDIR/w09.log" 2>&1; echo $?` → `0`.
3. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Haiku.

### W0-10 Test-Locale „lang“

**Ziel.** Eine nur für Tests aktivierbare Locale mit 40 % längeren Texten und je Satz einem Wort von 24 Zeichen (framework.md 9.2).

**Dateien.** neu `web/scripts/lang_locale.mjs`, `web/lingui.config.ts` oder ein eigener Test-Katalog unter `web/src/mobil/katalog/`, `web/package.json` (Skript), Test.

**Nicht-Ziele.** Die Locale erscheint nicht in der App und nicht im iOS-Build. Keine Übersetzungen.

**Abnahmekriterien.**

1. Jeder Text der Locale ist mindestens 1,4-mal so lang wie die Quelle und enthält ein Wort mit ≥ 24 Zeichen.
   Prüfung: `npm test -w web -- lang_locale > "$TMPDIR/w10.log" 2>&1; echo $?` → `0`.
2. Nicht im iOS-Build.
   Prüfung: `npm run build:ios -w web > "$TMPDIR/w10i.log" 2>&1; grep -rl "lang_locale\|LANGLANGLANG" web/build/assets | wc -l` → `0` (die Locale enthält ein Merkwort `LANGLANGLANG`).
3. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## 3. Zusätzliche Kriterien für K0 bis K7

Diese Kriterien kommen zu denen aus `umsetzung.md` hinzu. Für jede K-Aufgabe, die `web/src/mobil/` berührt, gilt außerdem: `npm run katalog -w e2e` → exit 0, und jeder neue Bildschirm hat einen Katalog-Eintrag mit seinen Zuständen.

### K0 Token und Theme

- Statt `tokens.scss` nutzt K0 die erzeugten Dateien aus W0-1. Kriterien 1 und 3 sind damit schon erfüllt; K0 prüft sie mit denselben Befehlen weiter.
  Prüfung: `test ! -e web/src/mobil/theme/tokens.scss; echo $?` → `0`.
- `theme.ts` setzt zusätzlich `data-kontrast="mehr"` bei `prefers-contrast: more` und `data-bewegung="aus"`, wenn Animationen ausgeschaltet sind.
  Prüfung: `npm test -w web -- theme` → exit 0.
- Modell bleibt Haiku.

### K1 App-Gerüst und Navigation

- Tabs und Stapel nutzen den Reducer aus W0-5; Bildschirme bestehen aus `Bildschirm`, `Navigationsleiste`, `TabLeiste`.
  Prüfung: `grep -rn "react-router" web/src/mobil | wc -l` → `0` (zusätzlich S13 in `npm run check`).
- Zurück schließt zuerst eine offene Ebene, dann den Bildschirm; unter dem obersten Bildschirm bleibt der Zustand erhalten (Scrollposition, Eingabe).
  Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Navigation Zustand bleibt"` → exit 0.
- Alte Werkzeuge erscheinen in der Hülle `WerkzeugBildschirm`.
  Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Werkzeugkasten"` → exit 0.
- L1 misst ab jetzt den neuen Start (Bauen-Tab) und bleibt ≤ 600 ms.
  Prüfung: `npm run leistung -w e2e` → exit 0.

### K2 Text-Editor und Tastaturzeile

- Die Tastaturzeile füllt den Grundbaustein `Tastaturzeile` aus W0-3b und baut keine eigene Leiste.
- Das Bauteil-Blatt öffnet über `ebenen/` als Blatt, nicht als eigenes Overlay; es ist in F2 enthalten.
  Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Ebenen"` → exit 0, mit einem Testfall `Bauteil-Blatt`.
- Die Bauteilliste kommt aus `allowedParts` in deren Reihenfolge (Lernschutz).
  Prüfung: im Unit-Test `tastaturzeile`, Testname beginnt mit `Reihenfolge`.

### K3 Werkbank, Blatt und Testlauf

- Das Werkbank-Blatt ist das dauerhafte Blatt aus W0-4 mit den Stufen 96 / 46 % / groß; die Reiter kommen aus `blattReiter` des Manifests.
- Der Testlauf ist ein Automat mit Generationszähler (framework.md 8.1). Ein zweites „Testen“ während eines Laufs oder ein Abbruch zeigt nie das Ergebnis des alten Laufs.
  Prüfung: `npm test -w web -- testlauf` → exit 0, mit Testnamen `Abbruch` und `Neustart`.
- Fehlertexte sind `msg`-Deskriptoren.
- Katalog-Einträge für die Werkbank: leer, Syntaxfehler, läuft, rot mit erster Abweichung, grün.
- Leistung: L4 ≤ 1 s und L3 beim Blatt-Ziehen aus `fixme` lösen.
  Prüfung: `npm run leistung -w e2e > "$TMPDIR/k3l.log" 2>&1; grep -cE "^L[34] " "$TMPDIR/k3l.log"` → `2`.

### K4 Schaltplan-Editor

- Gesten nutzen den Gestenreducer aus W0-4; „Verbinden“ ist ein Automat mit Unit-Test.
  Prüfung: `npm test -w web -- verbinden` → exit 0.
- Signaldauern nur über `dauer("signal-step")` und `dauer("signal-max")` (S11 in `npm run check`).
- Pins und Drahtenden haben eine Trefferfläche ≥ 44 pt auch bei der kleinsten Zoomstufe, die Bedienung erlaubt (Rückmeldung des Nutzers: griffigere Pins). Unter dieser Zoomstufe sind Pins nicht antippbar.
  Prüfung: Katalog-Lauf Z4 mit dem Zustand `schaltplan-klein`.
- Katalog-Einträge: leer, Bausteine ohne Drähte, verbunden, Quelle gewählt, gesperrt bei Syntaxfehler.
- L3 während des Signallaufs.

### K5 Platine, Bauplan und Ich

- Platine und Bauplan lesen Gruppen, Chips und Grundstein nur aus dem Manifest.
  Prüfung: `grep -rnE "\"(Not|And|Or|Xor|Mux|DMux)\"" web/src/mobil/platine web/src/mobil/bauplan | grep -v "\.test\." | wc -l` → `0`.
- AX5: Platine und Ich ohne Überlauf bei 53 px (Z1); das AX-Layout folgt der Vorgabe der Designer-Session.
- L1 misst bis „Platine sichtbar“ und bleibt ≤ 600 ms.
- Einstellungen in „Ich“ nutzen `Schalter`, `Liste`, `Zeile`; die Sicherung und der Spiegel (A4) bleiben dort erreichbar.

### K6 Rückmeldung und Abschluss-Moment

- „Kommt wieder vor in Kapitel …“ liest `wiederIn` aus dem Manifest.
  Prüfung: `grep -rn "CHIP_USES" web/src | wc -l` → `0`.
- Stempel, Tintenlinien und Staffelung nehmen Dauern nur aus `dauer()`; unter reduzierter Bewegung erscheint die Karte ohne Bewegung (B3).
- Der Abschluss ist ein Automat (verborgen, Stempel, Karte); Doppeltipp auf „Zur Platine“ navigiert einmal.
- L5 ≤ 1,5 s aus `fixme` lösen.

### K7 Übrige Tastenkürzel ersetzen

- `components/` liefert für die Hack-Tastatur nur Inhalt und Zustand; `web/` legt ihn in ein `Blatt` aus `ebenen/`, weil `components/` nicht aus `web/` importieren darf.
  Prüfung: `grep -rnE "position:\s*fixed|createPortal" components/src/chips/keyboard* | wc -l` → `0`.
- Die Hack-Tastatur ist in F2 enthalten (öffnen, Fokus, schließen, Fokus zurück).
- Adressfeld und Bitzeile haben Schrift ≥ 16 px und Ziele ≥ 44 pt.
  Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Schriftgröße|Touch-Ziele"` → exit 0 (vorhandene Prüfungen aus `layout.spec.ts`).

## 4. Offene Fragen

1. **Token-Lücken.** Erledigt (Design `774951e`): Alle Werte aus framework.md 4.2 stehen in `tokens.json`, neu sind die Gruppen `type`, `stroke`, `shadow`, `size`, `opacity`, `color-more`, `dynamic-type`. Eine `tokens.ergaenzung.json` entfällt.
2. **`row-stagger`.** Erledigt: `row-stagger` 120, `row-stagger-long` 30, `row-stagger-threshold` 8, `row-stagger-max` 1500 (englische Schlüssel wie im Rest von `tokens.json`).
3. **AX-Layouts.** Erledigt: `docs/design/theme.md` Abschnitt „Große Schrift“. Leisten wachsen höchstens 1,35×, langer Druck zeigt eine Großansicht; die Platine wird bei AX zur Liste; Schaltplan-Zoom bis 300 %.
4. **Katalog im iOS-Build.** Entschieden 2026-12-20: nur im Dev-Server, nicht in der App. W0-6 Kriterium 6 bleibt.
5. **`vmThreads` für `web`-Tests.** Würde die 53–60 % jsdom-Aufbau teilen. Nicht nötig für die Budgets; eine eigene kleine Aufgabe, wenn die Tests langsamer werden.
