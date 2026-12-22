# U: Blätter, Seitentitel und billige Kleinigkeiten

Stand 2026-12-22, geplant gegen `mobile/main` (`1167f4e` plus offene Änderungen). Status: **U1 bis U5 umgesetzt**, Sichtprüfung in [../mobil/uebergabe/u-gesamt-sicht.md](../mobil/uebergabe/u-gesamt-sicht.md).
Entwurf zum Anfassen: [../design/prototyp/blatt.html](../design/prototyp/blatt.html).

## Auftrag des Nutzers

1. Karten global reparieren, zum Beispiel die Nand-Karte: Der Inhalt soll nicht von der Überschrift getrennt sein und kein eigener Rahmen im Rahmen. Wer die Karte ganz zurückrollt, soll sie damit auch schließen.
2. Weitere Billigkeiten und Anfängerfehler finden.
3. Prüfen, ob das Framework sauber genug ist, damit solche Korrekturen wirklich überall gelten.

## Befund am Framework

**Was trägt:** Alle Blätter laufen durch `ebenen/ebene.tsx`, alle Seiten durch `ui/bildschirm.tsx`. Farben, Abstände, Kartenform und Druckverhalten sind durch 26 Lint-Regeln gesichert. Eine Korrektur an diesen Stellen wirkt daher in der ganzen App.

**Was fehlt:**

| Nr. | Lücke | Folge |
|---|---|---|
| L1 | Kein Test misst, wie sich ein Blatt *anfühlt*: Ziehen am Inhalt, Zurückfedern, Schließen | Die Mängel B1 bis B3 blieben bei grünen Tests unbemerkt |
| L2 | Zwei Blätter (`Ebene` und `DauerBlatt`) mit doppeltem Kopf, Griff, Titel und Rollbereich in zwei CSS-Dateien | Jede Korrektur muss zweimal gemacht werden |
| L3 | S24 (kein React-Zustand je Fingerbewegung) sieht keine Hilfsfunktionen. `ebene.tsx`, `blatt.tsx` und `bildschirm_stapel.tsx` setzen `setZug` bei jeder Bewegung | Ziehen rendert den ganzen Inhalt neu |
| L4 | Menü und Rückfrage haben keinen eigenen Baustein, sie sind je Stelle aus `Blatt`, `Liste` und `Knopf` gebaut | Löschen fragt mal im Blatt mit „Done“, mal im Fenster mit „Cancel“ |
| L5 | `Karte` und `Liste` wissen nicht, ob sie auf Papier oder auf einem Blatt liegen | Unsichtbare Karte, doppelter Einzug (B7, B8) |
| L6 | Der Texttest prüft nur Lingui-Texte in `web/`, nicht feste Titel aus `components/` | Deutsche Abzeichen in englischer App (B9) |

## Befunde in der App

Gemessen in WebKit (iPhone 15). „Code“ heißt: im Quelltext gelesen, nicht im Bild gemessen.

