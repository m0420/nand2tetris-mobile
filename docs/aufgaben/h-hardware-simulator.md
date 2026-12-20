# H: Hardware-Simulator 2026

Stand 2026-12-20. Plan für einen Hardware-Simulator in der iPhone-App, der alles kann, was Web-IDE, CLI und das Java-Original können, ohne die UI-Fehler der Vorlage. Er baut auf der Werkbank (K3) und dem Schaltplan (K4) aus [../design/umsetzung.md](../design/umsetzung.md) auf und führt sie über Kapitel 1 hinaus bis Kapitel 5. Es gelten [prinzipien.md](../design/prinzipien.md), der Lernschutz aus [00-ueberblick.md](00-ueberblick.md) und „Nur Mobil“: Geprüft wird mit `npm run check`, `npm test` und `--project=iphone15`. Die Legacy-Chipseite wird weder repariert noch getestet; sie fällt aus der App heraus.

## Ausgangslage

| Teil | Stand |
|---|---|
| Werkbank K3 (Text, Blatt, Test, Pins, Fokus) | in Arbeit auf `m0420/k3-werkbank-6e95a8`, nicht gemergt; nur Kapitel 1, ausdrücklich ohne Takt |
| Schaltplan K4 | nicht begonnen; der Prototyp führt Drähte als einfache Winkel von Pin zu Pin, Kreuzungen sind dort die Regel |
| Kapitel 2, 3, 5 | Manifeste sind leere Gerüste (`web/src/mobil/kapitel/index.ts`), keine Platinen, keine Aufträge |
| Werkzeugkasten › Hardware-Simulator | öffnet die alte Chipseite (`WERKZEUGKASTEN` in `kapitel/werkzeuge.ts`) |
| Kern | Takt, Testlauf, Builtins und Geräte sind vorhanden. Haltepunkte werden gespeichert (`simulator/src/test/tst.ts:159`), aber in `step()` nie ausgewertet |

## 1. Inventur: Was die Vorlagen können

Quellen: Web-IDE `web/src/pages/chip.tsx`, `components/src/stores/chip.store.ts`, `components/src/pinout.tsx`, `components/src/runbar.tsx`, `components/src/chips/*`, `web/src/shell/test_panel.tsx`; CLI `cli/src/*`; Java `nand2tetris_simulator/SimulatorsGUIPackageSource`, `HackPackageSource/Hack/Controller/HackController.java`, `BuiltInChipsSource`. Die rechte Spalte sagt, wo die Funktion in der App lebt; Einzelheiten in Abschnitt 2.

| # | Funktion | Web | CLI | Java | App 2026 |
|---|---|---|---|---|---|
| **Dateien** | | | | | |
| D1 | Projekt und Chip wählen | 2 Auswahllisten | – | Datei-Dialog | Platine je Kapitel (01, 02, 03, 05); im freien Modus Dateiliste |
| D2 | Beliebige `.hdl` öffnen | 📂 lokale Datei | `run <datei>` | Load Chip | Freier Modus: Ordner `Eigene`, Import über die Dateien-App (A4) |
| D3 | Neuer Chip | – | – | – | Freier Modus: „Neuer Chip“ mit Name; legt nur `CHIP Name { IN ; OUT ; PARTS: }` an |
| D4 | Alle `.hdl` als ZIP | ⬇️ | – | – | Platine ⋯ › „Kapitel teilen“ (ZIP über das Teilen-Blatt) |
| D5 | Automatisch speichern | ja | – | Speichern-Dialog | ja, ohne Knopf (K3) |
| D6 | Eigene Chips als Bauteile | registriert für Vervollständigung | – | Ordner-Suche | Bauteil-Blatt, Abschnitt „Eigene“ (K2) |
| **HDL** | | | | | |
| H1 | Editor mit Syntaxfarben | Monaco | – | nur lesen | CodeMirror (K2) |
| H2 | Fehler mit Zeile | Statusleiste, Marke | – | Meldungsleiste | Randnotiz, deutsche Texte (K3) |
| H3 | HDL der Bauteile ansehen | – | – | ja | Bauteil antippen › „Im Text zeigen“ (nur eigene Datei) |
| **Pins** | | | | | |
| P1 | Eingänge setzen, 1 Bit | Bit-Knopf | – | Tabellenzelle | Taster mit Feststellen (K3) |
| P2 | Busse setzen | Bitknöpfe, dez. Feld | – | Zelle, Bit-Popup | Bitreihe 2 × 8 plus Zahlenblock (H4) |
| P3 | Zahlenformat | dez/bin je Pin | – | dez/hex/bin global | Segment Dez · Hex · Bin je Chip (H4) |
| P4 | Ausgänge, innere Pins | Tabelle | – | 3 Tabellen | Reiter Pins: Ausgänge, „Innere Drähte“ einklappbar (K3, H4) |
| P5 | Bauteil-Liste mit Typ, getaktet | – | – | Internal Parts | Reiter Pins › „Bauteile“, Typ eigen/eingebaut, Taktmarke (H4) |
| P6 | Pins eines Bauteils | – | – | Part Pins | Bauteil antippen (Liste oder Schaltplan) › Pinwerte (H4) |
| P7 | Eval | Knopf, Pins veraltet bis Eval | – | Knopf | entfällt: jede Änderung wertet sofort aus (K3) |
| **Takt** | | | | | |
| T1 | Tick/Tock | Halbtakt-Knopf | – | Tick Tock | Taste „Takt“ im Daumenbereich, halber Takt je Tipp (H3) |
| T2 | Zeitanzeige `3+` | Clockface | – | `Time: N+` | an der Takt-Taste und in der Statuszeile (H3) |
| T3 | Zurücksetzen | Reset | – | – | „↺ Zurücksetzen“ neben „Takt“ (H3) |
| **Geräte** (eingebaute Teile mit Oberfläche, auch als Bauteil im eigenen Chip) | | | | | |
| G1 | ALU | Op-Name, Flag | – | ja | Reiter Geräte: x, y, Steuerbits, Op, out, zr, ng (H5) |
| G2 | Register A, D, PC, Register | Text | – | Wert, editierbar | Reiter Geräte, Wert antippbar zum Setzen (H5) |
| G3 | RAM8 … RAM16K | 5 Zeilen, Sprung, Format | – | Tabelle, Suche, editierbar | Liste mit 44-pt-Zeilen, Sprung, Format, folgt der Adresse, Zelle setzen (H5) |
| G4 | ROM32K | Ansicht, asm-Format | – | Programm laden | wie G3, dazu „Programm laden“ `.hack`/`.asm` (H5) |
| G5 | Bildschirm 512 × 256 | Canvas 512 px fest | – | ja | auf Breite skaliert, Antippen › Vollbild quer mit Zoom (H5) |
| G6 | Tastatur | Fenster-Tastendruck | – | Textfeld | Hack-Tastatur-Blatt mit Haltetasten (K7), Code-Anzeige (H5) |
| **Test** | | | | | |
| X1 | Testskript ausführen | Schritt, Lauf/Pause, Reset | `run x.tst` (Rohausgabe) | Step, Run, Stop, Reset | ▶/⏸ · Schritt · ↺ im Reiter Test (K3, H3) |
| X2 | Tempo | 5 Stufen | – | Regler | 5 Stufen, nur wo ein Lauf über 1 s dauert (H3) |
| X3 | Skript, Vergleich, Ausgabe ansehen | 3 Reiter, aktuelle Zeile | – | 3 Ansichten | Segment Tabelle · Skript · Vergleich · Ausgabe (H3) |
| X4 | Abweichung zeigen | Diff-Tabelle | „Failed“ | Zeile N | erste Abweichung, soll/ist (K3) |
| X5 | Mehrere Tests (CPU-external, ComputerAdd …) | Auswahlliste | – | Load Script | Menü am Testtitel (H3) |
| X6 | Eigenes Testskript laden | 📂 | `run` mit lokaler `.tst` | Load Script | Reiter Test ⋯ › „Anderes Testskript …“ (H6) |
| X7 | Haltepunkte (Variable = Wert) | – | – | Breakpoint-Fenster | Reiter Test ⋯ › „Haltepunkte“ (H3, Kern ergänzen) |
| X8 | `echo` des Skripts | – | – | Meldungsleiste | Statuszeile (H3) |
| X9 | Schritte und Ausgaben zählen | Steps, Outputs | – | Time | unter der Tabelle (H3) |
| X10 | Alle Chips eines Ordners prüfen | – | `grade` | – | Platine ⋯ › „Alle Chips testen“ (H6) |
| **Eingebaut** | | | | | |
| B1 | Builtin statt eigenem Chip | Schalter, ersetzt HDL | – | Datei fehlt → Builtin | „Eingebautes X ausprobieren“ (Kapitel 1, Abschnitt 6), Bauteile ohne eigene grüne Datei laufen eingebaut, neutraler Hinweis (K2) |
| **Darstellung** | | | | | |
| A1 | Animation Programm-/Datenfluss | – | – | 3 Modi | Signalfluss im Schaltplan, Schalter „Animationen“ (K4, K5) |
| A2 | Schaltplan | – | – | – | neu, sauber geführte Leitungen, Kreuzungen farbig (H1, K4) |

