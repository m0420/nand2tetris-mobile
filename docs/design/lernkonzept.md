# Lernkonzept: vom Werkzeugkasten zum Kurs

Vorschlag vom 2026-12-21, noch nicht entschieden. Ergänzt [informationsarchitektur.md](informationsarchitektur.md), [prinzipien.md](prinzipien.md) und [../aufgaben/t1-trainer.md](../aufgaben/t1-trainer.md).

**Fokus:** zuerst Kapitel 1 bis 3, fertig ausgeschrieben unter [lektionen/](lektionen/README.md). Die Kapitel 4 bis 12 bleiben Überblick.

## Was heute fehlt

| Baustein | Stand |
|---|---|
| Bauen (Platine, Werkbank, Test) | Kapitel 1, 2, 3, 5 gestaltet; 4 und 6–12 sind leere Gerüste (die alten Werkzeugseiten) |
| Erklären (Tab „Lernen“) | Platzhalter: „The lessons are not here yet.“ |
| Üben (Trainer T1) | beschrieben für Kapitel 1 und 2, nicht gebaut |
| Eigenes Programm schreiben (Assembler, VM-Übersetzer, Compiler) | kein Ort dafür: Die App führt nur ihre eingebauten Übersetzer aus |

## Leitidee

**Theorie kommt genau dann, wenn der nächste Bau sie braucht.** Nie ein Block Theorie vorweg.

Jede Einheit hat dieselben fünf Schritte, jeder passt in eine kurze Sitzung:

| Schritt | Was passiert | Womit |
|---|---|---|
| 1 Frage | Ein Problem aus dem Alltag, das man noch nicht lösen kann | ein Satz, ein Bild |
| 2 Verstehen | Lektion aus 3–6 Karten: kurzer Text, dann selbst schalten | Schalter, Wahrheitstabelle, Schaltbild |
| 3 Prüfen | 2–3 Fragen; falsch führt zur passenden Karte zurück | Antippen |
| 4 Üben (freiwillig) | Kurze Runde mit neuen Aufgaben | Trainer T1 |
| 5 Bauen | Die Chips oder Programme der Einheit | Werkbank |

Alles bleibt offen (Prinzip 8): Wer Boolesche Algebra kann, tippt direkt auf den Chip.

## Kapitel 1: wann lerne ich Boolean, und wie

| Einheit | Lektion | Üben | Bauen |
|---|---|---|---|
| 1.1 Nur 0 und 1 | Signale, Schalter, der gegebene Baustein Nand: ausprobieren und Tabelle selbst füllen | – | – |
| 1.2 Nicht, Und, Oder | Die drei Operatoren an Beispielen („Licht an, wenn Tür offen **und** dunkel“), Wahrheitstabellen lesen | `auswerten`, `tabelle_fuellen` | – |
| 1.3 Dein erster Chip | Was ein Chip ist: Eingänge, Ausgänge, Bauteile, Drähte; HDL an einem Beispiel, das kein Kurs-Chip ist | `tabelle_teile` | Not, And, Or |
| 1.4 Von der Tabelle zum Ausdruck | Zeilen mit 1 aufschreiben und verknüpfen; Gesetze (De Morgan) durch zwei Tabellen nebeneinander sehen | `tabelle_lesen`, `gleich`, `vereinfachen`, `umschreiben` | Xor |
| 1.5 Auswählen und verteilen | Was ein Umschalter tut, wozu ein Rechner das braucht | `tabelle_lesen` | Mux, DMux |
| 1.6 Viele Bits | Busse, `a[0..7]`, warum 16 gleiche Leitungen ein Bündel sind | `auswerten` mit Bitreihen | Not16, And16, Or16, Mux16 |
| 1.7 Viele Wege | Auswahl mit 2 und 3 Bits | – | Or8Way, Mux4Way16, Mux8Way16, DMux4Way, DMux8Way |

Der erste grüne Chip fällt in die erste oder zweite Sitzung. Die schwerere Algebra (1.4) kommt erst vor Xor, wo man sie zum ersten Mal wirklich braucht.

**Lernschutz für Lektionen:** Beispiele sind nie Kurs-Chips. Die Methode wird an einer anderen Funktion gezeigt (dem Tresor mit drei Schlüsseln), das Anwenden auf Xor oder Mux bleibt Arbeit. Kein `Not(x) = Nand(x, x)` in irgendeinem Text, das wäre die Lösung des ersten Chips.

