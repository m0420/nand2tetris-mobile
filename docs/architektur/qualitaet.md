# Prüfung der mobilen Oberfläche

Stand 2026-12-20, Zweig `mobile/architektur`. Dieses Dokument legt fest, welche Prüfungen die neue Oberfläche unter `web/src/mobil/` bewachen, mit Befehl, Zeitbudget und Art. Das Framework steht in [framework.md](framework.md), die Aufgaben zum Einrichten in [welle-0.md](welle-0.md).

## 0. Grundsätze

- **Kein Bildvergleich.** Entscheidung des Nutzers: „kein bildvergleich, linting tests müssen das performant testen können“. Sichtbare Fehler fangen Regeln ab: statisch im Quelltext und zur Laufzeit an berechneten Stilen und Geometrie. Bilder sieht nur der Mensch in der Sichtprüfung (Stufe 6).
- **Erst die eigenen Werkzeuge.** Biome mit GritQL-Plugins, TypeScript-Typen, Vitest, Playwright. Einzige neue Abhängigkeit: `@axe-core/playwright` in `e2e/` (vom Nutzer bestätigt).
- **Nur Mobil.** Laufzeitprüfungen laufen nur mit `--project=iphone15` (Playwright, WebKit, iPhone-15-Profil).
- **Statisch vor Laufzeit.** Was der Quelltext verraten kann, prüft Stufe 1 in Sekunden. Zur Laufzeit wird nur geprüft, was erst im gerenderten Zustand sichtbar ist.
- **Logs in Dateien.** Alle Befehle unten leiten ihre Ausgabe nach `"$TMPDIR/<name>.log"` um; gelesen wird nur `tail -n 40` oder `grep -n`.

## 1. Gemessene Laufzeiten heute

Gemessen am 2026-12-20 auf dem Entwicklungsrechner (12 Kerne), Stand `cfe84a5`. Alle Läufe mit Exit 0.

| Befehl | Zeit | Anmerkung |
|---|---|---|
| `npm run check:format` | 1 s | Biome |
| `npm run check:lint` | < 1 s | Biome, 393 Dateien, 66 ms reine Lintzeit |
| `npm run check` | 3 s (kalt), 2 s (warm) | Format, Typen (`tsc --build`, TypeScript 7), Lint |
| `npm test` | 25 s | Davon `simulator` 10,5 s, `components` 1,7 s, `web` 2,2 s, Vite-Build 1,9 s, Rest Bau der Bibliotheken |
| `npm test -w web` | 3 s | 19 Dateien, 93 Tests; jsdom-Aufbau ist 53–60 % davon |
| `npm test -w components` | 2 s | |
| `CI=1 npm test -w e2e -- --project=iphone15 --retries=0 --grep-invert @ist` | 113 s | 85 Tests, 3 Worker, mit Start des Dev-Servers; langsamste: Abschluss-Karte 3,4 s, Not über Symbolleiste 3,3 s, kein Monaco 2,5 s |
| Start des Produktions-Builds bis `/projects` sichtbar | 447 ms kalt, 241–257 ms warm | WebKit iPhone 15, `vite preview`, 5 Läufe; `DOMContentLoaded` 104–200 ms |
| Spike: 4 GritQL-Regeln auf 4 Dateien | 0,6 s | überwiegend Start von `npx`; im vorhandenen `biome check` ohne eigenen Start |

Der Haupt-Bundle `index-*.js` ist heute 104 kB gzip, `builder-*.js` 41 kB, `Page.context-*.js` 35 kB.

## 2. Stufen im Überblick

| Stufe | Art | Befehl | Budget | Wann |
|---|---|---|---|---|
| 1 Statisch | statisch | `npm run check` | ≤ 5 s (heute 3 s, Plugins geschätzt + 1 s) | jede Änderung |
| 2 Einheit | statisch + Logik | `npm test -w web` | ≤ 6 s (heute 3 s) | jede Änderung |
| 3 Katalog-Lauf | Laufzeit | `npm run katalog -w e2e` | ≤ 60 s (geschätzt) | jede Änderung an `mobil/` |
| 4 Abläufe | Laufzeit | `npm test -w e2e -- --project=iphone15` | ≤ 3 min (heute 113 s) | vor dem Merge |
| 5 Leistung | Laufzeit | `npm run leistung -w e2e` | ≤ 45 s (geschätzt) | vor dem Merge |
| 6 Sichtprüfung | Mensch im Simulator | – | – | je Welle |

