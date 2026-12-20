# Prinzipien: Hardware bauen lernen am iPhone

Stand 2026-12-20. Gilt für die neue Oberfläche der iPhone-App, zuerst für Kapitel 1. Der Kern (`simulator/`, `projects/`, die Stores in `components/src/stores`) bleibt; alles, was man sieht und anfasst, wird nach diesen Prinzipien neu gebaut.

## Für wen und wo

Eine Person lernt nand2tetris im eigenen Tempo, oft unterwegs, in kurzen Sitzungen von 5 bis 25 Minuten: in der Bahn, auf dem Sofa, abends. Das Handy liegt meist in einer Hand, die andere tippt oder hält einen Kaffee. Sie kennt iOS gut, HDL anfangs gar nicht. Sie will etwas verstehen und selbst bauen, nicht zugucken. Ihr größter Feind ist nicht die Schwierigkeit, sondern die Reibung: ein Klammerzeichen, das drei Tastaturebenen tief liegt, ein Testergebnis, das man suchen muss, ein Kontextverlust nach der Unterbrechung.

## Entscheidungen der Nutzerin bzw. des Nutzers (2026-12-20)

| Frage | Entscheidung |
|---|---|
| Theme | **Animiertes Lehrbuch**: Papier, Tinte, Schaltplan-Blau; Bewegung erklärt, statt zu schmücken |
| Navigation | **Platine als Karte**: jedes Kapitel ist eine Platine, die Chips sind Bausteine darauf |
| Grafischer Editor | **Zwei Ansichten, beide bauen**: HDL-Text ist die Wahrheit, die Grafik zeigt und bearbeitet dieselbe Datei |
| Chip-Bildschirm | **Werkbank mit Blatt**: Editor füllt den Schirm, Auftrag und Test liegen in einem Blatt darunter |

## Die zehn Prinzipien

### 1. Die App nimmt die Mechanik ab, nie das Denken

Jede Bedienhilfe muss diese Prüfung bestehen: Würde eine Lehrerin, die neben der lernenden Person sitzt, das auch tun? Klammern reichen, die Signatur eines Bauteils vorlesen, auf die Zeile mit dem Fehler zeigen: ja. Sagen, welches Bauteil fehlt oder wohin ein Draht gehört: nein.

Daraus folgt für jede Ansicht:
- Nichts wird nach `=` eingesetzt, weder im Text noch in der Grafik.
- Listen von Bauteilen und Namen stehen in fester Reihenfolge (Kursreihenfolge bzw. Reihenfolge im eigenen Text), nie nach Passung sortiert, nie gefiltert nach dem, was „sinnvoll“ wäre.
- Die Grafik verbindet nichts von selbst, schlägt keine Verbindung vor und hebt keine „passenden“ Pins hervor. Erlaubt ist nur die mechanische Breitenprüfung (ein 16-Bit-Pin passt nicht auf einen 1-Bit-Pin), und auch die zeigt sie erst, wenn man es versucht.
- Die Platine zeigt keine Bauteilbeziehungen innerhalb eines Kapitels. Eine Leiterbahn „Not → Xor“ wäre ein Lösungshinweis.

Begründung: Das Ziel des Kurses ist das Verständnis, das beim Verdrahten entsteht. Eine App, die das abnimmt, macht schneller grün und lehrt weniger.

### 2. Ein Daumen, eine Hand

Was man ständig braucht, liegt im unteren Drittel: Testen, Bauteil einfügen, Tastaturzeile, Blatt hochziehen. Oben stehen nur Titel, Zurück und selten Gebrauchtes. Jedes Ziel misst mindestens 44 × 44 pt. Eingabefelder haben mindestens 16 px Schrift, damit iOS nicht zoomt.

Begründung: Auf einem 6,1-Zoll-Gerät erreicht der Daumen das obere Drittel nur mit Umgreifen. Wer beim Lernen umgreifen muss, verliert den Faden.

### 3. Eine Sache pro Bildschirm, alles andere eine Geste entfernt

Die Werkbank zeigt den Chip, an dem man baut. Auftrag, Wahrheitstabelle, Test und Video liegen im Blatt darunter, eine Wischbewegung entfernt. Es gibt keine drei Panels nebeneinander und keine Panels untereinander, durch die man scrollt.

Begründung: 393 pt Breite tragen eine Spalte. Was gleichzeitig sichtbar sein muss (der eigene Code und die abweichende Testzeile), zeigt das Blatt in seiner mittleren Stufe übereinander.

### 4. Vollbild, wo Konzentration lernt

Beim Schreiben und beim Verdrahten verschwinden Tab-Leiste und Navigation. Die Werkbank ist ein Vollbild-Ort mit einem Ausgang (Zurück zur Platine). Ein zusätzlicher Fokus-Modus blendet auch das Blatt aus. Navigation und Fortschritt gehören auf die Platine, nicht in die Werkbank.

Begründung: Die Tab-Leiste beantwortet „wohin als Nächstes?“. Diese Frage stellt man nicht mitten im Verdrahten.

### 5. Bewegung erklärt

