# Hardware-Simulator: offene Punkte nach Welle C

Gesammelt aus den Abschlussberichten der Sessions H0 `79f6efb8`, H1 `4333794f`, H2 `17b14887`, H3 `a7c99b8e`, H4 `36191e7f`, K4 `71a9721e`, Safe Area `0a7d1a5d` und Werkbank `539fba5b` (Transkripte in `~/.claude/projects/-Users-m0420-gitprojects-nosync-nand2tetris-mobile/`), den Notizen `h0-hinweis.md`, `h1-fuer-k4.md`, `h3-hinweis.md`, `h4-hinweis.md` (`~/Library/Application Support/Claude/side-session-notes/local_322098a5-ded3-4234-9b9f-d358a6b753f5/`), `docs/mobil/uebergabe/h0-befunde.md` und `docs/aufgaben/h-hardware-simulator.md` (Abschnitte Aufgaben, H5, H6). Stand 2026-12-20. Nachtrag nach Welle C aus den Berichten von H5 (`1aaa644c`) und H6 (`60400e37`).

## Nicht gebaut

- **Pin-Werte beim Tippen** (K4): Tippen auf einen Baustein im Schaltplan zeigt keine Pin-Werte. Quelle: K4 (`71a9721e`).
- **Bauteil im Schaltplan hervorheben** (H4): „Show in diagram“ wechselt nur die Ansicht; das Hervorheben liegt bei K4. Der K4-Bericht nennt es nicht. Quelle: H4 (`36191e7f`), `h4-hinweis.md`.
- **Kontrast erhöhen** (H1): Für „Kontrast erhöhen“ gibt es keine eigenen Werte, nur `--farbe-wire-*`. Quelle: H1 (`4333794f`).
- **Schriftstufe `code`** (H0, Werkbank): wächst mit Dynamic Type, obwohl `theme.md` das ausschließt; betrifft `ui/code.tsx` (Testskript, Vergleichsdatei im Werkbank-Menü). Quelle: Werkbank (`539fba5b`), `docs/mobil/uebergabe/h0-befunde.md`.
- **B5 `title=` in `ui/text.tsx`** (H0): Regel S17 ist mit `biome-ignore` stillgelegt; beim Beheben den Kommentar entfernen. Quelle: `docs/mobil/uebergabe/h0-befunde.md`, `h0-hinweis.md`.
- **`.toast` ohne Safe Area** (Safe Area): `.toast` in `ebenen/ebene.module.css` hält seitlich keine Safe Area. Der Wächter meldet ihn nicht; ein langer Toast könnte quer hineinreichen, nicht geprüft. Quelle: Safe Area (`0a7d1a5d`), `h0-befunde.md`.
- **ROM aus Projektdateien** (H5): Ein ROM lässt sich nur über die Dateiauswahl laden, nicht aus den Projektdateien von Kapitel 4 oder 6. Quelle: H5 (`1aaa644c`).
- **`Screen` und `Keyboard` ohne Werkbank** (H5): Die beiden Chips aus Kapitel 5 haben keine HDL-Datei, ihre Werkbank öffnet sich nicht; die E2E-Tests laufen über `Memory`. Quelle: H5 (`1aaa644c`).
- **Modal ohne Safe Area oben** (H6): Der Modal-Kasten in `ebenen/ebene.module.css` lässt den oberen Sicherheitsbereich außer Acht; bei größter Schrift ragt das Blatt hinein. H6 hat nur die Fehlermeldung für ungültige Chip-Namen gekürzt. Quelle: H6 (`60400e37`).

## Nur im Simulator oder am Gerät prüfbar