## Der ganze Kurs

| Kap. | Leitfrage | Du lernst | Du baust | Üben |
|---|---|---|---|---|
| 0 | Was entsteht hier? | Der Weg von Nand bis zum eigenen Spiel | – | – |
| 1 | Wie entscheidet Hardware? | Boolesche Logik, Gatter, HDL, Busse | 15 Chips | Ausdrücke, Tabellen |
| 2 | Wie rechnet sie? | Binärzahlen, Zweierkomplement, Addierer, ALU | HalfAdder bis ALU | Arithmetik (T1c) |
| 3 | Wie merkt sie sich etwas? | Takt, Zeit, Flipflop, Register, Adressen | Bit bis RAM16K, PC | Zeitdiagramm: was steht nach dem nächsten Takt? |
| 4 | Wie sagt man ihr, was sie tun soll? | Maschinensprache, Register, Sprünge, Bildschirm und Tastatur im Speicher | Mult, Fill | Befehl lesen, Programm im Kopf ausführen |
| 5 | Wie wird daraus ein Computer? | Speicherplan, Befehlszyklus, Steuerung | Memory, CPU, Computer | Befehlsbits deuten |
| 6 | Wer übersetzt Text in Bits? | Parsen, Symbole, zwei Durchläufe | eigener Assembler | von Hand übersetzen |
| 7 | Wozu eine Zwischensprache? | Stapelmaschine, Speichersegmente | VM-Übersetzer 1 | Stapel Schritt für Schritt |
| 8 | Wie funktioniert ein Funktionsaufruf? | Sprünge, Aufrufrahmen, Rekursion | VM-Übersetzer 2 | Aufrufrahmen lesen |
| 9 | Wie programmiert man bequem? | Jack: Klassen, Objekte, Felder | eigenes kleines Spiel | Code lesen |
| 10 | Wie versteht ein Compiler Text? | Tokenizer, Grammatik, Syntaxbaum | Compiler 1 | Baum zu einer Zeile |
| 11 | Wie entsteht daraus Code? | Symboltabellen, Codeerzeugung | Compiler 2 | Ausdruck in VM-Befehle |
| 12 | Wer verwaltet das alles? | Mathematik, Speicherverwaltung, Grafik, Eingabe | Betriebssystem in Jack | Speicher von Hand vergeben |

**Wiederholen:** Wer nach mehreren Tagen zurückkommt, bekommt „Aufwärmen“ angeboten: eine Runde aus den am längsten nicht geübten Trainer-Arten. Wegtippbar, kein eigenes System.

## App-Flow

Die drei Tabs bleiben. Neu ist der Inhalt von „Lernen“ und was „Weiter“ meint.

```mermaid
flowchart TD
  Start([App öffnen]) --> Neu{Erster Start?}
  Neu -- ja --> K0[Kapitel 0: Wohin die Reise geht] --> L
  Neu -- nein --> W[Karte „Weiter“: nächster Schritt im Kurs]
  W --> L[Lektion]
  L --> P[2–3 Fragen]
  P --> U[Üben, freiwillig]
  P --> B[Werkbank]
  U --> B
  B -->|rot| S[Zur passenden Karte der Lektion, wenn man will]
  S --> B
  B -->|grün| A[Abschluss-Moment] --> W
```

| Tab | Rolle |
|---|---|
| **Lernen** | Der Kurspfad: Kapitel › Einheiten › Schritte, in Reihenfolge, mit Häkchen |
| **Bauen** | Die freie Karte: Platinen, Chips, Werkzeugkasten. Unverändert |
| **Ich** | Serie, Abzeichen, Wochenrückblick. Dazu „Was du jetzt kannst“ je Kapitel |

Verbindungen: Auf der Werkbank führt „Auftrag“ zur Lektion der Einheit. Die Lektion führt zu ihren Chips. „Weiter“ steht oben in „Lernen“ und auf der Platine und zeigt in beiden auf denselben Schritt.

Änderung gegenüber der Informationsarchitektur: Der erste Start öffnet Kapitel 0 statt der Platine, „Weiter“ kann auch eine Lektion sein.

## Die Lernreise

Die Risiken sind Annahmen, nicht gemessen.

