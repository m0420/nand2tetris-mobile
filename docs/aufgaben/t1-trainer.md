# T1 Üben: Logik-, Wahrheitstabellen- und Arithmetik-Trainer

Stand 2026-12-20. Planer: Hauptsession. Umsetzung in drei Teilen (T1a Kern, T1b Kapitel 1, T1c Kapitel 2), je eigene Session im Worktree, Zweig `mobile/t1a-uebung-kern` usw.

Es zählt nur die App (iPhone 15). Legacy-Web-IDE, Desktop-Layout und `--project=chromium` werden weder geändert noch getestet (siehe `AGENTS.md`).

## Ziel

Auf der Platine eines Kapitels gibt es neben den Chips einen Bereich **Üben**. Dort trainiert man in kurzen Runden das Handwerk, das die Chips voraussetzen:

- **Kapitel 1:** Boolesche Ausdrücke (auswerten, vergleichen, vereinfachen, umschreiben) und Wahrheitstabellen (ausfüllen, lesen, daraus Ausdrücke oder HDL-Teile bauen).
- **Kapitel 2:** Arithmetik (Zahlsysteme, Zweierkomplement, binäre Addition, Addierer-Tabellen, ALU-Steuerbits).

Bauaufgaben haben fast immer mehrere richtige Lösungen. Der Trainer prüft deshalb immer die **Bedeutung**, nie den Text.

## Entscheidungen (mit dir geklärt am 2026-12-20)

| Frage | Entscheidung | Folge |
|---|---|---|
| Ort | Segment `Chips | Üben` auf der Platine | kein neuer Tab; die Übung selbst ist ein Vollbild-Ziel auf dem Stapel von „Bauen“ wie die Werkbank |
| Arithmetik | gleiche Engine, Übungen in Kapitel 2 | Kapitel 1: Logik und Tabellen; Kapitel 2: Arithmetik. Das Manifest legt fest, welche Modi ein Kapitel hat |
| Lösungen | keine Musterlösung bei Bauaufgaben | falsche Bauantwort → erste abweichende Zeile (Belegung, Soll, Ist). Rechenaufgaben zeigen nach dem Prüfen das richtige Ergebnis |
| Fortschritt | Serie plus eigene Abzeichen | jedes „Prüfen“ zählt als Übungstag-Eintrag wie ein Testlauf; eigene Übungs-Abzeichen; kein Chip-Status ändert sich |

## Lernschutz im Trainer

Gilt zusätzlich zu `docs/design/prinzipien.md` Prinzip 1.

- **Erlaubt:** Ergebnis einer Auswertung zeigen (Tabelle ausgefüllt, Zahl umgerechnet), weil das Rechnen ist, nicht Bauen. Bei Bauaufgaben die erste abweichende Belegung mit Soll und Ist. Das Operatorbudget („höchstens 3 Operatoren“) als Ziel nennen.
- **Verboten:** Musterlösung, Teillösung, „nächster Schritt“, Hinweis welcher Operator oder welches Bauteil fehlt, kanonische Normalform als Antwort zeigen.
- Die Ausdruck-Tastatur zeigt die Operatoren in fester Reihenfolge. Bei eingeschränkten Aufgaben („nur Nand“) fehlen die nicht erlaubten Tasten: das ist die Regel der Aufgabe, kein Hinweis.
- Bei HDL-Aufgaben gelten alle Regeln der Werkbank (nichts nach `=`, Bauteil-Liste in Kursreihenfolge).

## Aufgabenarten

Jede Art ist ein **Modus** mit Generator und Prüfer. Eine **Runde** hat 5 Aufgaben; Schwierigkeit steigt in der Runde (2 → 3 → 4 Eingänge). Aufgaben entstehen aus einem Zufallsgenerator mit Startwert, damit Tests reproduzierbar sind. Konstante und triviale Funktionen (`out = a`) erzeugt der Generator bei Bauaufgaben nicht.

### Kapitel 1: Logik