Nicht übernommen, mit Grund:
- **Eval-Knopf und veraltete Pins:** Die sofortige Auswertung zeigt dasselbe ohne Zwischenzustand. Was gelernt werden soll, bleibt sichtbar: Getaktete Teile ändern sich nur über „Takt“.
- **`--debug`, `--java_ide`, Schattenlauf der CLI:** Entwicklerfunktionen ohne Java auf dem iPhone.
- **Hilfe-Seiten des Originals:** Der HDL-Spickzettel im Tab „Lernen“ ersetzt sie.

## 2. Touch-Konzept

### Ein Bildschirm für alle Hardware-Kapitel

Die Werkbank bleibt der einzige Ort für HDL-Chips, in allen Kapiteln und im freien Modus. Sie wächst nur dort, wo ein Chip es braucht:

```
┌─────────────────────────────────┐
│ ‹ Kapitel 3      PC       ⤢  ⋯  │
│     │  Text  │▓Schaltplan▓│     │
│┌───────────────────────────────┐│
││  Schaltplan oder Text         ││
│└───────────────────────────────┘│
│ [Bauteil +] [↶][↷] [⊡]  [↺ Zurück] [Takt ▁▔ 3+] │  Werkzeugleiste 52 pt
│ ╭─────────── ═══ ─────────────╮ │
│ │ Zeit 3+ · nicht getestet  ▶ │ │  Blatt klein
│ │ Auftrag · Test · Pins · Geräte│  Blatt mittel
└─────────────────────────────────┘
```

- **Reiter** je Chip aus dem Manifest: `Auftrag · Test · Pins`, dazu `Geräte`, sobald der Chip selbst oder eines seiner Bauteile eine Geräte-Ansicht hat (ALU, Register, PC, RAM, ROM, Bildschirm, Tastatur). Ein Reiter ohne Inhalt erscheint nicht; es gibt keine leeren Lücken (Fehler der Vorlage: `visibility:hidden` am Builtin-Schalter).
- **Takt** nur bei getakteten Chips (`chip.clocked`). Die Taste liegt rechts in der Werkzeugleiste, im Text-Modus im Reiter Pins oben, im Fokus in der Kapsel neben ▶. Ein Tipp = ein halber Takt (tick, dann tock), wie Web und Java. Die Taste zeigt die Phase als kleine Rechteckwelle und die Zeit („3+“ nach tick, „4“ nach tock). Haptik `selection` je Flanke. Halten wiederholt nicht: Wer viele Takte braucht, nimmt das Testskript mit Tempo.
- **Zurücksetzen** setzt Takt, Zeit und Zustand auf 0 und lässt festgestellte Eingänge stehen; es ist zweiter Knopf neben „Takt“, kein langer Druck (versteckte Gesten lernt niemand).
- **Lernwirkung:** Eingänge ändern Ausgänge getakteter Teile erst nach „Takt“. Das ist die Kernlektion von Kapitel 3 und bleibt so sichtbar wie im Original; der Schaltplan zeigt an jedem DFF und Register ein Taktdreieck.

### Zahlen eingeben, ohne iOS-Tastatur

Die iOS-Zifferntastatur hat kein Minus und keine Hex-Ziffern (Geräteliste „nummernblock“). Darum gibt es einen eigenen **Zahlenblock** als Blatt (Stufe klein, 4 × 5 Tasten à 64 × 48 pt): `0–9`, `A–F` nur im Hex-Format, `±` nur im Dez-Format, `⌫`, „Fertig“. Er dient Bussen, RAM-Zellen, Registern, Sprungadressen und Haltepunkten. Ungültige Werte (zu groß für die Breite) lassen „Fertig“ gesperrt und nennen die Grenze („höchstens 32767“).