Die Validierungstore aus `DEVELOPMENT.md` (`npm run check`, `npm test`) bleiben. Stufe 3 wird ab W0-6 zum festen Abnahmekriterium jeder K-Aufgabe, die `mobil/` berührt.

## 3. Stufe 1: statisch

### 3.1 Biome-Regeln (GritQL)

Biome 2 lädt GritQL-Plugins aus der Konfiguration. Der Spike unter dem Scratchpad hat gezeigt: Die Regeln greifen auf `.module.css` mit Verschachtelung und auf TSX; eine Ausnahme für einen Ordner geht nur in der Regel selbst über `$filename`, nicht über `overrides`; Regex in GritQL braucht nicht fangende Gruppen `(?:…)`. Die Regeln liegen in `biome/regeln/*.grit` und stehen in `biome.json` unter `plugins`. `files.includes` bekommt `**/src/mobil/**/*.css`.

| ID | Regel | Gilt für | Verhindert |
|---|---|---|---|
| S1 | Keine Rohfarbe: `#…`, `rgb(`, `hsl(` in einem Wert | `mobil/**/*.css` außer `theme/tokens.gen.css` | Farben neben den Tokens |
| S2 | Keine Rohzahl mit Einheit (`px`, `pt`, `rem`, `em`, `ms`, `s`, `deg`) außer `0` | wie S1 | Abstände, Größen, Radien, Dauern neben den Tokens |
| S3 | Kein `font-family`, `font-size`, `line-height`, `font-weight` außer über `var(--schrift-…)` | wie S1 | Schrift neben der Typo-Skala |
| S4 | Kein `z-index` außer `var(--ebene-…)` | wie S1 | Stapelfehler zwischen Blatt, Toast und Seite |
| S5 | Kein `!important` | wie S1 | Überschriebene Grundbausteine |
| S6 | Kein `env(` und kein `100vh` außer in `ui/bildschirm*` und `ebenen/` | wie S1 | Doppelte oder fehlende Safe Area, Inhalt unter der Tastatur |
| S7 | Kein `transition`/`animation` mit Zeitwert, nur `var(--dauer-…)` | wie S1 | Dauern, die „Bewegung reduzieren“ nicht abschaltet |
| S8 | Kein `style=` und kein `className=` in TSX | `mobil/**` außer `ui/`, `ebenen/`, `katalog/` | Seiten, die an den Grundbausteinen vorbei gestalten |
| S9 | Kein rohes `<button>`, `<input>`, `<a>`, `<dialog>`, kein `onClick=` an Nicht-Bausteinen | wie S8 | Ziele unter 44 pt, Doppeltipps, fehlende Namen |
| S10 | Kein Import von `*.css`/`*.scss` | wie S8 | Seitenspezifisches CSS |
| S11 | `setTimeout`, `setInterval`, `animate(`, `requestAnimationFrame`-Schleifen nur mit `dauer(…)` als Dauer, nie mit Zahlliteral | `mobil/**/*.ts(x)` | Dauern außerhalb der Bewegungstokens |
| S12 | Kein `showModal`, kein `addEventListener("key…")`, kein `onKeyDown` | `mobil/**` | Tastenkürzel (`tastenkuerzel.md` §5) |
| S13 | Kein Import aus `react-router-dom`, `web/src/shell/header`, `tabbar`, `segments`, `pico/` | `mobil/**` | Rückfall in die alte Hülle |
| S14 | Kein Text-Literal als JSX-Kind (nur `<Trans>`, `t`, `msg`, Zahlen) | `mobil/**` außer `katalog/`, Tests | Unübersetzte Texte |
| S15 | Kein eigener langer Druck: kein `onContextMenu`/`oncontextmenu`/`"contextmenu"`, kein `setTimeout`/`setInterval` in Dateien mit `onPointerDown` oder `onTouchStart`; der Hook `ebenen/use_geste` erkennt ihn und unterdrückt Klick, Callout und Textauswahl | `mobil/**` außer `ebenen/use_geste.ts` | Klick nach langem Druck, iOS-Kontextmenü und Lupe auf Bedienelementen |