| Modus | Aufgabe | Antwort | Prüfung | Mehrere Lösungen |
|---|---|---|---|---|
| `auswerten` | Ausdruck und eine Belegung | 0 oder 1 | Auswertung | nein |
| `gleich` | Zwei Ausdrücke: gleich? | „gleich“ oder eine Belegung, in der sie sich unterscheiden | alle Belegungen | jede unterscheidende Belegung ist richtig |
| `vereinfachen` | Ausdruck, Budget k Operatoren | Ausdruck | gleiche Tabelle und Operatorzahl ≤ k | jeder gleichwertige Ausdruck im Budget |
| `umschreiben` | Ausdruck, erlaubte Operatoren (nur ↑; nur ¬ ∧ ∨) | Ausdruck | gleiche Tabelle und nur erlaubte Operatoren | jeder gleichwertige Ausdruck |

k entsteht beim Erzeugen: Der Generator baut zuerst einen kurzen Ausdruck und verlängert ihn dann mit Gesetzen (De Morgan, Distributiv, Absorption, doppelte Negation). Der kurze Ausdruck wird nie angezeigt.

### Kapitel 1: Wahrheitstabellen

| Modus | Aufgabe | Antwort | Prüfung | Mehrere Lösungen |
|---|---|---|---|---|
| `tabelle_fuellen` | Ausdruck (oder zwei Ausdrücke für zwei Ausgänge) | `out`-Spalte(n) durch Antippen der Zellen | Zelle für Zelle; danach richtige Spalte, abweichende Zellen markiert | nein |
| `tabelle_lesen` | Tabelle, optional Operator-Vorgabe | Ausdruck | gleiche Tabelle | jeder gleichwertige Ausdruck |
| `tabelle_teile` | Tabelle, erlaubte Bauteile (nur Nand; Not/And/Or) | HDL-Zeilen unter `PARTS:` | Simulator baut den Chip, alle Belegungen gleich; nur erlaubte Bauteile | jede Verdrahtung mit gleicher Tabelle |

`tabelle_teile` braucht den Editor der Werkbank (K3). Ist K3 noch nicht in `mobile/main`, wird dieser Modus in T1b ausgelassen und als eigener Nachzug T1b+ geführt.

### Kapitel 2: Arithmetik

| Modus | Aufgabe | Antwort | Prüfung | Mehrere Lösungen |
|---|---|---|---|---|
| `umrechnen` | Zahl in bin, dez oder hex (4, 8, 16 Bit, ohne Vorzeichen) | Zahl im gefragten System | Zahlwert | Schreibweisen: führende Nullen, `0b`/`0x`, Groß/klein, Leerzeichen in Bitgruppen |
| `zweierkomplement` | Bitmuster deuten oder Zahl negieren (4, 8, 16 Bit) | Zahl oder Bitmuster | Zahlwert bzw. Bitmuster mit gefragter Breite | `-3` und `−3`; Bitmuster mit oder ohne Gruppen |
| `addieren` | Zwei n-Bit-Zahlen | Ergebnisbits und Übertragszeile antippen, dazu „Überlauf ja/nein“ | Bit für Bit | nein |
| `addierer_tabelle` | HalfAdder oder FullAdder | Spalten `sum`, `carry` antippen | gegen den eingebauten Chip des Simulators | nein |
| `alu_rechnen` | zx nx zy ny f no, x, y | `out`, `zr`, `ng` | bitgenaue ALU | Schreibweise von `out` wie `umrechnen` |
| `alu_steuern` | Zielfunktion (z. B. `x-1`, `!y`, `y-x`, `0`) | sechs Steuerbits schalten | bitgenaue ALU auf einer festen Prüfmenge von (x, y) gleich der Zielfunktion | jede Steuerbitfolge mit gleicher Wirkung (z. B. hat `0` mehrere) |

Prüfmenge für `alu_steuern`: alle Paare aus {0, 1, −1, 2, 0x7FFF, 0x8000, 0x5555, 0xAAAA} plus 32 Zufallspaare mit festem Startwert. Alle 64 Steuerbitfolgen gegen alle 18 Zielfunktionen werden in einem Test einmal vollständig gegen die Prüfmenge abgeglichen, damit die Prüfmenge keine falsche Folge durchlässt.

## Ausdruckssprache

Eine kleine Sprache, eigener Parser (rekursiver Abstieg), keine Abhängigkeit.

- Variablen: die Namen der Aufgabe (`a`–`d`, `sel`, `in`), Konstanten `0 1 true false`.
- Operatoren, jeweils mit Ersatzschreibweisen, Bindung von stark nach schwach:
  1. `¬x` · `!x` · `~x` · `Not(x)`
  2. `∧` · `&` · `·` · `And(x,y)`; `↑` · `Nand(x,y)`
  3. `⊕` · `^` · `Xor(x,y)`
  4. `∨` · `|` · `+` · `Or(x,y)`; `↓` · `Nor(x,y)`