| Nr. | Befund | Ursache | Aufgabe |
|---|---|---|---|
| B1 | Nand-Blatt: Die Überschrift steht, darunter rollt ein eigener Rahmen und schneidet hart ab. Ziehen am Inhalt schließt nicht | `.inhalt` hat ein eigenes `overflow`, die Geste gilt nur im Kopf | U1 |
| B2 | Losgelassen springt das Blatt in einem Bild von 179 auf 59 pt zurück | `setZug(0)` ohne Bewegung | U1 |
| B3 | Beim Schließen ist das Blatt nach einem Bild weg | `if (!offen) return null` | U1 |
| B4 | „Me“, „Blueprint“, „Learn“: Der große Titel steht fest, darüber 44 pt leer, der Inhalt wird darunter hart abgeschnitten | `Navigationsleiste gross` liegt außerhalb der Rollfläche | U2 |
| B5 | Auch ohne großen Titel schneidet die Leiste den Inhalt ohne jede Kante ab (Kapitelseite) | kein Zustand „gerollt“ | U2 |
| B6 | Zurück-Wischen, das man abbricht, springt zurück (Code) | `setZug(null)` ohne Bewegung in `bildschirm_stapel.tsx` | U2 |
| B7 | Menüzeilen sind gegenüber der Überschrift um 16 pt eingerückt, haben keine Symbole, „Reset“ und „Delete“ sehen aus wie alles andere | L4, L5 | U3 |
| B8 | „No video yet“ hängt grundlos eingerückt im Auftrag: eine Karte in Blattfarbe auf dem Blatt | L5 | U3 |
| B9 | „Erstes Grün“, „VM-Übersetzer“ neben „Badges“ und „days in a row“ | feste Titel in `components/src/stores/progress.badges.ts` | U4 |
| B10 | Zerrissene Wörter: „Com-pare“, „Out-put“ in Reitern, „lay-er“, „tem-plates“ | `hyphens: auto` ist in `Text` und `Segment` die Voreinstellung | U3 |
| B11 | Reiter schalten hart um, die helle Fläche gleitet nicht | jede Option malt ihre eigene Fläche | U3 |
| B12 | Doppelter Abstand vor „Files“ und „App“ (53 statt 24 pt), auf anderen Seiten stimmt er | `Abschnitt` und `Stapel` setzen beide Abstand | U3 |
| B13 | Zurück-Text „Blu…“ im Hardware-Simulator | wird gekürzt statt weggelassen | U2 |
| B14 | Großes Werkbank-Blatt schneidet den Umschalter „Text / Schematic“ mittendurch | Oberkante 59 pt passt nicht zu dem, was darunter liegt | U5 |
| B15 | Kommentarkarte im Editor ragt rechts über den Seitenrand (10 statt 16 pt), darüber eine leere Zeile „1“, Pfeil als schräg gestelltes Schriftzeichen | eigener Stil in `shell/hdl_editor.ts` und `editor.scss` | U4 |
| B16 | „IN a, b“ und „OUT out“ im Auftrag in Fließschrift statt Codeschrift | `Text` statt `Code` in `werkbank/auftrag.tsx` | U4 |
| B17 | „Built in. Tap to try it.“ sitzt weder zur Kachel noch zum Namen mittig | `ui/eingebaut.module.css` | U4 |
| B18 | Nand-Zeichnung: Schalter berühren den unteren Kachelrand, die Leitung an `b` macht einen winzigen Knick, das Punktraster endet in grauen Seitenstreifen | `ui/schaltbild`, `ui/chip_zeichnung` | U4 |
| B19 | Schließen-Kreuz ist ein Schriftzeichen „×“ statt eines Symbols | `ui/karte.tsx` | U3 |
| B20 | „Insert part“: Zwischen Suchfeld, Hinweis und Gruppen fehlt der Abstand, der Fokusring deckt „Test passed …“ an (gefunden bei U1) | `werkbank/bauteil_blatt.tsx` ohne `Stapel` | U4 |

**Nicht in diesem Paket:** CPU-Emulator, Assembler, VM, Compiler, Bitmap-Editor und „About“ zeigen weiter die alte Web-Oberfläche (türkise Kästen, Emoji-Knöpfe, andere Schrift). Das ist der größte verbliebene Bruch. Er lässt sich nicht polieren, diese Werkzeuge müssten neu gebaut werden. „Learn“ ist leer, bis `mobile/l1-lektionen` zusammengeführt ist.

## Entwurf

### Blatt: ein Stück, eine Rollfläche

- Die Ebene enthält **einen** Roller. Darin liegen ein durchsichtiger Freiraum und das ganze Blatt mit Griff, Überschrift und Inhalt.
- Die Überschrift und „Done“ rollen mit. Nur der Griff bleibt oben stehen, der Inhalt läuft weich unter ihm aus.
- Nach unten ziehen rollt erst zum Anfang und schiebt in derselben Bewegung das ganze Blatt hinaus. Die Abdeckung wird dabei heller.
- Losgelassen gleitet das Blatt in die nähere Lage: auf oder zu. Beim Öffnen, Schließen und Zurückfedern gibt es keinen Sprung.
- Schließen geht über Ziehen, „Done“, Tipp daneben, Zurück-Wischen und neu über einen Tipp auf den Griff. So ist das Schließen auch am Ende eines langen Blatts nah.

**Warum der native Roller statt eigener Gesten:** Hat WebKit einmal zu rollen begonnen, bekommt eine eigene Geste den Finger nicht mehr. Der Übergang „rollen, dann zuziehen“ wäre in einer Bewegung nicht möglich. Der native Roller kann ihn von selbst, samt Schwung und ohne React-Render.

**Erprobt** im iOS-Simulator (iOS 26.3, Safari): Überschrift rollt mit, Zuziehen aus gerolltem Inhalt in einer Bewegung, kurzer Zug federt zurück, kurzes Blatt. **Nicht erprobt:** in der App selbst, auf dem iPhone, mit Tastatur, VoiceOver, AX5 und im Querformat.