Budget: Der Spike lief mit vier Regeln in 0,6 s, davon der größte Teil Start von `npx`. Im vorhandenen `biome check` entfällt der Start; geschätzt kostet der volle Regelsatz unter 1 s.

### 3.2 Typen

- Token-Props (`abstand`, `farbe`, `art`, `dauer`, `radius`) sind Literaltypen aus `tokens.gen.ts`. `abstand={13}` ist ein Typfehler.
- `Symbol name` ist ein Literaltyp aus der Symbolliste.
- `Knopf` mit `nurSymbol` verlangt `label` (überladene Props).
- Automaten nutzen vereinigte Typen; `switch` endet mit `assertNever`, sodass ein neuer Zustand ohne Behandlung ein Typfehler ist.

## 4. Stufe 2: Einheitentests (Vitest)

Alle Tests liegen neben ihrer Quelle (`*.test.ts`). Befehl `npm test -w web -- <muster>`.

| ID | Test | Prüft |
|---|---|---|
| E1 | `tokens.test.ts` | Erzeugte Dateien stimmen mit `tokens.json` überein (Drift), jede Farbe in Hell und Dunkel (K0-1), `reduziert…`: alle Dauern außer `tap` 0 (K0-3) |
| E2 | `struktur.test.ts` | Jede `ui/*.tsx` hat `*.module.css` und `*.zustaende.tsx`; `ui/` importiert keine Seite und keinen Store; `theme/` importiert nichts aus `mobil/` |
| E3 | `ebenen/modell.test.ts` | Reducer-Regeln aus framework.md 5.4, dazu ein Zufallstest: 1000 Folgen aus `oeffnen`/`schliessen`/`stufe`/`zurueck` mit festem Startwert; danach gilt immer: höchstens ein Modal oben, keine doppelte `id`, Schließen leert in umgekehrter Reihenfolge |
| E4 | `nav/modell.test.ts` | Stapel je Tab, Zurück schließt erst Ebenen, Tab-Tipp zur Wurzel, URL-Spiegel hin und zurück, Rückkehr-Regel 30 min (K1 `rueckkehr`) |
| E5 | `kapitel/manifest.test.ts` | framework.md 7.2: Chips und Reihenfolge wie `CHIP_PROJECTS`, Auftrag für jeden Chip, `wiederIn` nur spätere Kapitel |
| E6 | `ebenen/geste.test.ts` | Schwellen für Tippen, langen Druck, Ziehen und Wischen; `cancel` mitten im Ziehen setzt zurück |
| E7 | `zustand/generation.test.ts` | Ergebnis mit alter Generation wird verworfen |
| E8 | `assets.test.ts` | App-Symbol 1024 × 1024 ohne Alphakanal (PNG-Kopf IHDR lesen, Farbtyp 2), `logo_192.png` und `logo_512.png` in Nenngröße, jedes SVG in `assets/symbole/` hat `viewBox` und als Farbe nur `currentColor` (`fill="none"` ist erlaubt, es ist keine Farbe) |
| E9 | `ui/knopf.test.tsx` | Zweiter Druck während eines laufenden Promise löst nichts aus |
| E10 | `ui/laden.test.tsx` | Unter 300 ms nichts sichtbar, danach mindestens 500 ms |

Budget: heute 3 s für `web`; E1 bis E10 sind reine Funktionen oder kleine Renderings, geschätzt + 1 bis 2 s. Mit `pool: "vmThreads"` in `web/vitest.config` ließe sich der jsdom-Aufbau (53–60 % der Zeit) teilen. Das ist eine Option, kein Muss.

## 5. Stufe 3: Katalog-Lauf (Laufzeit, iPhone 15)

### 5.1 Katalogseite