- `↑` gemischt mit `∧` (oder `↓` mit `∨`) ohne Klammern ist ein Fehler „Hier Klammern setzen“, weil die Bindung sonst überrascht.
- Kein implizites Und (`ab`), weil Namen mehrere Buchstaben haben dürfen.
- Fehler kommen mit Spalte als Randnotiz unter dem Feld, wie in der Werkbank.
- Operatorzahl: jedes Vorkommen eines Operators zählt 1, Funktionsschreibweise gleich.
- Anzeige von Aufgaben immer in der Symbolschreibweise (`¬ ∧ ∨ ⊕ ↑ ↓`).

## Wiederverwendung (was schon da ist und angeschlossen wird)

| Bedarf | Vorhanden | Verwendung |
|---|---|---|
| Wahrheitstabelle eines Chips | `wahrheitstabelle()` in `web/src/mobil/platine/ausprobieren.tsx` | nach `web/src/mobil/uebung/tabelle.ts` verschieben, Grenze der Eingänge als Parameter; „Ausprobieren“ nutzt sie von dort |
| HDL bauen und Fehler mit Stelle | `parse()` in `simulator/src/chip/builder.ts`, `CompilationError` mit `span` | `tabelle_teile`: Kopf `CHIP Uebung { IN …; OUT out; PARTS:` + Antwort + `}` bauen, Fehlerzeilen auf die Antwort zurückrechnen |
| Bauteile | `getBuiltinChip()` (`simulator/src/chip/builtins/index.js`) | Teile im HDL; HalfAdder/FullAdder für `addierer_tabelle` |
| Zahlformate | `simulator/src/util/twos.ts` (`bin`, `hex`, `dec`, `int2`, `int16`, `parseTwosInt`) | Anzeige und Parsen in den Arithmetik-Modi; nur Breiten ≠ 16 kommen in `uebung/zahlen.ts` dazu |
| ALU | `alu()` in `simulator/src/cpu/alu.ts` kennt nur die 18 dokumentierten Steuerfolgen, alle anderen ergeben 0 | **neu** `aluBits(steuer, x, y)` in derselben Datei, bitgenau nach Spezifikation (zx, nx, zy, ny, f, no); Test: stimmt für die 18 Folgen mit `alu()` überein. `alu()` und der eingebaute ALU-Chip bleiben unverändert |
| UI | `Segment`, `Tabelle`, `Pin`, `Taste`, `Tastaturzeile`, `Karte`, `Knopf`, `Bildschirm`, `Navigationsleiste`, `Eingabe`, Haptik über `signal()` aus `shell/feedback` | `Tabelle` bekommt antippbare Zellen (optionale Props `eingabe`/`onZelle`, ohne die bleibt sie wie heute). Ausdruck-Tastatur als Variante der Tastaturzeile; Feld mit `inputmode="none"`, damit die iOS-Tastatur zu bleibt |
| HDL-Editor | Werkbank-Editor aus K3 mit Tastaturzeile und „Bauteil +“ | in `tabelle_teile` eingebettet, Bauteil-Liste auf die erlaubten Teile begrenzt |
| Fortschritt | `components/src/stores/progress.store.ts`, `progress.badges.ts` | siehe unten |
| Rückkehr nach Unterbrechung | `nav/rueckkehr.ts`, `useBildschirmZustand` | Segmentwahl und laufende Runde (Startwert, Aufgabennummer, Eingabe) überleben das Zurückholen |

## Fortschritt