Busse im Reiter Pins: Bitreihe in zwei Zeilen à 8 Felder (44 × 44 pt, höchstes Bit links oben), darunter der Wert im gewählten Format; Antippen des Werts öffnet den Zahlenblock. Das Format (Dez · Hex · Bin) gilt je Chip für Pins, Geräte und Testtabelle und steht in `/layouts/<kapitel>/<Chip>.json` neben `fest`.

### Geräte

| Gerät | Darstellung | Bedienung |
|---|---|---|
| ALU | Kasten mit x, y links, sechs Steuerbits oben (zx nx zy ny f no), out und zr/ng rechts, Op-Name darunter („x+y“) | nur lesen |
| Register, A, D, PC | Wertkarte mit Name | Antippen › Zahlenblock (setzt den Wert, wie im Original) |
| RAM | Liste, Zeilenhöhe 44, Adresse links in Tabellenziffern, Wert rechts; aktuelle Adresse markiert | „Folgen“ an: Liste rollt zur Adresse; Feld „Springen“ öffnet den Zahlenblock; Zelle antippen setzt den Wert |
| ROM32K | wie RAM, Format zusätzlich „asm“ | ⋯ › „Programm laden“ (`.hack`, `.asm` aus der Dateien-App oder aus Kapitel 4/6) |
| Bildschirm | volle Breite (512 × 256 auf ≈ 361 pt, scharf mit Gerätepixeln) | Antippen › Vollbild quer, Zoom 1 bis 4 mit zwei Fingern |
| Tastatur | aktueller Code und Zeichen | „Tastatur öffnen“ › Hack-Tastatur-Blatt mit Haltetasten (K7) |

Enthält der eigene Chip mehrere Geräte (Computer: A, D, PC, ALU, ROM, RAM, Bildschirm), stehen sie im Reiter Geräte als Karten untereinander in fester Reihenfolge: Register, ALU, ROM, RAM, Bildschirm, Tastatur. Im Querformat zweispaltig.

### Test

- Segment oben: **Tabelle · Skript · Vergleich · Ausgabe**. Skript und Vergleich sind nur lesbar; die aktuelle Skriptzeile ist markiert, die Abweichung trägt „soll“.
- Steuerung unten im Reiter, Daumenbereich: **▶/⏸**, **Schritt**, **↺**, dazu **Tempo** in 5 Stufen nur bei Tests, deren Lauf im schnellsten Tempo länger als 1 s braucht (Kapitel 3 RAM4K/RAM16K, Kapitel 5). Zähler „Schritte 120 · Ausgaben 32“.
- Mehrere Tests (CPU · CPU-external; ComputerAdd · ComputerMax · ComputerRect): Menü am Testtitel.
- **Haltepunkte** (⋯ im Reiter): Liste „Variable = Wert“; Variable aus fester Liste (eigene Pins in Dateireihenfolge, `time`, bei Speicher `RAM[n]`), Wert über den Zahlenblock. Ein Haltepunkt hält einmal, wenn der Wert eintritt, und greift wieder, sobald der Wert sich geändert hat (wie Java). Die Statuszeile sagt „Haltepunkt: time = 12“.
- `echo`-Texte des Skripts stehen in der Statuszeile.

### Bauteile und Innenleben

Reiter Pins › „Bauteile“ (einklappbar): die Bauteile des eigenen Chips in Textreihenfolge, je Zeile Name, „eigen“ oder „eingebaut“, Taktdreieck bei getakteten. Antippen zeigt die Pins des Bauteils mit Werten (Java „Part Pins“) und „Im Text zeigen“ / „Im Schaltplan zeigen“. Im Schaltplan zeigt ein Tipp auf einen Baustein dieselben Werte als Marken an seinen Pins.

### Freier Simulator (Werkzeugkasten)

Ersetzt die alte Chipseite. Liste der Ordner `01`, `02`, `03`, `05` und `Eigene`, je mit Dateien und Status. Oben „Neuer Chip“ und „Importieren“. Öffnen schiebt dieselbe Werkbank auf den Stapel, ohne Auftrag, wenn die Datei kein Kurs-Chip ist; der Reiter Test erscheint, wenn eine `.tst` gleichen Namens im Ordner liegt oder ein Testskript geladen wurde.

### Querformat

Zwei Spalten: links Text oder Schaltplan, rechts das Blatt als feste Seitenleiste (Breite 44 %), ohne Stufen. Werkzeugleiste unter der linken Spalte.

## 3. Leitungen sauber geführt

Anforderung: Leitungen ragen nie in Bausteine, laufen nie durch Beschriftungen und liegen nie auf einer anderen Leitung. Kreuzungen sind erlaubt, aber selten, und klar lesbar: Zwei Leitungen, die sich kreuzen, bekommen verschiedene **Kennfarben** und tragen an beiden Enden ein **Namensschild** mit dem Netznamen aus dem eigenen HDL (`nb`, `w1`, `a`). Alle anderen Leitungen bleiben ungefärbt (Tinte bzw. Signalfarbe). Das stärkt die Lernwirkung: Ein Draht in HDL *ist* ein Name, und genau dort, wo das Bild unübersichtlich werden könnte, steht er dran.

### Regeln (Invarianten, alle in Unit-Tests geprüft)

1. **Nichts ragt in Bausteine.** Kein Segment schneidet oder berührt das Innere eines Bausteins, eine Pin-Beschriftung, ein Namensschild, eine Fahne oder eine Eingangsblase. Eine Leitung erreicht einen Baustein nur an einem Pin, senkrecht zur Bausteinkante, von außen, mit einem geraden Stummel von mindestens 8 pt vor dem Pin.
2. **Leitungen enden genau am Pin.** Kein Segment schießt über seinen Pin hinaus; jeder belegte Pin hat Leitung, Fahne oder Konstantenmarke (`1`/`0` für `true`/`false`).
3. **Nichts liegt aufeinander.** Segmente verschiedener Netze überlappen nie auf einer Linie und berühren sich nie (kein Ende auf einer fremden Leitung, keine Ecke auf einer fremden Leitung).
4. **Kreuzungen nur als saubere Kreuzung:** rechtwinklig, mindestens 12 pt entfernt von Knicken, Abzweigpunkten und Pins beider Leitungen. Zwei Netze, die sich kreuzen, haben verschiedene Kennfarben, beide tragen ihr Namensschild.
5. Parallele Segmente verschiedener Netze halten mindestens 16 pt Abstand (ein Rasterpunkt).
6. Abzweige gibt es nur innerhalb eines Netzes, immer als T mit Punkt, nie als Kreuz mit vier Armen. Eine Kreuzung trägt nie einen Punkt; damit sind Abzweig und Kreuzung immer unterscheidbar.
7. Bausteine überlappen nie und halten mindestens 16 pt Abstand; ein gezogener Baustein rastet auf den nächsten freien Rasterplatz.
8. Gleiche Eingabe ergibt gleiches Bild (deterministisch), Kennfarben eingeschlossen. Hinzufügen oder Verschieben eines Bausteins bewegt keinen anderen.
9. Rückkopplungen über getaktete Teile (Bit: DFF → Mux) sind erlaubt und werden gezeichnet; nur rein kombinatorische Schleifen lehnt der Schaltplan ab.

