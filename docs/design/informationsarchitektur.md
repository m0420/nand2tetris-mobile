# Informationsarchitektur

Wie die App gegliedert ist und welche Wege durch sie führen, konkret für Kapitel 1. Bildschirme und Zustände im Einzelnen: [kapitel-1.md](kapitel-1.md).

## Ebenen

```
Tab-Leiste:  Bauen            Lernen             Ich
             │                │                  │
Ebene 1      Bauplan          Kurs               Serie, Abzeichen,
             (12 Kapitel,     (Kapitel mit       Wochenrückblick,
             Nand unten)      Einheiten)         Einstellungen
             │                │
Ebene 2      Platine          Einheit
             Kapitel 1        (Video, Buchverweis)
             (15 Chips)
             │
Ebene 3      Werkbank Xor   ← Vollbild, keine Tab-Leiste
             ├ Text | Grafik
             └ Blatt: Auftrag · Test · Pins
                │
Ebene 4         Blätter: Bauteil +, Video, Drahtname, Abschluss-Moment
```

Regeln:
- **Drei Tabs**, alle Bereiche, keine Aktionen. „Bauen“ ist der Ort des Lernens; „Lernen“ ist das Material ohne Werkbank; „Ich“ ist alles Persönliche und die Einstellungen.
- **Navigation nach Projekten.** Kapitel n = Projekt n. Der Bauplan zeigt die Kapitel in der Reihenfolge des Kurses: Nand als Grundstein oben, darunter Kapitel 1 bis 12. Ein Kapitel ist eine Platine.
- **Die Werkbank ist ein Vollbild-Ziel.** Sie wird auf den Stapel von „Bauen“ geschoben, die Tab-Leiste blendet aus. Zurück geht über „‹ Kapitel 1“ oder Wischen vom linken Rand.
- **Werkzeuge ohne Kapitelbezug** (Hardware-Simulator frei, CPU-Emulator, Assembler, VM-Emulator, Compiler, Umrechner, Bitmap-Editor) stehen im Bauplan unter „Werkzeugkasten“, unterhalb der Kapitel. Für Kapitel 1 braucht man keins davon.
- **Zuständigkeit:** Eine Information hat genau einen Ort. Der Status eines Chips lebt auf der Platine (und gespiegelt im Bauplan als Zahl), die Spezifikation im Blatt „Auftrag“, Abzeichen unter „Ich“.

## Startverhalten

| Situation | Die App öffnet |
|---|---|
| Allererster Start | Bauen › Bauplan › Platine Kapitel 1, mit Begrüßungskarte |
| Rückkehr innerhalb von 30 Minuten | genau den letzten Ort (Werkbank, Ansicht, Cursor, Blattstufe) |
| Rückkehr später | Platine des zuletzt bearbeiteten Kapitels, oben „Weiter: <Chip>“ |
| Serie gerissen | wie „später“, dazu einmal die Karte „Willkommen zurück“ mit der besten Serie |

Begründung für die 30 Minuten: Wer kurz unterbrochen wurde, will weiterschreiben; wer am nächsten Tag kommt, will erst sehen, wo er steht.

## „Weiter“-Regel

Die Weiter-Karte auf der Platine zeigt:
1. den zuletzt geöffneten Chip des Kapitels, wenn er nicht grün ist,
2. sonst den ersten nicht grünen Chip in Kursreihenfolge (`CHIP_PROJECTS["01"]`: Not, And, Or, Xor, Mux, DMux, Not16, And16, Or16, Mux16, Or8Way, Mux4Way16, Mux8Way16, DMux4Way, DMux8Way),
3. wenn alles grün ist: „Kapitel 2 beginnen“.

Der Bauplan zeigt dieselbe Karte für das zuletzt bearbeitete Kapitel.

## Der Weg von „App öffnen“ bis „Chip grün“ (Xor)

Ausgangslage: Not, And, Or sind grün, Xor ist offen, die Serie steht bei 3 Tagen.