- `ProgressData` bekommt ein **optionales** Feld `practice?: Record<string, { checked: number; correct: number }>`, Schlüssel `<kapitel>/<modus>`, z. B. `01/tabelle_fuellen`. Eine alte `progress.json` ohne das Feld bleibt gültig.
- `ProgressStore` bekommt `practiced({ chapter, mode, correct })`: erhöht `days[heute]` (zählt für die Serie, wie ein Testlauf), die Zähler des Modus, vergibt Abzeichen, sendet `{ type: "practice", … }` und bei neuem Abzeichen `{ type: "badge", … }`. Kein Eintrag in `files`, kein `firstGreen`.
- Abzeichen (Titel nennen, was geübt wurde, nie wie):
  - `practice-first`: „Erste Übung“ (erste richtige Antwort)
  - `tables-10`: „Zehn Tabellen“ (10 richtige in `tabelle_fuellen`)
  - `nand-only`: „Nur Nand“ (erste richtige `umschreiben`- oder `tabelle_teile`-Aufgabe mit nur Nand)
  - `twos-10`: „Zweierkomplement“ (10 richtige in `zweierkomplement`)
  - `alu-code`: „ALU-Code“ (5 richtige in `alu_steuern`)
- Die Platine-Zahl „x von 15 gebaut“ zählt weiter nur Chips.

## Bildschirme

1. **Platine, Segment `Chips | Üben`** direkt unter dem Titelblock. Nur sichtbar, wenn das Manifest des Kapitels Übungen hat. `Chips` zeigt die Platine wie heute.
2. **Üben-Ansicht** (im Segment): Gruppen wie auf der Platine („Logik“, „Wahrheitstabellen“ bzw. „Zahlen“, „Addieren“, „ALU“), je Modus eine Karte mit Titel, einem Satz und „7 von 9 richtig“. Antippen startet eine Runde.
3. **Übung** (Vollbild, keine Tab-Leiste, neues Ziel `uebung/<kapitel>/<modus>` auf dem Stapel von „Bauen“): oben `‹ Kapitel 1`, Titel des Modus, Punkte „Aufgabe 2 von 5“. Mitte: Aufgabe. Unten im Daumenbereich: Eingabe (Tabelle, Ausdruck-Tastatur, Schalter) und **Prüfen**. Nach dem Prüfen: Randnotiz (richtig / Gegenbeispiel / richtiges Ergebnis), Haptik wie Testlauf, Knopf **Weiter**. Bei falscher Bauantwort bleibt die Antwort stehen und man kann sie ändern und erneut prüfen.
4. **Rundenende**: „4 von 5 richtig“, neue Abzeichen, „Noch eine Runde“ und „Zur Platine“. Keine Strafe, kein Rot-Zähler.

Jeder neue Bildschirm und jede neue Komponente hat eine `*.zustaende.tsx` für den Katalog.

## Betroffene Dateien

T1a Kern (ohne UI außer `Tabelle`):
- neu `web/src/mobil/uebung/ausdruck.ts` (+ Test): Parser, Auswertung, Operatorzahl, Operatorprüfung, Anzeige
- neu `web/src/mobil/uebung/tabelle.ts` (+ Test): Tabelle aus Ausdruck und aus Chip, Vergleich mit erster abweichender Zeile
- neu `web/src/mobil/uebung/zufall.ts` (+ Test): Generator mit Startwert
- neu `web/src/mobil/uebung/modi.ts`, `aufgaben.ts` (+ Test): Typen `Modus`, `Aufgabe`, `Antwort`, `Ergebnis`; Generator und Prüfer je Modus von Kapitel 1 außer `tabelle_teile`
- neu `web/src/mobil/uebung/hdl.ts` (+ Test): Prüfer für `tabelle_teile` über `parse()`
- `simulator/src/cpu/alu.ts` (+ `alu.test.ts`): `aluBits`
- neu `web/src/mobil/uebung/zahlen.ts`, `alu.ts` (+ Tests): Generatoren und Prüfer der Kapitel-2-Modi
- `web/src/mobil/platine/ausprobieren.tsx`: nutzt `uebung/tabelle.ts`
- `components/src/stores/progress.store.ts`, `progress.badges.ts` (+ Tests): `practice`, `practiced`, Abzeichen
- `web/src/mobil/ui/tabelle.tsx` (+ `.zustaende.tsx`): antippbare Zellen

T1b Kapitel 1 (UI):
- `web/src/mobil/kapitel/typen.ts`, `01.ts`: Feld `uebungen` (Gruppen von Modi)
- `web/src/mobil/nav/modell.ts`, `url.ts`, `rueckkehr.ts`, `geruest.tsx` (+ Tests): Ziel `uebung`
- `web/src/mobil/platine/platine.tsx` (+ Zustände): Segment und Üben-Ansicht
- neu `web/src/mobil/uebung/uebung_liste.tsx`, `uebung_bildschirm.tsx`, `ausdruck_tastatur.tsx`, `runde.ts` (+ Zustände, Tests)
- `web/src/mobil/zustand/use_fortschritt.ts` oder Aufrufstelle: `practiced`
- Lingui-Kataloge
- neu `e2e/tests/mobile/uebung.spec.ts`