- **Safe Area quer** (Safe Area): Blatt, Modal, Tastaturzeile und Fokus nur im iOS-Simulator (iPhone 15) angesehen, nicht auf dem Gerät; die Tastaturzeile nicht über der echten Tastatur. Quelle: Safe Area (`0a7d1a5d`), `h0-befunde.md`.
- **Werkbank B6 bis B8** (Werkbank): nur in Desktop-WebKit und an Screenshots geprüft (Standard und AX5), nicht auf Gerät oder Simulator. Quelle: Werkbank (`539fba5b`), `h0-befunde.md`.
- **Tastaturzeile Unterkante** (H0): In der App sitzt sie über der Tastatur; im Browser ist sie ausgenommen und nicht gemessen. Quelle: `docs/mobil/uebergabe/h0-befunde.md`.
- **Schilder bei Dynamic Type** (H1): Textbreiten sind geschätzt (7 pt je Zeichen + 4, Fußnote 13 pt) und skalieren nicht mit; bis 1,35x muss K4 die Schilder am Gerät prüfen. Quelle: H1 (`4333794f`), `h1-fuer-k4.md`.
- **Gesten im Schaltplan** (K4): Ziehen mit Lupe, Kanten-Wischen, Zwei-Finger-Zoom, langes Drücken, zwei Daumen auf zwei Eingängen und Haptik sind nur im iOS-Simulator prüfbar und von K4 nicht gesehen. Quelle: K4 (`71a9721e`).
- **Geräte im Simulator** (H5): Die Sichtprüfung der Geräte im iOS-Simulator war nicht Teil der Prüfung. Quelle: H5 (`1aaa644c`).

## Risiken und knappe Grenzen

- **Zeitbudget Leitungsführung** (H1): Median 31 ms, Maximum 49,4 ms über 600 Netzlisten bei 64 Teilen; die 8 ms aus Abschnitt 3 des Plans sind nicht erreicht. Unter hoher Last durch parallele Läufe kann der 50-ms-Test rot werden. Quelle: H1 (`4333794f`), `h1-fuer-k4.md`.
- **Extremfall Verschiebung** (H1): Im künstlichen Extremfall lagen 17 von 100 Läufen über 50 ms (Maximum 56 ms) mit 28 % Fahnen. Quelle: H1 (`4333794f`).
- **Fahnen bei 64 Teilen** (H1): 5,3 bis 5,7 % der Netze werden zu Fahnen; das Ziel von 2 % gilt über alle 500 Netzlisten und ist eingehalten. Quelle: H1 (`4333794f`).
- **Buspin mit zweiter Verbindung** (H1): Der Baustein wächst um eine Zeile, ein dicht darunter liegender weicht aus; K4 muss das prüfen. Quelle: `h1-fuer-k4.md`.
- **Schilder maximal 60 pt** (H1): Längere Netznamen muss K4 mit „…“ kürzen und in `schild.kasten` halten. Quelle: `h1-fuer-k4.md`.
- **Undo und Redo per Tastatur** (K4): Im Textfenster kennt Undo oder Redo keine Richtung; bei gleichem Text vor und hinter dem aktuellen Stand kann der falsche gleiche Baustein gemeint sein. Quelle: K4 (`71a9721e`).
- **Prüferlauf vor Takt-Zusatz** (K4): Der Prüfer lief vor dem Takt-Zusatz. Laut K4 ändern sich keine Kriterien, ein weiterer Lauf ist nicht nötig. Quelle: K4 (`71a9721e`).
- **Kein voller Lauf im gemeinsamen Ordner** (H3, H4): erledigt. Nach Welle B liefen `npm run check`, `npm test` (296/99/542) und alle E2E am iPhone 15 (85 bestanden) über den Gesamtstand grün, danach Commit `3a20e0b`. Unter Last bleibt die 50-ms-Messung der Leitungsführung knapp (siehe oben). Quelle: Hauptsession.
- **E2E-Port 5173** (H3): Port 5173 war von anderen Sessions belegt, ein fremder Server stirbt mitten im Lauf; Läufe in einer Kopie mit eigenem Port. Quelle: H3 (`a7c99b8e`), `h3-hinweis.md`.
- **Katalog-Test unter Last** (H2): Der Katalog-Test scheiterte einmal am 5-Sekunden-Timeout; allein besteht er 6/6. Quelle: H2 (`17b14887`).
- **Wächter-Grenzen** (H0): Die laufende Werkbank misst je Chip nur die erste Ansicht; Test-, Fehler- und Pin-Zustände deckt nur der Katalog ab. Quelle: `docs/mobil/uebergabe/h0-befunde.md`.
- **Such-Blatt** (Safe Area): Im Simulator verdeckt die Tastatur den unteren Teil samt „Replace with“; nur im Katalog gesehen, in der App nicht nachgestellt. Quelle: Safe Area (`0a7d1a5d`), `h0-befunde.md`.
- **Frischer Build der Test-App** (Safe Area): scheiterte an der Paketauflösung; `Package.resolved` im iOS-Projekt wurde auf den committeten Stand zurückgeschrieben. Quelle: Safe Area (`0a7d1a5d`).
- **Vier Warnungen in `npm run check`** (H5): unter anderem in `ui/bildschirm.tsx`; der Lauf endet trotzdem mit 0. Quelle: H5 (`1aaa644c`), Hauptsession.
- **Gesamtlauf nach Welle C** (H6): Der erste Gesamtlauf hatte 5 rote E2E-Tests, weil `writeNot` die entfernte alte Chipseite nutzte. H6 hat sie auf die Werkbank umgestellt und „Sprung zur erste Abweichung“ gelöscht, der jetzt durch „Werkbank erste Abweichung“ in `werkbank.spec.ts` abgedeckt ist. Danach waren 92 Tests grün, 76 übersprungen und 0 rot. Quelle: H6 (`60400e37`), Hauptsession.