**Sackgasse, nicht wiederholen:** `scroll-snap-type: mandatory` schließt das Blatt sofort nach dem Öffnen, `proximity` lässt es halb offen stehen. Deshalb rastet eigener Code nach dem Loslassen ein.

**Nachtrag aus U1:** Das gilt nur, wenn auch der Freiraum ein Einrastpunkt ist. Mit dem Blatt als einzigem hält `mandatory` den Schwung an der Oberkante; so ist es gebaut (framework.md 5.4). Statt die Ebene bis zum Ende eingehängt zu halten (Schritt 2), gleitet ein Abbild hinaus.

### Seite: der Titel läuft mit

- Der große Titel rollt mit dem Inhalt. Ist er oben hinaus, erscheint er klein und mittig in der Leiste.
- Sobald Inhalt unter der Leiste liegt, zeigt sie eine Haarlinie, sonst nicht. Das gilt auf jeder Seite, weil `Bildschirm` es entscheidet.

### Neue Bausteine

| Baustein | Aufgabe |
|---|---|
| `ui/menue` | Blatt mit Zeilen: Symbol ist Pflicht, Zeilen bündig zur Überschrift, Löschendes in Koralle und am Ende |
| `ui/rueckfrage` | Ein Fenster für alles Unumkehrbare: Satz, zerstörender Knopf, „Cancel“ |

## Aufgaben

Reihenfolge: U1 → U2 und U3 parallel → U4. U5 nach U1, unabhängig von U4.

### U1 Blatt neu (Opus)

Dateien: `web/src/mobil/ebenen/*`, `e2e/tests/mobile/ebenen.spec.ts`, neu `e2e/tests/mobile/blatt.spec.ts`.

1. `Blatt` und `Modal` auf einen Roller umbauen, `Modal` rollt ebenfalls als Ganzes.
2. Die Ebene bleibt eingehängt, bis das Schließen fertig ist. Fokus und `inert` gehen sofort zurück, damit die Seite nicht wartet. Bei „Bewegung reduzieren“ blendet das Blatt 150 ms über.
3. Nicht-modales Blatt (Hack-Tastatur) und Zahlenblock: Tasten dürfen das Blatt nicht verschieben.
4. Inhalte mit eigenem senkrechtem Rollen suchen (`Rollfeld`, `speicherliste`, `hack_schirm`, `schaltbild`) und in Blättern auflösen, sonst entsteht der Rahmen im Rahmen erneut.

### U2 Seitentitel und Zurück-Wischen (Sonnet)

Dateien: `ui/bildschirm.*`, `ui/navigationsleiste.*`, `ui/bildschirm_stapel.*`, Aufrufer in `bauplan/`, `ich/`, `nav/kurs.tsx`.

1. Titel mitlaufen lassen, Haarlinie bei gerolltem Inhalt (B4, B5).
2. Abgebrochenes Zurück-Wischen gleitet zurück, die Lage wird direkt am Element gesetzt (B6, L3).
3. Passt der Zurück-Text nicht ganz, steht nur der Pfeil da (B13).

### U3 Bausteine (Sonnet)

Dateien: `ui/{menue,rueckfrage,liste,karte,segment,text,abschnitt,stapel,symbol}.*` und ihre Aufrufer.

1. `Menue` und `Rueckfrage` bauen und alle Menüs und Löschfragen umstellen: `platine/menue`, `werkbank/{menue,zeilen_menue,haltepunkte}`, `ich/dateien`.
2. Karten und Listen auf einem Blatt erkennen ihren Grund und zeigen sich passend (B7, B8).
3. Silbentrennung nur noch im Lesetext und bei AX-Schrift. Reiter brechen nie im Wort (B10).
4. Die helle Fläche der Reiter gleitet per `transform` (B11).
5. Abstand zwischen Gruppen gehört genau einem Baustein (B12). Das Kreuz wird ein Symbol (B19).

### U4 Einzelstellen (Sonnet)

1. Abzeichen bekommen Lingui-Texte in `web/`, `components/` liefert nur die `id` (B9).
2. Kommentarkarte, Auftrag, Nand-Kachel, Nand-Zeichnung (B15 bis B18).

### U5 Werkbank-Blatt (Opus, mit eigenem Vorversuch)

Das dauerhafte Blatt bekommt denselben Unterbau mit drei Raststufen (L2). Die Statuszeile mit „Test“ bleibt dort oben stehen, weil sie ein Bedienfeld ist. Ziehen am Inhalt ändert die Stufe. Die große Stufe endet unter dem Umschalter statt mitten darin (B14).