T1c Kapitel 2:
- `web/src/mobil/kapitel/index.ts` (bzw. neues `02.ts`): `uebungen` für Kapitel 2
- UI-Teile der Arithmetik-Modi (Bitzeilen mit Übertrag, Steuerbit-Schalter) mit Zuständen
- Lingui-Kataloge, `e2e/tests/mobile/uebung.spec.ts` erweitert

## Nicht-Ziele

- Keine Musterlösungen, Tipps oder KI-Erklärungen.
- Keine Änderung an `alu()`, am eingebauten ALU-Chip oder an anderen Simulator-Teilen außer dem neuen `aluBits`.
- Keine Karnaugh-Diagramme, keine Minimierung als Lösungsanzeige.
- Keine Übungen für Kapitel 3 bis 12.
- Keine Legacy-Seiten, kein Desktop-Layout, kein `--project=chromium`.
- Kein neuer Tab in der Tab-Leiste.

## Abhängigkeiten

- T1a hat keine; kann sofort laufen.
- T1b braucht T1a. Modus `tabelle_teile` braucht zusätzlich K3 (Werkbank-Editor) in `mobile/main`.
- T1c braucht T1a und das Gerüst aus T1b (Segment, Ziel `uebung`).
- D1 (Sprache) läuft parallel: neue Texte als englische Lingui-Quelltexte, deutsche Übersetzung nach dem Verfahren aus D1.

## Abnahmekriterien

Allgemein für jeden Teil: `npm run check` grün und `npm test` grün.

### T1a

1. Der Parser akzeptiert alle Schreibweisen aus „Ausdruckssprache“ und liefert für gleichwertige Schreibweisen dieselbe Tabelle; `a ↑ b ∧ c` ergibt einen Fehler mit Spalte. Prüfung: `npm test -w web -- uebung/ausdruck`
2. Gleichwertigkeit ist semantisch: Für mindestens 10 Paare verschieden geschriebener, gleichwertiger Ausdrücke (darunter De Morgan, Absorption, Xor als Und/Oder-Form, Nand-only-Form) meldet der Prüfer „richtig“, für 10 nicht gleichwertige „falsch“ mit einer Belegung, in der sie sich tatsächlich unterscheiden. Prüfung: `npm test -w web -- uebung/aufgaben`
3. Im Modus `gleich` wird jede unterscheidende Belegung als richtig angenommen, eine nicht unterscheidende als falsch. Prüfung: `npm test -w web -- uebung/aufgaben`
4. `vereinfachen` nimmt einen gleichwertigen Ausdruck im Budget an und lehnt einen gleichwertigen Ausdruck über dem Budget mit dem Grund „zu viele Operatoren“ ab; `umschreiben` lehnt nicht erlaubte Operatoren mit Grund ab. Prüfung: `npm test -w web -- uebung/aufgaben`
5. Für jeden erzeugten Bau-Modus liegt das Budget k nie unter der Operatorzahl des intern erzeugten Kurzausdrucks, und der Generator erzeugt bei 1000 Startwerten keine konstante Funktion und keine, die nur eine Variable durchreicht. Prüfung: `npm test -w web -- uebung/aufgaben`
6. Derselbe Startwert liefert dieselben Aufgaben. Prüfung: `npm test -w web -- uebung/zufall`
7. `tabelle_teile`: zwei verschiedene richtige HDL-Verdrahtungen derselben Tabelle werden angenommen; eine falsche ergibt die erste abweichende Belegung; ein nicht erlaubtes Bauteil wird mit Namen abgelehnt; ein Syntaxfehler kommt mit Zeile, gezählt ab der ersten Antwortzeile. Prüfung: `npm test -w web -- uebung/hdl`
8. `aluBits` stimmt für alle 18 dokumentierten Steuerfolgen und die Prüfmenge mit `alu()` überein. Prüfung: `npm test -w simulator -- alu`
9. Für alle 18 Zielfunktionen akzeptiert `alu_steuern` genau die Steuerfolgen, die auf der Prüfmenge gleich sind. Der Test belegt für jede der 64 × 18 Kombinationen, dass „gleich auf der Prüfmenge“ dasselbe ergibt wie „gleich auf 10 000 weiteren Zufallspaaren“. Prüfung: `npm test -w web -- uebung/alu`
10. `umrechnen` und `zweierkomplement` nehmen alle genannten Schreibweisen an und lehnen falsche Breiten ab. Prüfung: `npm test -w web -- uebung/zahlen`
11. „Ausprobieren“ zeigt nach dem Umzug von `wahrheitstabelle()` dieselben Tabellen wie vorher. Prüfung: `npm test -w web -- platine`
12. `practiced` erhöht `days[heute]` und die Zähler, setzt keinen `files`-Eintrag, vergibt die fünf Abzeichen an der genannten Schwelle genau einmal; eine `progress.json` ohne `practice` lädt fehlerfrei. Prüfung: `npm test -w components -- progress`
13. `Tabelle` ohne die neuen Props rendert wie vorher; mit `onZelle` schaltet Antippen 0↔1 und VoiceOver liest Zeile, Spalte und Wert. Prüfung: `npm test -w web -- ui/tabelle`