`web/src/mobil/katalog/` rendert jeden Grundbaustein in jedem Zustand aus seiner `*.zustaende.tsx` und jeden Bildschirm mit Beispieldaten (Platine mit 0, 7 und 15 grünen Chips; Werkbank mit Syntaxfehler, roter und grüner Testlauf; leere Zustände). Sie ist unter `/katalog` erreichbar, nur im Dev-Server und im Build des Katalog-Laufs (`import.meta.env.DEV || import.meta.env.MODE === "katalog"`), in keinem Web- oder iOS-Build (Entscheidung des Nutzers „Nur im Dev-Server“).

Die Seite stellt `window.__katalog = { zustaende(): Id[], zeige(id, { theme, schrift, locale }) }` bereit. Der Lauf schaltet damit ohne Neuladen um; ein Umschalten kostet wenige Millisekunden.

### 5.2 Ablauf

`e2e/tests/mobile/katalog.spec.ts`, Projekt `iphone15`, gegen `vite preview` eines Builds im Modus `katalog` (schneller und näher an der App als der Dev-Server). Für jeden Zustand in vier Varianten: Hell 17 px, Dunkel 17 px, Hell 23 px mit Locale `lang`, Hell 53 px mit Locale `lang` (AX5, Entscheidung des Nutzers „Bis AX5“). Die Prüfungen Z1 bis Z8 laufen in einem einzigen `page.evaluate` je Variante und liefern eine Liste von Funden. Der Test schlägt mit allen Funden auf einmal fehl, nicht beim ersten.

| ID | Prüfung | Wie |
|---|---|---|
| Z1 | Kein Überlauf | Für jedes Element: `scrollWidth > clientWidth + 1` ohne `overflow: auto/scroll`; Text-Bereiche über den Rand des Eltern-Elements; Elemente außerhalb des Viewports in x |
| Z2 | Keine Überlappung | Geschwister mit Rolle (Knopf, Text, Pin) dürfen sich nicht schneiden, außer der Baustein erklärt `data-ueberlagert` |
| Z3 | Nur Token-Werte | Berechnete Stile `color`, `background-color`, `border-*-color`, `padding-*`, `margin-*`, `gap`, `border-radius`, `font-size`, `line-height`, `font-weight`, `font-family`, `box-shadow`, `transition-duration`, `animation-duration` jedes Elements liegen in der Menge der aufgelösten Token-Werte der aktuellen Variante (berechnet aus `tokens.gen.ts`). Ersetzt den Bildvergleich für Farben, Abstände und Schrift |
| Z4 | Ziele ≥ 44 pt | Jedes Element mit Rolle `button`, `link`, `switch`, `tab`, `checkbox` und jedes `[data-ziel]`: Trefferfläche (inklusive `::before`-Erweiterung, gemessen mit `elementFromPoint` an den Ecken eines 44-Quadrats) ≥ 44 × 44 |
| Z5 | Eingaben ≥ 16 px | wie der vorhandene Test in `layout.spec.ts` |
| Z6 | a11y | `@axe-core/playwright`, nur Funde `serious` und `critical`, einmal je Bildschirm und Variante (nicht je Zustand eines kleinen Bausteins) |
| Z7 | Kein Layout-Sprung | Rechtecke aller benannten Elemente sofort nach `zeige()` und nach 1 s vergleichen; Abweichung > 1 px ist ein Fund, außer bei `[data-animiert]` |
| Z8 | Kontrast im Zustand | Für Text: Kontrast aus berechneter Vorder- und Hintergrundfarbe ≥ 4,5 (≥ 3 ab 24 px oder 19 px fett). Ergänzt `docs/design/kontrast.mjs`, das nur Token-Paare prüft |

Budget, geschätzt: Etwa 40 Bausteine mit im Mittel 4 Zuständen und 15 Bildschirme, also rund 175 Zustände in 4 Varianten, ergeben 700 Auswertungen zu 20 bis 40 ms, zusammen 15 bis 30 s. Dazu axe für 15 Bildschirme × 4 Varianten zu etwa 200 ms, rund 12 s, plus Build und Start der Vorschau, etwa 5 s. Summe 32 bis 47 s, Budget 60 s. Wird es überschritten, teilt der Lauf die Varianten auf Worker auf.