Dieser Teil ist **nicht erprobt** und riskanter: Der Testlauf rückt Zeilen ins Bild und steuert die Stufe selbst. Zeigt der Vorversuch im Simulator Probleme, bleibt die jetzige Mechanik, und nur Zustand je Bewegung, Zurückfedern und B14 werden behoben.

## Abnahmekriterien

E2E-Befehl, unten kurz `E2E "<Muster>"`: `CI=true npm test -w e2e -- --project=iphone15 --retries=0 --reporter=line --grep "<Muster>"`

| Nr. | Kriterium | Prüfung |
|---|---|---|
| A1 | In jedem Blatt des Katalogs rollt genau ein Element senkrecht, und die Überschrift liegt darin | `E2E "Blatt ein Stück"` |
| A2 | Aus gerolltem Inhalt zurück und unter 60 % der Ruhelage: Das Blatt schließt. Darüber: Es kehrt in die Ruhelage zurück | `E2E "Blatt zuziehen"` |
| A3 | Öffnen, Schließen und Zurückfedern laufen über mindestens 5 Zwischenlagen, kein Schritt über 40 % des Wegs | `E2E "Blatt gleitet"` |
| A4 | Ziehen am Blatt und Zurück-Wischen lösen unter 6 React-Commits auf 60 Schritte aus | `npm test -w web -- zug_ruhe` |
| A5 | Alle Schließwege geben Fokus und Seite frei, auch der Tipp auf den Griff | `E2E "Ebenen"` |
| A6 | Auf „Me“, „Blueprint“ und „Learn“ rollt der große Titel hinaus, der kleine erscheint, die Haarlinie steht nur bei gerolltem Inhalt | `E2E "Seitentitel"` |
| A7 | Kein `Blatt` mit `Zeile` und kein `Knopf variante="zerstoerend"` außerhalb von `ui/menue` und `ui/rueckfrage`; jede Ausnahme steht mit Grund in der Liste des Tests | `npm test -w web -- einheit` |
| A8 | Keine Karte hat dieselbe Farbe wie ihr Grund, ohne Rand oder Schatten; Menüzeilen beginnen auf der Linie der Überschrift | `E2E "Einheit"` |
| A9 | Kein Reiter und kein Knopf enthält ein getrenntes Wort, auch mit der Test-Locale `lang` | `E2E "UI-Wächter"` |
| A10 | Kein fester sichtbarer Text in `components/src/stores/progress.badges.ts` | `npm test -w web -- texte` |
| A11 | Jede neue Ursache steht mit Regel oder Wächter und Umkehrprobe in `docs/design/regeln.md`, S24 oder sein Wächter deckt Hilfsfunktionen in `ebenen/` ab | `npm run check:regeln && npm test -w web -- einheit` |
| A12 | Gesamtlauf ist grün | `npm run check`, `npm test`, `CI=true npm test -w e2e -- --project=iphone15 --retries=0 --reporter=line` |

**Sichtprüfung, ohne die nichts fertig ist:** Playwright kann in WebKit keinen rollenden Finger nachstellen. A2 und A3 prüfen deshalb nur die Mechanik. Das Gefühl wird im iOS-Simulator mit echten Wischbewegungen geprüft: Nand, langes Testskript, Menü, Bauteil-Blatt mit offener Tastatur, Hack-Tastatur, jeweils hell und dunkel, dazu AX5 und quer. Protokoll in `docs/mobil/uebergabe/u1-sicht.md`. Danach entscheidet der Nutzer auf dem iPhone.

## Nicht-Ziele

- Alte Werkzeugseiten und Pico-Stile
- Neue Farben, Schriften oder ein anderes Erscheinungsbild
- Neue Abhängigkeiten
- Schaltplan-Editor außer B18

## Vor dem Start

1. Die sechs offenen Dateien der Session „Cards- und Schematic-View-Performance“ committen. Sie enthalten `werkbank/auftrag.tsx`, das U4 ändert.
2. `mobile/l1-lektionen` zusammenführen oder bewusst zurückstellen. Der Zweig ändert `nav/kurs.tsx`, das auch U2 ändert.
3. In einem eigenen Worktree arbeiten, im Ordner `integration/` arbeiten mehrere Sessions.
4. `docs/architektur/framework.md` 5.4 und `docs/design/theme.md` im selben Zug anpassen: Beide beschreiben noch das Wischen nur am Kopf.