### T1b

14. Platine Kapitel 1 zeigt das Segment `Chips | Üben`; Kapitel ohne `uebungen` zeigen es nicht. Prüfung: `npm test -w web -- platine`
15. Üben-Ansicht → Modus `tabelle_fuellen` → eine Aufgabe richtig lösen → Serie und Zähler steigen; Zurück führt zur Platine mit Segment „Üben“. Prüfung: `npm run test:e2e -- --project=iphone15 uebung`
16. Eine falsche Antwort in `tabelle_lesen` zeigt die erste abweichende Belegung mit Soll und Ist und **keinen** Lösungsausdruck; im DOM steht kein vom Generator erzeugter Kurz- oder Normalausdruck. Prüfung: `npm run test:e2e -- --project=iphone15 uebung` und `npm test -w web -- uebung_bildschirm`
17. Während einer Übung ist die Tab-Leiste ausgeblendet, das Eingabefeld öffnet keine iOS-Tastatur, alle Tasten messen mindestens 44 × 44 pt. Prüfung: `npm run test:e2e -- --project=iphone15 uebung`
18. App in den Hintergrund und innerhalb von 30 Minuten zurück: gleiche Runde, gleiche Aufgabe, gleiche Eingabe. Prüfung: `npm test -w web -- nav/rueckkehr`
19. Jede neue Komponente und jeder neue Bildschirm hat Katalogzustände, der Katalogtest ist grün. Prüfung: `npm run test:e2e -- --project=iphone15 katalog`
20. Sichtprüfung im iOS-Simulator (iPhone 15, hell und dunkel): Platine mit Segment, Üben-Ansicht, je eine Aufgabe pro Modus vor und nach dem Prüfen, Rundenende. Screenshots unter `docs/mobil/ist/t1b/`. Prüfung: `ls docs/mobil/ist/t1b/*.png | wc -l` ≥ 12

### T1c

21. Platine Kapitel 2 zeigt `Chips | Üben` mit den sechs Arithmetik-Modi; Kapitel 1 zeigt sie nicht. Prüfung: `npm test -w web -- platine`
22. `alu_steuern` für Ziel `0` nimmt mindestens zwei verschiedene Steuerfolgen an (e2e: zwei Runden mit festem Startwert). Prüfung: `npm run test:e2e -- --project=iphone15 uebung`
23. `addieren` zeigt nach dem Prüfen die richtige Übertragszeile mit markierten Abweichungen; „Überlauf“ wird bei vorzeichenbehafteter Deutung geprüft. Prüfung: `npm test -w web -- uebung/zahlen`
24. Sichtprüfung wie 20 für die Kapitel-2-Modi unter `docs/mobil/ist/t1c/`. Prüfung: `ls docs/mobil/ist/t1c/*.png | wc -l` ≥ 8

## Ablauf

1. T1a als Umsetzer-Session (Sonnet) im Worktree, Zweig `mobile/t1a-uebung-kern`.
2. `evaluator` mit dieser Datei und den Kriterien 1–13, erst wenn `npm run check` und `npm test` grün sind.
3. Nach PASS und Freigabe: Merge in `mobile/main`, dann T1b; T1c nach T1b.