Ziel ohne harte Regel: so wenige Kreuzungen wie möglich (gemessen in H1, Kriterium „Sparsam“).

### Verfahren

1. **Netzliste** aus dem HDL-Modell von K4 (`modell.ts`): Netze sind Eingänge, Ausgänge, innere Drähte und Konstanten; je Netz ein Treiber und seine Senken; Busteile als Marke am Pin (`[0..7]`).
2. **Schichten** (Sugiyama): Spalte = längster Weg von den Eingängen; Kanten über getaktete Teile werden für die Schichtung umgedreht. Reihenfolge in einer Spalte nach Schwerpunkt der Nachbarn, 8 Durchgänge abwechselnd vorwärts und rückwärts, dann Tausch benachbarter Paare, solange Kreuzungen sinken. Vom Nutzer gezogene Bausteine behalten ihre Lage; die Schichtung setzt nur Bausteine ohne gespeicherte Lage.
3. **Kanäle:** Zwischen zwei Spalten liegt ein Kanal. Jedes Netz bekommt darin eine eigene senkrechte Spur (Left-Edge-Zuweisung), waagrechte Stücke liegen auf Pin-Höhe. Rückwärtskanten laufen über eine Spur oberhalb oder unterhalb der Bausteine, nie zwischen Bausteinen einer Spalte hindurch, wenn dort keine freie Spur ist. Gezogene Bausteine, die einen Kanal versperren, verschieben die Spur, nie den Baustein.
4. **Prüfen und reparieren:** `pruefeGeometrie(plan)` liefert alle Verstöße gegen die Regeln 1 bis 7. Ein Verstoß gegen 1 bis 3, 5 oder 6 ist ein Fehler der Führung, nie ein Zustand, der gezeichnet wird: Die Führung weicht auf eine äußere Spur aus; reicht das nicht, wird die betroffene Leitung durch Fahnen ersetzt. Eine Kreuzung, die zu nah an einem Knick oder Pin liegt (Regel 4), verschiebt die Spur um einen Rasterpunkt.
5. **Kennfarben:** Netze mit Kreuzungen bilden einen Graphen (Kante = kreuzen sich). Farben aus einer festen Reihe von 5 Kennfarben, vergeben nach DSATUR, bei Gleichstand nach Reihenfolge im Text; so bleiben Farben stabil. Bräuchte ein Netz eine sechste Farbe, wird es als Fahne gezeichnet. Fahnen sind damit der seltene Notfall, nicht der Normalfall.
6. **Anzeige:** Tipp auf eine Leitung, ein Namensschild oder eine Fahne hebt das ganze Netz hervor („Netz zeigen“), in Tinte, ohne Wertung. In der Simulation behalten gefärbte Leitungen ihre Kennfarbe; den Wert zeigt die Stärke (1 = 3 pt, volle Farbe; 0 = 1,5 pt, Farbe auf 45 %), so bleibt der Signalfluss sichtbar und Bedeutung hängt nie nur an Farbe. Ungefärbte Leitungen nutzen wie bisher `--signal-1`/`--signal-0`.
7. **Kennfarben im Theme:** `--wire-1` bis `--wire-5` in `docs/design/theme.md` und `tokens.json`, hell und dunkel und „Kontrast erhöhen“. Keine davon ist Blau, Grün, Koralle oder Gold (die tragen schon Bedeutung). `kontrast.mjs` prüft: jede Kennfarbe mindestens 3:1 auf `--paper` und `--sheet`, und je zwei Kennfarben unterscheidbar auch bei Rot-Grün-Schwäche (Abstand nach CIEDE2000 mindestens 15 unter Deuteranopie- und Protanopie-Simulation).

Messgröße: höchstens 8 ms für Schichtung und Führung bei 64 Bausteinen auf dem Rechner des Prüfers (iPhone 15 ist etwa gleich schnell); geprüft im Unit-Test mit Grenze 50 ms, damit langsame CI-Läufe nicht flattern.

Lernschutz: Das Verfahren ordnet und zeichnet nur, was im eigenen Text steht. Es legt keine Verbindung an, entfernt keine und erfindet keine Namen: Namensschilder und Fahnen zeigen nur Namen, die im HDL schon stehen.

## 4. UI-Fehler der Vorlage und die Regel dagegen

| Fehler in der Web-IDE | Regel in der App | Prüfung |
|---|---|---|
| Alle 30 Bedienelemente der Chipseite unter 44 × 44 (BEFUNDE.md) | Jedes Ziel ≥ 44 × 44 pt am Bildschirm | UI-Wächter (H0) |
| Bildschirm fest 512 px breit, läuft über | Kein Überlauf außer in ausgewiesenen Rollflächen | UI-Wächter |
| Bus-Bits 1 rem breit, Zeile bricht nicht um | Bitreihe 2 × 8 à 44 pt | UI-Wächter, H4 |
| `visibility:hidden` lässt Lücken | Nicht vorhandene Bedienelemente werden nicht gerendert | Biome-Regel S16 (H0) |
| Tooltips nur beim Überfahren (`data-tooltip`, `title`) | Jede Information sichtbar oder per Tipp; keine Hover-Tooltips | Biome-Regel S17 (H0) |
| Globale Tasten-Listener (Tastatur, Laufleiste, Eval) | keine (K7) | K7 Kriterium 1 |
| Englische Festtexte („Input pins“, „Steps:“) | Lingui überall (S14) | `npm run check:regeln` |
| Callback-Lecks je Render in `pinout.tsx` | Neue Ansichten nutzen die Stores, nicht `PinResetDispatcher` | Code-Durchsicht des Prüfers |
| Globale SVG-Regeln `path, polygon` in `chip.scss` | Nur CSS-Module (S10) | `npm run check:regeln` |
| Testskript-Highlight verschwindet nach Bearbeitung | Skript ist nur lesbar; Markierung folgt dem Lauf | H3 e2e |

## 5. Entscheidungen, die dieser Plan trifft

Diese Punkte folgen aus Prinzipien und Inventur; der Nutzer kann sie vor dem Start ändern.