| Phase | Ziel | Risiko | Antwort der App |
|---|---|---|---|
| Erste Sitzung | „Ich habe etwas gebaut“ | Theoriewand, HDL fremd | 1.1–1.3 kurz, erster Chip Not |
| Erste Woche | Gewohnheit | Faden verloren | „Weiter“, Serie mit Überbrückungstag |
| Kapitel 1 fertig | erster Meilenstein | 16-Bit-Chips sind Fleißarbeit | ehrlich ankündigen, in einer Einheit bündeln |
| Kapitel 2–3 | ALU, dann Gedächtnis | Zeit und Takt sind neu | Takt von Hand schalten, Werte davor und danach |
| Kapitel 4 | **Bruch:** vom Verdrahten zum Programmieren | wahrscheinlichste Abbruchstelle | Brücken-Einheit: ein Programm Zeile für Zeile zusehen |
| Kapitel 5 | **Höhepunkt:** der eigene Computer läuft | CPU wirkt riesig | in Teilschritte mit eigenen Zwischenfragen |
| Kapitel 6–8 | Übersetzer schreiben | Programmierkenntnisse nötig | Brückenkurs JavaScript, freiwillig |
| Kapitel 9 | Belohnung: eigenes Spiel | – | frei gestalten, auf dem Hack-Bildschirm spielen |
| Kapitel 10–12 | Durchhalten | lange Strecken ohne Grün | Zwischenziele je Testdatei |
| Nach dem Kurs | behalten, angeben | Vergessen | Aufwärmen, Rückblick „Von Nand zu deinem Spiel“ |
| Nach einer Pause (jederzeit) | wieder rein | Scham, Neuanfang | „Willkommen zurück“, Aufwärmen, dann „Weiter“ |

## Umsetzung

- **Ein Ort für den Kursaufbau:** `KapitelManifest` (`web/src/mobil/kapitel/typen.ts`) bekommt `einheiten`: je Einheit eine Liste von Schritten (`lektion`, `uebung`, `bau`). Das ersetzt das leere `web/src/learn/units.ts`; dessen Regel „keine Titel erfinden“ entfällt, weil die Lektionen eigene sind.
- **Lektionen** sind typisierte Karten (Text, Tabelle, Schalter, Frage) aus vorhandenen Bausteinen (`ui/wahrheitstabelle`, `ui/schaltbild`, `ui/eingangs_taste`), Texte wie bisher über Lingui.
- **Fortschritt:** optionales Feld `lessons` in `ProgressData`; alte `progress.json` bleibt gültig.
- **Trainer:** T1 bleibt wie beschrieben. Das Segment „Üben“ ist der freie Zugang, der Kursschritt der geführte.
- **Videos (B3-O):** Zusatz auf der Lektionskarte, keine Voraussetzung.
- **Texte:** selbst geschrieben. Keine Buch- oder Folieninhalte.

### Reihenfolge

| Stufe | Inhalt | Danach kann man |
|---|---|---|
| 1 | Lektions-Ansicht, Einheiten 1.1–1.3, „Weiter“ | am iPhone prüfen, ob das Format trägt |
| 2 | Kapitel 1 komplett, Trainer T1a und T1b | Kapitel 1 als Kurs |
| 3 | Kapitel 2, 3, 5 (Platinen stehen) | den Computer mit Erklärungen bauen |
| 4 | Kapitel 4 mit Platine und Assembler-Editor | Kapitel 1–5 lückenlos |
| 5 | Kapitel 9 und 12, dann 6–8, 10, 11 | den ganzen Kurs |

## Offen

1. **Kapitel 6–8, 10, 11:** Dafür schreibt man ein Programm in einer allgemeinen Sprache, und die App kann heute keines ausführen.
   - *Empfohlen:* JavaScript in der App schreiben, in einem Web Worker ausführen, Ausgabe mit der Vergleichsdatei prüfen. Eigene, größere Aufgabe mit Zeitlimit und Abbruch.
   - Am Mac schreiben, die App prüft nur die Ergebnisdateien.
   - Auslassen: Der Kurs endet bei 5, dazu 9.
2. **Abzeichen „Assembler“:** Es entsteht heute, wenn der *eingebaute* Assembler die vier Dateien aus Projekt 6 übersetzt (`components/src/stores/asm.store.ts`, `compare`). Mit eigenem Assembler sollte nur dessen Ausgabe zählen.