Befehl: `npm run katalog -w e2e` (neues Skript: `vite build --mode katalog`, `vite preview`, `playwright test tests/mobile/katalog.spec.ts --project=iphone15`).

## 6. Ebenen: öffnen, schließen, Fokus

Eine eigene Prüfung, weil Fehler hier am häufigsten zurückkommen.

| ID | Prüfung | Art | Befehl |
|---|---|---|---|
| F1 | Reducer-Regeln und Zufallsfolgen (E3) | Einheit | `npm test -w web -- ebenen` |
| F2 | Für jede Ebene im Katalog: öffnen per Knopf → Fokus liegt in der Ebene; Hintergrund ist `inert` (Klick auf einen Knopf dahinter löst nichts aus); schließen per Wischen, per Abdeckung und per „Fertig“ → Fokus liegt wieder auf dem Auslöser; danach trägt kein Element mehr `inert` und kein `aria-hidden` von der Ebene | Laufzeit | `npm test -w e2e -- --project=iphone15 --grep "Ebenen"` |
| F3 | Doppeltipp auf einen Öffnen-Knopf öffnet genau eine Ebene; Zurück-Wischen schließt zuerst die Ebene, dann den Bildschirm | Laufzeit | im selben Lauf |

Budget F2 + F3: geschätzt 10 bis 15 s für etwa 8 Ebenen mal 3 Schließwege.

## 7. Bewegung

| ID | Prüfung | Art | Befehl |
|---|---|---|---|
| B1 | Dauern nur aus Tokens (S7, S11) | statisch | `npm run check` |
| B2 | Laufende Animationen haben Token-Dauern: im Katalog-Lauf `document.getAnimations()` nach `zeige()`, jede `effect.getTiming().duration` liegt in der Menge der Motion-Tokens | Laufzeit | `npm run katalog -w e2e` |
| B3 | Reduzierte Bewegung: mit `page.emulateMedia({ reducedMotion: "reduce" })` ist nach `zeige()` jede Animation ≤ `tap` (120 ms) lang, und `dauer()` liefert 0 | Laufzeit + Einheit | Katalog-Lauf, `npm test -w web -- reduziert` |
| B4 | Schalter „Animationen“ aus wirkt wie reduzierte Bewegung | Laufzeit | Katalog-Lauf |

## 8. Stufe 5: Leistung

Läuft gegen den Produktions-Build (`vite preview`), drei Durchläufe, gewertet wird der Median. Playwright-WebKit auf dem Mac ist schneller als das iPhone; die Budgets enthalten den Abstand, das Gerät prüft die Sichtprüfung.

| ID | Messung | Budget | Heute | Wie |
|---|---|---|---|---|
| L1 | Start bis Platine sichtbar | ≤ 600 ms in Playwright; auf dem Gerät ≤ 1,5 s (geschätzt, Sichtprüfung) | 241–257 ms warm, 447 ms kalt (alte `/projects`) | `performance.now()` bis Sichtbarkeit des Platinen-Elements |
| L2 | Haupt-Bundle | ≤ 120 kB gzip für den Einstieg | 104 kB `index-*.js` | Größe aus `web/build/assets` im Test |
| L3 | Lange Frames während Übergang, Blatt-Ziehen, Testlauf-Staffelung | kein Frame > 34 ms (zwei verpasste Frames bei 60 Hz), Arbeit je Frame (Skript, Stil, Layout) ≤ 16,7 ms; die echte Bildrate prüft das Gerät | – | `requestAnimationFrame`-Abstände und die Zeit bis zur nächsten Aufgabe nach Eingabe und Frame. Nicht „2 % > 17 ms“: Im Testbrowser liegt schon eine leere Seite ohne Bewegung bei 7 bis 9 % |
| L4 | Testlauf eines Kapitel-1-Chips rechnen | ≤ 1 s für den langsamsten (Mux8Way16) | – | Zeit von „Testen“ bis Ergebnis im Automaten, ohne Staffelung |
| L5 | Staffelung der Testzeilen | ≤ 1,5 s gesamt | – | K6-Regel, Zeitmessung bis letzte Zeile |
| L6 | Leerlauf | keine `requestAnimationFrame`-Schleife und kein Timer nach 5 s Ruhe | – | zählt rAF-Aufrufe in 2 s nach 5 s Ruhe (aus `c1-a11y-leistung.md`) |