| # | Ort | Was man sieht | Was man tut |
|---|---|---|---|
| 1 | Platine Kapitel 1 | Fortschritt 3/15, Serie 3, Karte „Weiter: Xor“ | tippt die Karte |
| 2 | Werkbank Xor, Text | Vorlage mit Kopfkommentar, `PARTS:` leer, Blatt in Stufe „klein“ mit „Noch nicht getestet“ und ▶ | zieht das Blatt hoch |
| 3 | Blatt „Auftrag“ | Spezifikation aus der Vorlage, Schnittstelle `IN a, b` · `OUT out`, Wahrheitstabelle, die sich Zeile für Zeile schreibt, Videokarte | liest, schaut ggf. das Video, zieht das Blatt herunter |
| 4 | Werkbank, Text oder Grafik | Editor im Vollbild, Tastaturzeile über der Tastatur | schreibt bzw. verdrahtet, nutzt „Bauteil +“ für Signaturen |
| 5 | Werkbank | ▶ in der Tastaturzeile oder im Blatt | testet |
| 6a | Blatt „Test“, rot | Zeilen schreiben sich; Zeile 2 ist markiert: bei `a=0 b=1` soll `out` 1 sein, ist 0. Leichte Warnhaptik | tippt „In der Grafik ansehen“ |
| 6b | Grafik mit Testzeile 2 | Eingänge stehen auf 0/1, das Signal läuft sichtbar durch die eigenen Gatter | erkennt den falschen Draht, korrigiert |
| 7 | Blatt „Test“, grün | alle Zeilen werden gestaffelt grün, Erfolgshaptik | – |
| 8 | Abschluss-Moment | Vollbildkarte „Xor gebaut“, Chip wird gestempelt, „Erster Lauf grün nach 3 Tests“, Serie 4 | „Zur Platine“ |
| 9 | Platine | Xor leuchtet, Fortschritt 4/15, „Weiter: Mux“ | – |

Tippzahl vom Öffnen bis zum ersten Test, ohne das Schreiben: 3 (Karte, Blatt hoch und herunter optional, ▶). Vom roten Test zur Stelle des Fehlers: 1 (Zeile antippen oder „In der Grafik ansehen“).

## Neben-Wege in Kapitel 1

- **Springen:** Platine › beliebigen Chip antippen. Langer Druck auf einen Chip zeigt eine Vorschau (Status, Testläufe, erstes Grün) mit „Auftrag lesen“ und „Öffnen“.
- **Nur verstehen:** Lernen › Kapitel 1 › Einheit 1.4 › Video. Von dort führt „Zur Werkbank“ zum passenden Chip.
- **Eingebauten Chip ausprobieren:** Werkbank › ⋯ › „Eingebautes Xor ausprobieren“. Ein Blatt mit dem Chip als Kasten, Schaltern für die Eingänge und dem Ausgang. Kein HDL, kein Inneres.
- **Datei zurücksetzen:** Werkbank › ⋯ › „Auf Vorlage zurücksetzen“, mit Bestätigung; die alte Fassung wandert nach `/sicherungen/`.
- **Einstellungen:** Ich › Einstellungen (Haptik, Animationen, Standard-Editor, Tastaturzeile, Schriftgröße im Editor, Sicherung, Dateien-App).

## Bauplan (Bauen, Ebene 1)

Die Kapitel stehen in der Reihenfolge des Kurses von oben nach unten, wie ein Inhaltsverzeichnis. Nand steht als Grundstein darüber, weil alles auf ihm aufbaut:

```
00 Nand              eingebaut
01 Boolesche Logik   ← 3/15, „Weiter: Xor“
02 Arithmetik
03 Speicher
04 Maschinensprache
05 Computer
06 Assembler
07 VM I
08 VM II
09 Jack-Programm
10 Compiler I
11 Compiler II
12 Betriebssystem
```

Eine Schicht füllt sich mit Blau (Tinte), wie viele Dateien grün sind. Volle Schichten tragen das Abzeichen des Kapitels. Die Liste beginnt oben. Liegt das aktuelle Kapitel außerhalb des sichtbaren Bereichs, rollt der Bauplan es beim Öffnen in die obere Hälfte. Darunter: „Werkzeugkasten“. Dieselbe Reihenfolge gilt überall, wo Kapitel aufgezählt werden (Lernen, Abzeichen unter „Ich“).

## Lernen (Tab)

- Ebene 1: Kapitel 1 bis 12, je mit Einheiten (aus `web/src/mobil/lektionen/verzeichnis.ts`), Status „gesehen“ und Buchkapitel als Verweis.
- Ebene 2: Einheit mit Video (eigene Datei aus `Videos/`), Bild-in-Bild, „Zur Werkbank: <Chip>“.
- Ohne Videodateien: Hinweis, wie man Videos über die Dateien-App ablegt.
- Zusätzlich „HDL-Spickzettel“: Syntax (`CHIP`, `IN`, `OUT`, `PARTS:`, Busse `a[0..7]`, `true`/`false`), ohne Beispiel aus einem Kurs-Chip.

## Ich (Tab)

- Serie (aktuelle und beste), Wochenrückblick (ab Montag), Abzeichen-Regal.
- Einstellungen als gruppierte Liste: Rückmeldung (Haptik, Animationen), Editor (Standard Text oder Grafik, Schriftgröße, Zeilennummern, Tastaturzeile anpassen), Dateien (Dateien-App-Spiegel, Sicherung als ZIP teilen, Importieren, Auf Vorlagen zurücksetzen), Sprache (folgt dem Gerät; Hinweis mit Sprung in die iOS-Einstellungen), Über.