1. **Kreuzungen erlaubt, aber farbig und benannt** (Abschnitt 3, Vorgabe des Nutzers). Hart verboten ist, dass Leitungen in Bausteine ragen, auf anderen Leitungen liegen oder Beschriftungen schneiden. Nur Leitungen mit Kreuzung bekommen Kennfarbe und Namensschild; Fahnen bleiben Notfall. Keine Brückenbögen: Der fehlende Punkt unterscheidet Kreuzung und Abzweig schon eindeutig.
2. **Kein Eval-Knopf** (Abschnitt 1).
3. **Haltepunkte aus dem Java-Original kommen hinzu**, obwohl die Web-IDE sie nicht hat. Der Kern speichert sie schon; es fehlt nur die Auswertung.
4. **Ein Zahlenformat je Chip** statt je Pin (Java-Verhalten), damit Pins, Geräte und Testtabelle gleich lesen.
5. **„Alle Chips testen“** zählt jeden Lauf wie einen einzelnen Testlauf (Serie, Status), zeigt aber am Ende eine Übersicht statt mehrerer Abschluss-Momente.

## 6. Änderungen an K4

- **Kriterium 3 („Schleife“)** gilt nur für kombinatorische Schleifen. Eine Verbindung, die über ein getaktetes Teil zurückführt, wird angenommen. Neuer Test `Schleife über DFF` im selben Lauf.
- **Lage der Bausteine und Drahtführung** kommen aus H1 (`schaltplan/fuehrung.ts`), nicht aus einer eigenen Schichtung in `layout.ts`. `layout.ts` liest und schreibt nur noch die Layout-Datei.
- Der Pfad der Layout-Datei wird `/layouts/<kapitel>/<Chip>.json` (bisher fest `01`); im freien Modus `/layouts/eigene/<Chip>.json`.
- K4 startet erst, wenn H1 gemergt ist.

## 7. Parität mit der Web-IDE

AGENTS.md verlangt, dass jede Aufgabe ihre offenen Posten aus `docs/parity/CHECKLISTE.md` nennt und abhakt (`[x] … ⇒ wo in der App, womit geprüft`; `[-] … ⇒ Grund` nur mit Entscheidung). Stand: 80 offene Posten im Bereich `chip` (`node docs/parity/inventar.mjs --offen chip`). Jeder ist genau einer Aufgabe zugeordnet. Posten nie löschen oder umformulieren.

| Aufgabe | Inhalt | Posten |
|---|---|---|
| H3 Takt und Testlauf | Takt, Zurücksetzen, Testlauf, Testauswahl, Meldungen zum Testlauf; dazu Nachweis für Editor, Autosave und Syntaxmeldungen, die K2/K3 schon gebaut haben | `chip-d0f57c`, `chip-734d35`, `chip-953784`, `chip-db059c`, `chip-b5a1e5`, `chip-bdf7e6`, `chip-0be9a6`, `chip-377dbc`, `chip-393178`, `chip-cc4669`, `chip-a9e095`, `chip-624f78`, `chip-2726e8`, `chip-ab9cb3`, `chip-d9885d`, `chip-1fde56`, `chip-5d16e8`, `chip-c863fb`, `chip-ff7add`, `chip-e1de8e`, `chip-65fb4c`, `chip-9656cc`, `chip-3a9d61`, `chip-99ba9c`, `chip-715c34`, `chip-b73b2b`, `chip-e7d307`, `chip-f5d9bc`, `chip-c99de1` |
| H4 Zahlen und Innenleben | Pins (Ein-, Aus-, innere), Bits umschalten, Zahlen eingeben, Format, sofortige Auswertung | `chip-9f0f25`, `chip-276bdf`, `chip-f6c507`, `chip-0431d8`, `chip-189703`, `chip-d4d63f`, `chip-eae75e`, `chip-c3515c`, `chip-d61876`, `chip-8f17d1`, `chip-b0c5a9`, `chip-62e33f`, `chip-9f2c16`, `chip-c2c511`, `chip-d6befa`, `chip-371124`, `chip-ac5c9c` |
| H5 Geräte | alle Visualisierungen (ALU, Register, RAM, Bildschirm, Tastatur) | `chip-0c721e`, `chip-28760e`, `chip-666eeb`, `chip-5d915d`, `chip-0de75c`, `chip-fa3cb9`, `chip-bbd40b`, `chip-bb0cc4`, `chip-f74dcc`, `chip-707393`, `chip-0b11a1`, `chip-7d7521`, `chip-e5cb0c`, `chip-da4b04`, `chip-5722f5`, `chip-902c3c`, `chip-d09e31` |
| H6 Freier Simulator | Projekt- und Chipwahl, Datei öffnen, Herunterladen, Builtin-Schalter, letzter Stand nach Neustart | `chip-55c170`, `chip-6b87f1`, `chip-fbcb6b`, `chip-999ebf`, `chip-2f9a85`, `chip-344669`, `chip-825432`, `chip-49c1de`, `chip-c9117f`, `chip-3bb00b`, `chip-069c64`, `chip-de6762`, `chip-1e3bc3`, `chip-b6d5e3`, `chip-57c2e3`, `chip-d0ce6c` |
| H4 (entfällt) | Eval-Knopf entfällt, Entscheidung 2 in Abschnitt 5: Die App wertet sofort aus (abgehakt mit `[-]` in H4) | `chip-68e10f` |

H0, H1 und H2 haben keine Posten im Bereich `chip`.

---

## Aufgaben

Reihenfolge und Abhängigkeiten:

| Welle | Aufgaben | Hängt ab von |
|---|---|---|
| A | H0 UI-Wächter · H1 Leitungsführung · H2 Kapitel 2, 3, 5 | – (H0 prüft, was es schon gibt) |
| B | K4 Schaltplan (geändert) · H3 Takt und Testlauf · H4 Zahlen und Innenleben | K3 gemergt; K4 auch H1 |
| C | H5 Geräte · H6 Freier Simulator | H4 (Zahlenblock), K7 (Tastatur-Blatt); H6 auch H2 |

H1 und H2 berühren getrennte Ordner. H3 und H4 teilen `werkbank/pins.tsx`; H4 legt dort die Abschnitte an, H3 setzt nur die Takt-Taste in die Kopfzeile, darum läuft H3 nach H4 oder rebased darauf.

Jede Aufgabe ab Welle B hat als zusätzliches Kriterium: **Parität**: Ihre Posten aus Abschnitt 7 sind abgehakt (`node docs/parity/inventar.mjs --offen chip` listet keinen davon mehr, `npm run check:parity` → exit 0). Außerdem: **UI-Wächter grün** (`npm test -w e2e -- --project=iphone15 --grep "UI-Wächter"` → exit 0), und für jede neue Ansicht einen Zustand im Katalog (`*.zustaende.tsx`), damit der Wächter ihn sieht.