Im animierten Lehrbuch bewegt sich etwas nur, wenn es etwas zeigt: ein Signal läuft durch die Drähte, eine Testzeile wird geschrieben, ein fertiger Chip wird auf die Platine gestempelt. Keine Bewegung als Schmuck, keine Einblendung, die man abwarten muss. Jede Animation ist unterbrechbar und bei „Bewegung reduzieren“ eine Überblendung.

Begründung: Logik ist unsichtbar. Eine 1, die sichtbar von `a` über ein Gatter nach `out` läuft, macht Signalfluss begreifbar, wie es ein gedrucktes Lehrbuch nicht kann.

### 6. Fehler sind Randnotizen, keine Strafen

Ein Fehler erscheint wie eine Anmerkung am Rand des eigenen Textes, mit Zeile, in klarer Sprache und mit genau einem Weg zur Stelle. Eine rote Testzeile sagt, was erwartet war und was herauskam. Keine Fehlerzähler, kein „falsch“, kein Wackeln des ganzen Bildschirms. Die Serie zählt Testläufe, nicht grüne Testläufe: Ausprobieren ist Lernen.

Begründung: Wer Angst vor Rot hat, testet seltener. Häufiges Testen ist die wichtigste Lerngewohnheit in diesem Kurs.

### 7. Belohnt wird echte Arbeit

Grün, Abzeichen und Serien hängen an bestandenen oder durchgeführten Tests, nie an App-Öffnungen. Der erste grüne Lauf eines Chips ist ein Ereignis mit eigenem Moment; jeder weitere grüne Lauf ist nur grün. Pausen kosten nichts: Ein Tag pro Woche wird überbrückt, eine gerissene Serie heißt „Willkommen zurück“.

Begründung: Die Belohnung soll auf das Verständnis zeigen, nicht auf das Gerät. Strafen für Pausen treiben Lernende aus dem Kurs.

### 8. Alles offen, die Reihenfolge ist ein Angebot

Jeder Chip ist antippbar, auch DMux8Way am ersten Tag. Die Platine zeigt mit „Weiter“ einen Vorschlag, keinen Zwang. Fehlen eigene Chips, die ein späterer Chip nutzen könnte, gibt es einen neutralen Hinweis, dass dann eingebaute Versionen laufen.

Begründung: Lernende springen, wiederholen und vergleichen. Sperren erzeugen nur Umwege.

### 9. Unterbrechung ist der Normalfall

Die App merkt sich Chip, Ansicht (Text oder Grafik), Cursor, Blattstufe und Testzeile und kehrt genau dorthin zurück. Gespeichert wird bei jeder Änderung, ohne Speichern-Knopf. „Weiter: Xor“ steht beim Öffnen oben auf der Platine.

Begründung: Sitzungen am Handy sind kurz. Der teuerste Moment ist der Wiedereinstieg.

### 10. iOS, wie man es kennt

Tab-Leiste für die drei Bereiche, Navigationsstapel mit Wischen vom linken Rand zurück, Blätter mit Ziehgriff, Kontextmenüs auf langem Druck, Schalter, Segmente, SF Symbols. Die Marke lebt in Papier, Tinte, Blau, Schrift und Bewegung, nicht in eigenen Steuerelementen. Keine Tastenkürzel: Jede Funktion hat einen Knopf, eine Geste oder eine Einstellung (siehe [tastenkuerzel.md](tastenkuerzel.md)).

Begründung: Vertraute Steuerelemente kosten keine Aufmerksamkeit. Die gehört dem Chip.

## Was die App ausdrücklich nicht tut

- Keine Lösungen, Teillösungen oder Beispielverdrahtungen, auch nicht in Video-Vorschauen, Abzeichen oder Abschlusskarten.
- Keine Autovervollständigung außer Chip-Namen in der Bauteil-Liste.
- Keine KI-Erklärungen zum eigenen Chip.
- Kein Freischalten des eingebauten Chips als Ersatz. Den eingebauten Chip darf man ausprobieren (Eingänge setzen, Ausgang sehen), sein Inneres bleibt verborgen.
- Keine Ranglisten, Benachrichtigungen oder Töne.

## Abweichungen vom bisherigen Plan

- **Abschluss-Karte (B2):** Sie nennt heute, in welchen späteren Chips der fertige Chip steckt (z. B. „steckt in Or, Mux …“). Innerhalb von Kapitel 1 verrät das, welche Bauteile ein späterer Chip braucht. Neue Regel: Die Karte nennt nur das Kapitel, in dem der Chip wieder vorkommt („kommt in Kapitel 2 wieder vor“), nie konkrete Chips. Siehe [umsetzung.md](umsetzung.md).
- **Drahtnamen in der Grafik:** Wer in der Grafik zwei Bauteile verbindet, erzeugt einen inneren Draht. Die App fragt nach einem Namen; lässt man das Feld leer, heißt er neutral `w1`, `w2` … Das ist das einzige, was die App selbst nach `=` schreibt, und es folgt einer Verbindung, die die Person selbst gezogen hat. Es verrät nichts über die Lösung.