## Abweichungen vom Plan

- **Leitungsführung** (H1): Der Suchaufwand je Bild ist fest gedeckelt und gezählt statt gestoppt; der Platz neben Bausteinen ist fest; kurze Netze werden zuerst geführt. Quelle: H1 (`4333794f`).
- **K4 ändert H1-Datei** (K4): `fuehrung.ts` von H1 wurde angepasst (`schrift`-Faktor, Kanalbreite, IO-Abstand). Quelle: K4 (`71a9721e`).
- **Kapitel 5 ohne `grundstein`** (H2): Das Feld kennt nur einen Chip; die sechs eingebauten Chips stehen als normale Chips in den Gruppen. Quelle: H2 (`17b14887`).
- **Lernschutz Kapitel 1** (H2): „Not And“ steht als Namenserklärung im Grundstein; der Lernschutz gilt nur für Kapitel 2, 3 und 5. Quelle: H2 (`17b14887`).
- **Blattbeschriftung** (H4): `ebenen/blatt.tsx` zeigt „Cancel“ statt „Done“; die Datei lag außerhalb der Dateiliste der Aufgabe. Quelle: H4 (`36191e7f`).
- **Eval-Posten** (H4): `chip-68e10f` (Eval) ist mit `[-]` markiert; das entspricht Abschnitt 5, Punkt 2 des Plans („Kein Eval-Knopf“). Quelle: H4 (`36191e7f`), `docs/aufgaben/h-hardware-simulator.md`.
- **Zeilenumbruch im Editor** (Werkbank): Lange Zeilen brechen um, auf Wunsch des Nutzers; `docs/design/kapitel-1.md` wurde von „Kein Zeilenumbruch“ angepasst. Quelle: Werkbank (`539fba5b`).
- **S6-Ausnahme** (Safe Area): In `ui/tastaturzeile.module.css` steht eine begründete `biome-ignore`-Zeile, weil S6 `env()` nur in `ui/bildschirm*` und `ebenen/` erlaubt. Quelle: Safe Area (`0a7d1a5d`), `h0-befunde.md`.
- **„Anderes Testskript“ im ⋯-Menü** (H6): liegt im Werkbank-⋯-Menü statt im Reiter Test, weil ein freier Chip ohne `.tst` keinen Reiter Test hat. Quelle: H6 (`60400e37`).
- **Kursnamen gesperrt** (H6): Namen, die Kurs oder Registry schon kennen, lassen sich nicht als „Neuer Chip“ anlegen. Quelle: H6 (`60400e37`).
- **Testdatei-Name** (H6): `alle_testen_lauf.test.ts` statt `alle_testen.test.ts`; der Prüfbefehl greift trotzdem. Quelle: H6 (`60400e37`).
- **Tastatur-Blatt verdeckt Statuszeile** (H5): Deshalb zeigen Tastatur-Karte und Blatt selbst den Hinweis des laufenden Tests. Quelle: H5 (`1aaa644c`).