## H0 UI-Wächter

**Ziel.** Ein e2e-Test findet die Fehlerklassen aus Abschnitt 4 automatisch in jedem Zustand der Werkbank und des Katalogs: Überlauf, Ziele unter 44 pt, verdeckte Ziele (die Mitte eines Bedienelements trifft ein anderes Element), Inhalt unter Dynamic Island oder Home-Indikator, abgeschnittener Text ohne Auslassungszeichen, Konsolenfehler. Er läuft über alle Katalog-Zustände und über die Werkbank für `Not`, `Mux16`, `ALU`, `Bit`, `RAM8`, `PC`, `CPU`, `Computer` (soweit der Chip schon in der Werkbank öffnet), je in Hell und Dunkel, Standard und AX5, Hoch- und Querformat. Dazu zwei Biome-Regeln.

**Dateien.** neu `e2e/tests/mobile/ui_waechter.spec.ts`, neu `e2e/tests/mobile/waechter.ts` (Messfunktionen), neu `biome/regeln/s16-sichtbarkeit.grit` (kein `visibility: hidden` und kein `visibility:"hidden"` in `web/src/mobil`), neu `biome/regeln/s17-hover.grit` (kein `title=`, `data-tooltip`, `:hover` ohne `@media (hover: hover)` in `web/src/mobil`), je mit Beispielen wie S15.

**Nicht-Ziele.** Legacy-Seiten. Fehler beheben, die der Wächter in K3 findet: Die gehen als Befund an K3 zurück.

**Abnahmekriterien.**

1. Der Wächter schlägt an, wenn man ihn gegen absichtlich kaputte Katalog-Zustände laufen lässt (je einer pro Fehlerklasse unter `katalog/fehlerprobe.tsx`, nur im Test sichtbar), und meldet jede Klasse mit Zustand und Element.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "UI-Wächter Selbsttest" > "$TMPDIR/h0.log" 2>&1; echo $?` → `0`.
2. Gegen die echte App ist er grün, oder jeder Befund steht mit Zustand in `docs/mobil/uebergabe/h0-befunde.md` und ist als Befund an die zuständige Aufgabe übergeben.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "UI-Wächter" > "$TMPDIR/h0b.log" 2>&1; echo $?` → `0`, oder `test -s docs/mobil/uebergabe/h0-befunde.md`.
3. S16 und S17 greifen mit ihren Beispielen.
   Prüfung: `npm run check:regeln` → exit 0.
4. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## H1 Leitungsführung

**Ziel.** Ein reines Modul (kein React), das aus einer Netzliste und gespeicherten Lagen ein Bild aus Bausteinen, Drahtsegmenten, Abzweigpunkten, Kreuzungen, Kennfarben (Index 1 bis 5 oder keiner), Namensschildern, Fahnen und Konstantenmarken berechnet, nach dem Verfahren und den Regeln aus Abschnitt 3. Dazu `pruefeGeometrie`, die jeden Regelverstoß benennt. Dazu die Kennfarben im Theme (Abschnitt 3, Punkt 7).

**Dateien.** neu `web/src/mobil/werkbank/schaltplan/netzliste.ts` (Typen: Netz, Baustein, Pin, Breite, getaktet), neu `schaltplan/fuehrung.ts` (Schichtung, Kanäle, Marken), neu `schaltplan/geometrie.ts` (`pruefeGeometrie`), neu `schaltplan/fuehrung.test.ts`, neu `schaltplan/zufall.ts` (Netzlisten-Generator mit Seed, nur für Tests), neu `schaltplan/kennfarben.ts` (DSATUR). Maße aus `theme/touch.ts`. Theme: `docs/design/theme.md`, `docs/design/tokens.json`, `docs/design/kontrast.mjs` (Kennfarben `--wire-1` bis `--wire-5` und ihre Prüfung).

**Nicht-Ziele.** Zeichnen, Gesten, Einlesen von HDL (K4). Keine Kurs-Lösungen als Testdaten: Tests nutzen Zufallsnetzlisten und erfundene Chips (z. B. „Mehrheit“ aus drei Eingängen), nie eine Verdrahtung eines Kurs-Chips.

**Abnahmekriterien.**

1. Für 500 Zufallsnetzlisten (Seeds 1 bis 500; 1 bis 64 Bausteine; Fan-out bis 8; Busse; Konstanten; Rückkopplungen über getaktete Teile) meldet `pruefeGeometrie` keinen Verstoß.
   Prüfung: `npm test -w web -- fuehrung > "$TMPDIR/h1.log" 2>&1; echo $?` → `0`, Testname beginnt mit `Zufall`.
2. `pruefeGeometrie` erkennt jede Regel: je ein absichtlich kaputtes Bild für Segment im Baustein, Segment durch Beschriftung, Pin schräg oder von innen angefahren, Überschießen über den Pin, Überlappung auf einer Linie, Berührung, Kreuzung zu nah am Knick, Kreuzung gleicher Kennfarbe, Kreuzung ohne Namensschild, zu enge Parallele, Vierer-Knoten, Überlappung von Bausteinen, offener belegter Pin.
   Prüfung: im selben Lauf, Testnamen beginnen mit `Verstoß`; `grep -c "Verstoß" "$TMPDIR/h1.log"` → mindestens `13`.
3. Stabil: Verschieben eines Bausteins oder Hinzufügen eines neuen ändert die Lage keines anderen; zweimal dieselbe Eingabe ergibt gleiche Ausgabe.
   Prüfung: im selben Lauf, Testnamen beginnen mit `Stabil`.
4. Sparsam: Bei planaren Zufallsnetzlisten (Generator-Option) entstehen in mindestens 95 % der Fälle keine Kreuzungen. Über alle 500 Zufallsnetzlisten sind höchstens 2 % der Netze Fahnen. Netze ohne Kreuzung haben nie eine Kennfarbe.
   Prüfung: im selben Lauf, Testname `Sparsam`.
4a. Kennfarben im Theme: `node docs/design/kontrast.mjs` → exit 0 und prüft `--wire-1` bis `--wire-5` (Kontrast und Unterscheidbarkeit bei Rot-Grün-Schwäche, hell, dunkel, „Kontrast erhöhen“).
   Prüfung: `node docs/design/kontrast.mjs > "$TMPDIR/kontrast.log" 2>&1; echo $?` → `0`; `grep -c "wire-" "$TMPDIR/kontrast.log"` → mindestens `5`.