Befehl: `npm run leistung -w e2e`. Budget für den Lauf: geschätzt 30 bis 45 s.

## 9. Typische UI/UX-Fehler und was sie verhindert

| Fehler | Verhindert durch |
|---|---|
| Inhalt unter der Tastatur | `KeyboardResize.Body`, `Bildschirm` mit `100dvh` und `scrollIntoView` (framework.md 10); S6 verbietet `100vh` und `env()` außerhalb; Ablauftest „Tastaturzeile“ (K2) |
| Inhalt unter Notch oder Home-Indikator | nur `Bildschirm` und `TabLeiste` setzen Safe Area (S6); Z1 im Katalog-Lauf misst Elemente außerhalb von 59 pt oben und 34 pt unten |
| Doppeltipp löst zweimal aus | `Knopf` sperrt während eines laufenden Promise (E9); S9 verbietet rohes `onClick`; Ebenenreducer ignoriert dieselbe `id` (F3) |
| Zustand nach Zurück verloren | Bildschirme bleiben gemountet; `useBildschirmZustand` (framework.md 6.2); E4 |
| Zwei Blätter oder Modale übereinander | Ebenenreducer (E3, F3) |
| Fokus nach Schließen weg | `EbenenWurzel` gibt ihn an den Auslöser zurück (F2) |
| Hintergrund bleibt gesperrt (`inert` hängt) | F2 prüft nach jedem Schließen |
| Flackern eines Ladezeichens | `Laden` mit 300 ms Verzögerung und 500 ms Mindestzeit (E10) |
| Layout springt nach dem Laden | Z7 im Katalog-Lauf; Grundbausteine reservieren Platz (`Laden` mit fester Höhe des Ziels) |
| Falscher Status nach Abbruch oder schnellem Neustart | Testlauf-Automat mit Generationszähler (E7, framework.md 8.1) |
| Text abgeschnitten oder übergelaufen bei Deutsch oder großer Schrift | `Text` mit `overflow-wrap`/`hyphens`; Z1 mit Locale `lang` bei 23 und 53 px |
| Ziel zu klein | Z4 im Katalog-Lauf; Grundbausteine setzen die Mindestgröße |
| iOS zoomt beim Fokus ins Feld | `Eingabe` mit Schrift ≥ 16 px; Z5 |
| Farbe ohne Token, falsche Farbe im Dunkelmodus | S1, Z3 in Hell und Dunkel |
| Zu wenig Kontrast in einem Zustand | Z8, `kontrast.mjs`, axe (Z6) |
| Animation ignoriert „Bewegung reduzieren“ | S7, S11, B2–B4 |
| Unbenannter Symbolknopf für VoiceOver | Typ verlangt `label` (3.2); axe (Z6) |
| Tastenkürzel oder Escape als einziger Weg | S12 |
| Unübersetzter Text | S14 |
| Neues Kapitel mit falscher Chip-Reihenfolge (Lernschutz) | E5 |
| Alte Hülle (Header, Tab-Leiste, Pico) schleicht sich ein | S13 |
| Akku-Verbrauch im Leerlauf | L6 |
| Ruckeln beim Ziehen des Blatts | L3 |

## 10. Stufe 6: Sichtprüfung

Je Welle einmal im iOS Simulator (iPhone 15, iOS 27) mit dem Build aus `npm run ios:sync -w web`: Gesten (Zurück-Wischen, Blatt ziehen, langer Druck, Zoomen im Schaltplan), Haptik, Dynamic Type Standard und AX5, Dunkelmodus, „Bewegung reduzieren“. Screenshots sieht die prüfende Session selbst an (`docs/aufgaben/00-ueberblick.md`). Was dabei auffällt und regelbar ist, wird eine neue Regel in Stufe 1 oder 3.