## Entscheidungen offen

- **Parität-Haken im Commit** (H3, H4): `docs/parity/CHECKLISTE.md` steht in `.gitignore` (`docs/*`); die Haken gibt es nur lokal. Ob sie in den Commit sollen, heißt `git add -f`. Quelle: H3 (`a7c99b8e`), H4 (`36191e7f`), `h4-hinweis.md`.
- **Grundstein für Kapitel 5** (H2): Soll `typen.ts` eine Liste bekommen, damit die sechs eingebauten Chips eigene Grundstein-Blätter bekommen? Quelle: H2 (`17b14887`).
- **Regel S6 oder Ausnahme** (Safe Area): Die Regel `biome/regeln/s06-safe-area.grit` ändern oder die Ausnahme per `biome-ignore` behalten. Quelle: Safe Area (`0a7d1a5d`).
- **Zeitziel Leitungsführung** (H1): Ob das 8-ms-Ziel fällt oder der 50-ms-Test unter Last stabil sein muss, ist nicht entschieden. Quelle: H1 (`4333794f`).

## Mit H5/H6 erledigt oder eingeordnet

- **Vorgabeformat** (H4): entschieden. Das Format eines Chips folgt bis zur ersten eigenen Wahl der Schreibweise der Testdatei, nicht mehr fest Dez (bei Not16 bisher `-1` statt `1111111111111111`). Umgesetzt in H5; „Zahlenblock Not16“ zeigt dadurch Bin und wurde angepasst. Quelle: H4 (`36191e7f`), Hauptsession.
- **Geräte-Reiter** (H2): Der Reiter `geraete` ist bei den Geräte-Chips gesetzt, sein Inhalt ist `null` und kommt mit H5; die Beschriftung „Devices“ ist neu. Erledigt durch H5 (PASS). Quelle: H2 (`17b14887`).
- **Registerspalten Hex und Dez** (H4): `DRegister[]`, `ARegister[]`, `PC[]` und `RAM16K[n]` bleiben in der Testtabelle dezimal; zeigt der Reiter Geräte dieselben Register in Hex, passen beide nicht zusammen. Umgesetzt in H5. Quelle: H4 (`36191e7f`), `h4-hinweis.md`.
- **Test `Memory.tst`** (H3): Der Test wartet auf Tastendrücke und läuft seit H5 mit gehaltenen Tasten K und Y durch (E2E). Quelle: H3 (`a7c99b8e`).
- **Testlauf auf Kopie** (H3): Ein Testlauf rechnet auf einer Kopie des Chips; Pins und Geräte zeigen den bedienbaren Chip. Der Abgleich ist H5. Quelle: H3 (`h3-hinweis.md`).
- **Bildschirm-Lücke im Wächter** (H0): Der Wächter misst senkrecht weggeschnittene `canvas`, `img` und `svg` nicht; für den Bildschirm aus H5 braucht er eine eigene Prüfung. H5 Kriterium 3 prüft die Sichtbarkeit, die Wächter-Lücke bleibt. Quelle: `docs/mobil/uebergabe/h0-befunde.md`, `docs/aufgaben/h-hardware-simulator.md`.