5. Zeit: 64 Bausteine in unter 50 ms.
   Prüfung: im selben Lauf, Testname `Zeit`.
6. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## H2 Kapitel 2, 3 und 5

**Ziel.** Die Manifeste für Kapitel 2, 3 und 5 sind gefüllt wie Kapitel 1: Gruppen in der Reihenfolge von `CHIP_PROJECTS` bzw. `CHIP_ORDER["05"]`, Anschlüsse, Aufträge aus den Kopfkommentaren der Vorlagen, `wiederIn` nur mit Kapitelnummern, Grundsteine aus `BUILTIN_CHIP_PROJECTS` (Kapitel 3: DFF; Kapitel 5: Screen, Keyboard, DRegister, ARegister, ROM32K, RAM16K), `blattReiter` je Chip einschließlich `geraete` (neu in `BlattReiterId`). Die Platinen dieser Kapitel öffnen jeden Chip in der Werkbank.

**Dateien.** neu `web/src/mobil/kapitel/02.ts`, `03.ts`, `05.ts`, `kapitel/index.ts`, `kapitel/typen.ts` (`BlattReiterId` um `geraete`, `blattReiter` je Chip statt je Kapitel), `kapitel/manifest.test.ts`.

**Nicht-Ziele.** Takt, Geräte, Werkbank-Änderungen (H3 bis H5). Kapitel 4 und 6 bis 12.

**Abnahmekriterien.**

1. Jeder Chip aus `CHIP_PROJECTS["02"|"03"|"05"]` steht genau einmal im Manifest seines Kapitels, mit Auftrag und Anschlüssen, die zur Vorlage passen (Breiten aus dem geparsten Vorlagen-HDL).
   Prüfung: `npm test -w web -- manifest > "$TMPDIR/h2.log" 2>&1; echo $?` → `0`.
2. Lernschutz: Kein Auftrag und kein Grundstein-Text enthält einen anderen Chip-Namen aus `CHIP_PROJECTS` als den eigenen; `wiederIn` enthält nur Zahlen.
   Prüfung: im selben Lauf, Testname beginnt mit `Lernschutz`.
3. Am iPhone 15: Bauen › Kapitel 3 › PC öffnet die Werkbank mit Titel „PC“.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Platine Kapitel 3"` → exit 0.
4. Validierung grün. Prüfung: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Haiku (Datenarbeit nach Vorbild Kapitel 1, Dateien genannt).

## H3 Takt und Testlauf

**Ziel.** Getaktete Chips sind in der Werkbank voll bedienbar und jeder Test aus Kapitel 1 bis 5 läuft wie im Original: Takt-Taste mit Phase und Zeit, Zurücksetzen, Tempo, Segment Tabelle · Skript · Vergleich · Ausgabe mit Markierung der aktuellen Zeile, Testwahl bei mehreren Tests, `echo` in der Statuszeile, Zähler, Haltepunkte (Abschnitt 2, „Test“). Im Kern wertet `Test.step()` die Haltepunkte aus.

**Dateien.** `simulator/src/test/tst.ts` und neu `simulator/src/test/haltepunkt.test.ts` (Auswertung nach jedem Schritt: hält einmal bei Gleichheit, greift wieder nach Änderung), `web/src/mobil/werkbank/` (`takt.tsx`, `testansicht.tsx`, `testlauf.ts`, `haltepunkte.tsx`, Tests), neu `e2e/tests/mobile/takt.spec.ts`.

**Nicht-Ziele.** Geräte (H5), Zahlenblock (H4; Haltepunkt-Werte nutzen ihn, darum nach H4).

**Abnahmekriterien.**

1. Kern: Ein Haltepunkt `time = 3` hält den Lauf von `Bit.tst` genau einmal bei Zeit 3; nach Weiterlaufen hält er nicht erneut, solange `time` nicht wieder 3 wird; `clearBreakpoints` entfernt alle.
   Prüfung: `npm test -w simulator -- haltepunkt > "$TMPDIR/h3k.log" 2>&1; echo $?` → `0`.
2. Am iPhone 15, Kapitel 3 › Bit mit der Vorlage: „Takt“ zweimal tippen → Zeitanzeige „1“; nach einmal tippen stand „0+“; „↺ Zurücksetzen“ → „0“. Die Taste misst mindestens 44 × 44 pt.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Takt Bit" > "$TMPDIR/h3.log" 2>&1; echo $?` → `0`.
3. Am iPhone 15, Kapitel 5 › CPU: Menü am Testtitel bietet „CPU“ und „CPU-external“; Segment „Skript“ zeigt die `.tst` mit markierter aktueller Zeile nach einem „Schritt“.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Test CPU Skript"` → exit 0.
4. Tempo erscheint bei `RAM16K` und nicht bei `Not`.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Tempo sichtbar"` → exit 0.
5. Ein Testlauf ändert festgestellte Eingänge nicht; danach steht der Takt wieder auf dem Stand vor dem Lauf.
   Prüfung: `npm test -w web -- testlauf` → exit 0.
6. UI-Wächter grün. Validierung grün: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## H4 Zahlen und Innenleben

**Ziel.** Zahlenblock als Blatt, Bitreihe 2 × 8 für Busse, Zahlenformat Dez · Hex · Bin je Chip (gespeichert in der Layout-Datei), Abschnitte „Innere Drähte“ und „Bauteile“ im Reiter Pins mit Part-Pins und Sprung in Text bzw. Schaltplan (Abschnitt 2).

**Dateien.** neu `web/src/mobil/ui/zahlenblock.tsx` (+ `.module.css`, `.zustaende.tsx`, `.test.tsx`), neu `web/src/mobil/werkbank/zahlen.ts` und `.test.ts` (Formatieren und Einlesen je Breite und Format, mit Vorzeichen bei Dez), `web/src/mobil/werkbank/pins.tsx`, neu `werkbank/bauteile.tsx`, `werkbank/eingaenge.ts` (Format neben `fest`).

**Nicht-Ziele.** Geräte (H5). Busse im Schaltplan bearbeiten (K4).

**Abnahmekriterien.**

1. `zahlen.ts`: Für die Breiten 1, 2, 3, 8, 15, 16 und alle drei Formate ist Einlesen(Formatieren(x)) = x für alle gültigen Werte; Werte außerhalb der Breite werden abgelehnt mit der Grenze im Ergebnis; Dez zeigt 16-Bit-Werte mit Vorzeichen (-1 für 0xFFFF).
   Prüfung: `npm test -w web -- zahlen > "$TMPDIR/h4.log" 2>&1; echo $?` → `0`.
2. Der Zahlenblock zeigt `A–F` nur in Hex und `±` nur in Dez; „Fertig“ ist bei ungültigem Wert gesperrt.
   Prüfung: `npm test -w web -- zahlenblock` → exit 0.
3. Am iPhone 15, Kapitel 1 › Not16: Bit 0 antippen → Wert 1; Format Hex → `0x0001`; Wert antippen, `F F F F` eingeben, Fertig → alle 16 Bits 1, Ausgang 0. Kein iOS-Tastaturfeld erscheint dabei.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Zahlenblock Not16"` → exit 0.
4. Reiter Pins zeigt für eine Datei mit zwei Bauteilen beide in Textreihenfolge mit „eigen“ oder „eingebaut“; Antippen zeigt deren Pins mit Werten.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Bauteile Liste"` → exit 0.
5. UI-Wächter grün. Validierung grün: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## H5 Geräte

**Ziel.** Reiter Geräte mit ALU, Registern, RAM, ROM, Bildschirm und Tastatur wie in Abschnitt 2 „Geräte“, für eingebaute Chips und für eingebaute Bauteile im eigenen Chip, in fester Reihenfolge. Die Ansichten lesen den Simulator-Zustand über den Store und aktualisieren sich nach Takt, Testschritt und Eingabe.

**Dateien.** neu `web/src/mobil/werkbank/geraete/` (`geraete.tsx`, `alu.tsx`, `register.tsx`, `speicher.tsx`, `bildschirm.tsx`, `tastatur.tsx`, `finden.ts` mit Test: welche Geräte ein Chip enthält, rekursiv), Zustände im Katalog, neu `e2e/tests/mobile/geraete.spec.ts`. Wiederverwenden: Hack-Tastatur-Blatt aus K7, Laden von `.hack`/`.asm` aus `components/src/chips/memory.tsx` (`doLoad`) als Funktion herauslösen statt kopieren.

**Nicht-Ziele.** CPU-Emulator-Seite (Kapitel 4). Neue Simulator-Logik.

**Abnahmekriterien.**

1. `finden.ts`: `Computer` liefert Register, ALU, ROM, RAM, Bildschirm, Tastatur in dieser Reihenfolge; `Xor` liefert nichts, und der Reiter Geräte fehlt dann.
   Prüfung: `npm test -w web -- finden > "$TMPDIR/h5.log" 2>&1; echo $?` → `0`.
2. Am iPhone 15, Kapitel 3 › RAM8 eingebaut ausprobieren: `address` 5, `in` 42, `load` 1, Takt zweimal → RAM-Zeile 5 zeigt 42 und ist markiert; „Springen“ zu 7 rollt Zeile 7 ins Bild.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Geräte RAM8"` → exit 0.
3. Der Bildschirm ist in Hoch- und Querformat ganz sichtbar ohne Überlauf; Antippen öffnet das Vollbild.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Geräte Bildschirm"` → exit 0.
4. Am iPhone 15, Kapitel 5 › Computer: ROM › „Programm laden“ mit einer `.hack`-Datei zeigt deren erste Zeile im Format Bin.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Geräte ROM laden"` → exit 0.
5. UI-Wächter grün. Validierung grün: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

## H6 Freier Simulator und „Alle Chips testen“

**Ziel.** Werkzeugkasten › Hardware-Simulator öffnet die Dateiliste aus Abschnitt 2 statt der alten Chipseite: Ordner 01, 02, 03, 05, Eigene; „Neuer Chip“; „Importieren“ (`.hdl`, `.tst`, `.cmp`, `.zip` über A4); Öffnen in der Werkbank. Reiter Test ⋯ › „Anderes Testskript …“. Platine ⋯ › „Alle Chips testen“ testet alle Chips des Kapitels nacheinander und zeigt eine Übersicht (Chip, ✓ oder erste abweichende Zeile), wie `grade` der CLI. Platine ⋯ › „Kapitel teilen“ als ZIP.

**Dateien.** neu `web/src/mobil/werkbank/frei/` (`dateiliste.tsx`, `neuer_chip.tsx`, `neuer_chip.test.ts`), `web/src/mobil/kapitel/werkzeuge.ts` (Eintrag `chip` zeigt auf die Dateiliste), neu `web/src/mobil/platine/alle_testen.tsx` und `alle_testen.test.ts`, neu `e2e/tests/mobile/frei.spec.ts`.

**Nicht-Ziele.** Ordnerverwaltung jenseits von Anlegen und Löschen einer Datei. Die alte Chipseite reparieren (sie bleibt als Legacy-Referenz, aus der App nicht mehr erreichbar).

**Abnahmekriterien.**

1. „Neuer Chip“ mit `Mehrheit` legt `/projects/eigene/Mehrheit.hdl` mit genau `CHIP Mehrheit {\n    IN ;\n    OUT ;\n\n    PARTS:\n}\n` an; ein ungültiger oder schon vorhandener Name wird mit Grund abgelehnt.
   Prüfung: `npm test -w web -- neuer_chip > "$TMPDIR/h6.log" 2>&1; echo $?` → `0`.
2. „Alle Chips testen“ meldet jeden Lauf an den Fortschritts-Store wie ein einzelner Testlauf und zeigt höchstens eine Übersicht, keinen Abschluss-Moment.
   Prüfung: `npm test -w web -- alle_testen` → exit 0.
3. Am iPhone 15: Bauen › Werkzeugkasten › Hardware-Simulator zeigt die Ordner; 02 › HalfAdder öffnet die Werkbank. Die alte Chipseite ist aus der App nicht erreichbar.
   Prüfung: `npm test -w e2e -- --project=iphone15 --grep "Freier Simulator"` → exit 0.
4. UI-Wächter grün. Validierung grün: `npm run check` → exit 0, `npm test` → exit 0.

**Modell.** Sonnet.

---

## Prüfer

Je Aufgabe der Subagent `evaluator` mit dem Pfad dieser Datei und der Kennung (H0 bis H6), erst wenn `npm run check` und die genannten Tests grün sind. Er prüft zusätzlich:
- Lernschutz: keine Verbindung, kein Name nach `=`, kein Vorschlag, den die Person nicht selbst gemacht hat; keine Kurs-Lösung in Tests oder Katalog-Zuständen.
- „Nur Mobil“: kein `--project=chromium`, keine Änderung an Legacy-Seiten.
- Sichtprüfung im iOS-Simulator (iPhone 15) nach jeder Welle, mit Screenshots, die der Prüfer selbst mit Read ansieht.
