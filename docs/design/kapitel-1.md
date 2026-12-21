# Kapitel 1: Bildschirme und Zustände

Alle Bildschirme für Projekt 01 (Boolesche Logik) auf dem iPhone 15 (393 × 852 pt, Hochformat). Farben, Schrift und Bewegung: [theme.md](theme.md). Wege: [informationsarchitektur.md](informationsarchitektur.md). Klickbar: [prototyp/index.html](prototyp/index.html).

Maße in pt. Oben 59 pt Safe Area (Dynamic Island), unten 34 pt (Home-Balken). Nutzbare Höhe ohne Tab-Leiste: 759 pt.

---

## 1. Platine Kapitel 1

```
┌─────────────────────────────────┐
│ ‹ Bauplan                    ⋯  │  44  Navigationsleiste (inline)
│ Kapitel 1                       │
│ Boolesche Logik                 │  New York 34, fett
│ 3 von 15 gebaut · 3 Tage Serie  │  Fußnote, ink-2
│ ┌─────────────────────────────┐ │
│ │ Weiter            Xor     ▶ │ │  Karte 64, blau umrandet
│ └─────────────────────────────┘ │
│ [Nand] Grundstein, eingebaut.   │  Zeile 56, antippbar
│        Antippen zum Ausprobieren│
│ GRUNDGATTER ─────────────────── │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐     │
│ │Not │ │And │ │Or  │ │Xor │     │  Bausteine 76 × 76
│ │ ✓  │ │ ✓  │ │ ✓  │ │ ●  │     │
│ └────┘ └────┘ └────┘ └────┘     │
│ WEICHEN ───────────────────────  │
│ ┌────┐ ┌────┐                   │
│ │Mux │ │DMux│                   │
│ └────┘ └────┘                   │
│ 16 BIT ───────────────────────── │
│ [Not16] [And16] [Or16] [Mux16]  │
│ MEHRWEG ──────────────────────── │
│ [Or8Way] [Mux4Way16] [Mux8Way16]│
│ [DMux4Way] [DMux8Way]           │
├─────────────────────────────────┤
│   Bauen      Lernen      Ich    │  Tab-Leiste 49 + 34
└─────────────────────────────────┘
```

Alles steht in der Reihenfolge des Kurses: zuerst der Grundstein Nand, dann die Gruppen in der Reihenfolge von `CHIP_PROJECTS["01"]`.

Gruppenüberschriften sind Text in Kapitälchen-Anmutung (SF Pro 13, halbfett, Laufweite +0,06 em), kein farbiges Etikett.

### Bausteine

Ein Baustein ist ein Chip-Gehäuse im Schaltplanstil: Rechteck mit Radius 10, links kleine Pin-Striche für die Eingänge, rechts für die Ausgänge (Anzahl aus der Schnittstelle, z. B. Xor 2 links, 1 rechts; Busse als ein dicker Strich mit „16“). Darunter der Name.

| Status | Darstellung |
|---|---|
| offen | Papier, Tintenrand 1,5 pt, Pins grau |
| rot (letzter Lauf mit Abweichung) | wie offen, dazu kleiner Korrekturstift-Punkt oben rechts. Kein rotes Gehäuse |
| grün | mit Tinte gefüllt (blau), Name in Papierfarbe, Haken; Pins blau |
| zuletzt geöffnet | Tintenrand 2,5 pt und sanft pulsierender Punkt (bei „Bewegung reduzieren“ statisch) |
| Nand | eingebaut: schraffiert, Unterschrift „eingebaut“, antippbar zum Ausprobieren |

Die Linien zwischen den Gruppen sind die einzigen Leiterbahnen: eine Busleitung, die am Ende nach rechts „zu Kapitel 2“ führt. Sie verbinden keine Chips miteinander (Lernschutz, siehe [prinzipien.md](prinzipien.md)).

### Zustände

- **Erster Start:** Über der Weiter-Karte eine Begrüßung, einmalig, wegtippbar: „Alles in diesem Kurs entsteht aus einem einzigen Baustein: Nand. Dein erster eigener Chip ist Not.“ Weiter-Karte zeigt „Not“. Nand stempelt sich beim ersten Anzeigen einmal ein (600 ms).
- **Mittendrin:** wie oben.
- **Willkommen zurück** (Serie gerissen): Karte über „Weiter“: „Willkommen zurück. Deine beste Serie: 12 Tage.“ Keine Zahl 0, kein Verlust.
- **Kapitel komplett:** Die Busleitung füllt sich einmal von links nach rechts mit Blau (900 ms), Abzeichen „Boolesche Logik“ erscheint unter der Überschrift, Weiter-Karte: „Kapitel 2 beginnen“.
- **Langer Druck auf einen Baustein:** iOS-Kontextmenü mit Vorschau: Status, Testläufe, Datum des ersten Grüns; Aktionen „Öffnen“, „Auftrag lesen“, „Eingebauten Chip ausprobieren“.

---

## 2. Werkbank

Vollbild, keine Tab-Leiste.

```
┌─────────────────────────────────┐
│ ‹ Kapitel 1      Xor      ⤢  ⋯  │  44  Titel New York 17 fett
│     ┌──────────┬──────────┐     │
│     │   Text   │  Grafik  │     │  32  Segment
│     └──────────┴──────────┘     │
│ 1–8 ▸ Kopfkommentar: Exclusive… │  eingeklappt
│  9  CHIP Xor {                  │
│ 10      IN a, b;                │
│ 11      OUT out;                │
│ 12                              │
│ 13      PARTS:                  │
│ 14      ░Tippe „Bauteil +“ …░   │  Platzhalter, nicht eingefügt
│ 15  }                           │
│                                 │
│ ╭────────── ═══ ──────────────╮ │  Blatt, Stufe „klein“ (96)
│ │ Noch nicht getestet  (▶ Testen)│
│ ╰─────────────────────────────╯ │
└─────────────────────────────────┘
```

### Navigationsleiste

- **‹ Kapitel 1**: zurück zur Platine (auch Wischen vom linken Rand).
- **Titel**: Chip-Name. Antippen öffnet das Blatt in Stufe „mittel“ auf „Auftrag“.
- **⤢ Fokus**: blendet Navigationsleiste, Segment und Blatt aus (siehe 2.6).
- **⋯ Menü** (iOS-Menü): Bauteil-Liste anzeigen · Testskript ansehen (`Xor.tst`, nur lesen) · Vergleichsdatei ansehen (`Xor.cmp`) · Eingebautes Xor ausprobieren · Suchen und Ersetzen · Auf Vorlage zurücksetzen … · Datei teilen.

### Blatt mit drei Stufen

| Stufe | Höhe | Inhalt |
|---|---|---|
| klein | 96 | Statuszeile und ▶ Testen |
| mittel | 46 % (≈ 390) | Reiter Auftrag · Test · Pins, Inhalt scrollt |
| groß | bis 59 pt unter die Oberkante | wie mittel, mehr Platz |

Ziehen am Griff oder Wischen auf der Statuszeile wechselt die Stufe. Bei offener Tastatur ist das Blatt ausgeblendet; seine Aufgaben übernimmt die Tastaturzeile (▶ am rechten Ende). Nach einem Testlauf steigt das Blatt automatisch auf „mittel“ und zeigt „Test“; der Editor rollt so, dass die Cursorzeile über dem Blatt sichtbar bleibt.

Statuszeile in Stufe „klein“:

| Zustand | Text links | Knopf rechts |
|---|---|---|
| noch nie getestet | Noch nicht getestet | ▶ Testen |
| Text hat Fehler | Zeile 14: Hier fehlt ein `;` | Hinspringen |
| läuft | Teste … 2 von 4 | ■ (abbrechen) |
| rot | 1 von 4 Zeilen weicht ab | ▶ Testen |
| grün | Alle 4 Zeilen stimmen ✓ | ▶ Testen |

### 2.1 Text-Editor

- CodeMirror 6, SF Mono 16 pt, Zeilenhöhe 24 pt, Zeilennummern in ink-3 (13 pt). Lange Zeilen brechen am Bildschirmrand um und behalten ihre eine Zeilennummer; der Editor rollt nicht waagrecht.
- **Kopfkommentar der Vorlage** (Zeilen 1–8) wird beim ersten Öffnen eingeklappt zu einer Zeile „1–8 ▸ Kopfkommentar: Exclusive-or gate“ (Text aus der ersten Beschreibungszeile). Antippen klappt auf. Der Inhalt steht ohnehin im Auftrag. Die Zeilennummern zählen weiter ab 9, damit sie mit Fehlermeldungen und der Datei übereinstimmen.
- **Syntaxfarben** (Lehrbuch-Satz): Schlüsselwörter `CHIP IN OUT PARTS` in Tinte halbfett; Bauteilnamen in Blau; Pins und Drähte in Tinte; Zahlen und Bereiche `[0..7]` in Gold; Kommentare in New York kursiv, ink-3; `true`/`false` in Gold.
- **Platzhalterzeile der Vorlage:** `//// Replace this comment with your code.` steht wirklich in der Datei und bleibt unverändert sichtbar (als Kommentar gesetzt). Das erste Bauteil aus „Bauteil +“ ersetzt genau diese Zeile; danach fügt „Bauteil +“ unter der Cursorzeile ein. Die App schreibt sonst nie in die Vorlage.
- **Klammerpaare** werden beim Tippen geschlossen (`(` → `()`), das passende Gegenstück ist unterlegt.
- **Einrückung** folgt automatisch nach Zeilenumbruch.
- **Zeilennummer antippen** wählt die Zeile; **langer Druck auf die Zeilennummer** öffnet das Zeilenmenü: Auskommentieren · Duplizieren · Nach oben · Nach unten · Einrücken · Ausrücken · Zeile löschen. Die Zeile lässt sich nach dem langen Druck auch ziehen.
- **Auswahl, Kopieren, Einsetzen, Alle auswählen**: iOS-eigen (Lupe, Kontextmenü, Leertaste lange drücken als Trackpad).
- **Fehler** erscheinen als Randnotiz (siehe 4).

### 2.2 Tastaturzeile

Sitzt direkt über der iOS-Tastatur, 48 pt hoch, Papier mit Haarlinie oben. Die iOS-Formularleiste ist ausgeblendet (`setKeyboardAccessoryBarVisible(false)`).

```
┌───────┬────────────────────────────────────────┬────┐
│Bauteil│ ( )  =  ,  ;  [ ]  ..  │ a  b  out  w1 │ ↶ ↷ │ ⌄  │
│  ＋   │ ◀───────── waagrecht wischbar ────────▶ │    │
└───────┴────────────────────────────────────────┴────┘
```

- **Links fest: „Bauteil +“** (Breite 76) öffnet das Bauteil-Blatt (2.3).
- **Mitte, wischbar**, Tasten 40 × 44:
  1. Zeichen: `( )` (fügt das Paar ein, Cursor dazwischen), `=`, `,`, `;`, `[ ]` (Paar), `..`, `{ }`.
  2. Trennstrich, dann **Namen**: die Pins der eigenen Schnittstelle (`a`, `b`, `out` aus `IN`/`OUT` der eigenen Datei), danach die eigenen inneren Drahtnamen in der Reihenfolge ihres ersten Auftretens im Text. Dazu `true`, `false`.
  3. Trennstrich, dann **↶ Rückgängig**, **↷ Wiederholen**, **⇥ Einrücken** (langer Druck: Ausrücken).
- **Rechts fest: „⌄“** schließt die Tastatur. Langer Druck auf „⌄“ testet sofort (▶) und schließt dabei die Tastatur; das zeigt ein kleiner ▶-Punkt auf der Taste. Zusätzlich steht ▶ als eigene Taste am Ende der Mitte.
- **Lernschutz:** Die Namensliste ist eine Schreibhilfe. Sie hängt nicht davon ab, wo der Cursor steht, ist nie nach Passung sortiert und fügt nur ein, was man antippt. Pins von Bauteilen (linke Seite von `=`) kommen nur über „Bauteil +“.
- **Anpassen:** Ich › Einstellungen › Editor › Tastaturzeile: Reihenfolge der Zeichen ändern, Namen ein- oder ausblenden.
- Haptik: `selection` bei jedem Tastendruck, nur wenn Haptik an ist.

### 2.3 Bauteil-Blatt („Bauteil +“)

Blatt in Stufe „mittel“, Suchfeld oben (Tastatur bleibt offen, wenn sie offen war).

```
 Bauteil einsetzen               Fertig
 ┌ Suchen ──────────────────────────┐
 EINGEBAUT
  Nand      Nand(a= , b= , out= );
 KAPITEL 1
  Not   ✓   Not(in= , out= );
  And   ✓   And(a= , b= , out= );
  Or    ✓   Or(a= , b= , out= );
  Mux       Mux(a= , b= , sel= , out= );
  …   (alle 15 außer Xor, in Kursreihenfolge)
 EIGENE
  …   (eigene Chips aus dem Projektordner)
```

- Liste aus `allowedParts("01", "Xor")` (heute `web/src/shell/part_picker.tsx`): Kursreihenfolge, nie nach Passung.
- Haken = eigener Chip ist grün. Kein Haken = es läuft die eingebaute Version, sobald man ihn benutzt; ein neutraler Hinweis darunter erklärt das einmal.
- Antippen fügt die Signatur mit **leeren** Anschlüssen an der Cursorposition ein, setzt den Cursor hinter das erste `=` und schließt das Blatt. Haptik `light`.
- In der Grafik setzt Antippen den Baustein in die Mitte des sichtbaren Ausschnitts, unverbunden.

### 2.4 Grafik-Editor

Dieselbe Datei als Schaltplan. Der HDL-Text bleibt die Wahrheit: Die Grafik liest ihn über den HDL-Parser (`simulator/src/languages/hdl.ts`, Teile mit `span`), und jede Änderung in der Grafik schreibt eine kleine, gezielte Änderung in den Text.

```
┌─────────────────────────────────┐
│ ‹ Kapitel 1      Xor      ⤢  ⋯  │
│     │   Text   │▓▓Grafik▓▓│     │
│┌───────────────────────────────┐│
││ a ●─┐                         ││  Chip-Rahmen, Eingänge links
││     │   ┌─────┐               ││
││     └──○┤ Not ├○──┐   ┌────┐  ││
││         └─────┘   └──○│ And│○─ ││
││ b ●───────────────────○│    │  ││
││                        └────┘ ●││ out
││                                ││
││  Nichts verbindet sich selbst. ││  Hinweis nur im Leerzustand
│└───────────────────────────────┘│
│ [Bauteil +]  [↶] [↷]  [⊡]  [↺ 2]│  Werkzeugleiste 52
│ ╭─────────── ═══ ─────────────╮ │
│ │ Noch nicht getestet (▶ Testen)│ │
└─────────────────────────────────┘
```

**Aufbau** (neu gedacht am 21.12.2026, [Aufgabe s1](../aufgaben/s1-schaltplan-neu.md))
- **Kacheln am Rand**: links die Eingänge, rechts die Ausgänge des Chips. Sie stehen fest, wohin man die Zeichnung auch schiebt oder zoomt; Schalten und Ablesen geht immer. Eine Eingangskachel zeigt beide Stellungen `0` und `1`, hinterlegt ist die geltende. Passen nicht alle übereinander, rollt die Spalte.
- **Fläche dazwischen**: Bausteine auf einem Punktraster, das nur der Orientierung dient. Nichts rastet unter dem Finger.
- **Bausteine** erkennt man an ihrem Umriss (`ui/bausteinform.ts`): die Gatter an den Formen aus dem Kursbuch, Mux und DMux am Trapez, Getaktetes an der Kerbe für den Takt, Addierer am `+`, 16-Bit-Fassungen am doppelten Umriss, eigene Chips am Kasten. Der Name steht darüber, jeder Pin trägt seinen Namen; die Form ersetzt nichts davon. (Vorher: lauter gleiche Kästen, von Nutzenden als ununterscheidbar gemeldet.) Feste Werte stehen als Schild `0` oder `1` am Pin, ein Signal ohne Quelle als gestricheltes Schild mit seinem Namen.
- **Leitungen** laufen nur waagerecht und senkrecht, mit runden Ecken, um Bausteine herum (`ui/wege.ts`). Verschiedene Signale halten Spuren Abstand, dasselbe Signal teilt sich einen Stamm, ein Punkt zeigt, wo er sich teilt. Beim Ziehen bewegen sich nur die Leitungen des gezogenen Bausteins. Kreuzungen trennt ein Hof in Papierfarbe. 0 ist grau und dünn, 1 blau und dick, ein Bus am dicksten (`stroke.wire-*`).
- **Leiste unten**, immer eine Zeile hoch, damit die Zeichnung nie springt. In Ruhe: + Part · Undo · Redo · Fit · Tidy up · All 0 (bei getakteten Chips stattdessen der Takt). Ist etwas gewählt, zeigt sie, was damit geht. Testen bleibt im Blatt.
- **Hinweise** schweben über der Zeichnung und gehen mit der nächsten Berührung.

**Griffigkeit (Maße als Tokens `touch.*` in [theme.md](theme.md#griffigkeit))**
- Jede Trefferfläche misst am Bildschirm mindestens 44 pt, bei jedem Zoom. Nach außen reicht ein Pin weiter als nach innen: Die Mitte des Bausteins bleibt frei zum Ziehen. Überlappen sich zwei, gewinnt der nähere.
- Pins nehmen bei jedem Zoom Tipps an. Wartet ein Draht auf sein Ziel, ist jeder Pin im Umkreis von `touch.snap-radius` gemeint und eine Kachel als Ganzes.
- Trifft ein Tipp zwischen zwei Nachbarn die Leitung und nicht den Punkt, ist die Leitung gemeint.
- **Die Kamera gehört der Person.** Sie bewegt sich nur beim Schieben, beim Zoomen und auf Fit oder Tidy up; kein Mitrollen am Rand, kein Nachschwung, kein Doppeltipp. Ein gezogener Baustein bleibt am Rand liegen. Ausnahmen: das allererste Bild, das Drehen des Telefons und ein neuer Baustein, der sonst nicht zu sehen wäre.
- Passt die Zeichnung ins Bild, bleibt sie ganz darin; ist sie größer, füllt sie immer mehr als die Hälfte.
- Pins, Leitungen und Bit-Angaben schrumpfen beim Herauszoomen mit, damit sie keine Namen verdecken. Ihre Trefferflächen bleiben gleich groß.

**Bedienung**

| Handlung | Wirkung im Bild | Wirkung im Text |
|---|---|---|
| Kachel links antippen | schaltet zwischen 0 und 1; ein Bus öffnet ein Blatt mit Bits und Zahl | – |
| + Part › Mux | Baustein erscheint neben dem letzten, bei voller Zeile darunter; nichts anderes rückt | `Mux(a= , b= , sel= , out= );` am Ende von `PARTS:` |
| vom Pin oder der Kachel ziehen | Draht folgt dem Finger, über ihm steht, von wo nach wo | – |
| über einem Pin oder einer Kachel loslassen | Draht entsteht, zwischen zwei Bausteinen heißt er `w1`, `w2` … | `in=w1` bzw. `out=w1` |
| im Leeren loslassen | der Anfang bleibt gewählt, das Ziel darf getippt werden | – |
| Pin antippen, zweiten antippen | wie ziehen | wie ziehen |
| Pin eines Bausteins antippen | Leiste: 0 · 1 (fester Wert) · Disconnect | `in=false`, `in=true`, `in= ` |
| Leitung antippen | Leiste: Name und Wert · Bits (Busse) · Rename · Remove | Name bzw. Anschluss ändert sich |
| Baustein ziehen | folgt dem Finger genau; losgelassen gleitet er auf den nächsten freien Platz und rückt um höchstens 8 pt, wenn eine Leitung dadurch gerade wird | keine (Lage steht in der Layout-Datei) |
| Baustein antippen | Ring: Delete · Duplicate · Show in text · Details | Duplizieren fügt die Signatur mit leeren Pins ein |
| Baustein halten | Details: jeder Pin mit seinem Draht | – |
| Kachel halten, dann ziehen | ordnet die Kacheln um | – |
| ein Finger auf leerer Fläche | verschieben | – |
| zwei Finger | zoomen (40 bis 200 %) | – |
| Undo / Redo | auch für Verschieben, Umordnen und Tidy up | gemeinsam mit dem Text |

**Halbfertig rechnet.** Ein offener Pin ist im Bauen der Normalfall. Solange der Schaltplan offen ist, übersetzt die Werkbank den Text ohne offene Pins; die Signale laufen vom ersten Draht an. In der Datei bleibt `in= ` stehen. Erst beim Testen fallen offene Pins weg (rücknehmbar); ein Baustein ganz ohne Draht hält den Test mit einem Hinweis an, statt still zu verschwinden.

**Was die Grafik nie tut:** einen Draht ziehen, den man nicht gezogen hat; einen Pin als „passend“ hervorheben; Bausteine vorschlagen; Bausteine automatisch vervielfachen und mit Indizes verdrahten (bei Not16 setzt man 16 Not-Bausteine selbst oder schreibt sie im Text). Geprüft wird nur mechanisch: Quelle und Ziel, gleiche Breite, keine Schleife ohne `DFF`. Jeder Pin fängt den Draht gleich, auch ein belegter; der alte Draht weicht.

**Busse**
- Haben zwei Anschlüsse verschiedene Breiten, fragt ein Blatt „Which bits?“ nach dem ersten und letzten Bit an beiden Enden. Verbinden geht erst, wenn die Zahl der Bits stimmt; empfohlen wird nichts.
- Verbundene Teilbereiche stehen am Pin (`in[0..7]`) und an der Leitung (`[8..15]`). Freie Bits eines Eingangs bekommen einen eigenen Pin.

**Text und Grafik zusammen**
- Umschalten über das Segment behält Auswahl und Lage: Ein im Text markiertes Bauteil ist in der Grafik markiert und umgekehrt („Im Text zeigen“).
- **Text hat einen Syntaxfehler:** Die Grafik zeigt den letzten gültigen Stand, entsättigt, mit Banner „Der Text hat in Zeile 14 einen Fehler. Die Grafik zeigt den letzten gültigen Stand.“ und Knopf „Zum Fehler“. Bearbeiten ist gesperrt, bis der Text wieder gültig ist.
- **Lage der Bausteine** wird je Chip in einer Layout-Datei gespeichert (Vorschlag: `/layouts/01/Xor.json` im IDE-Dateisystem, nicht unter `/projects`, damit die HDL-Datei sauber bleibt). Bausteine ohne gespeicherte Lage stellt eine Schichtung von links (Eingänge) nach rechts (Ausgänge) auf: wenige Kreuzungen, möglichst viele gerade Leitungen, ein eigener Durchlass für lange, Rückkopplungen hinter dem getakteten Baustein. Wer nur im Text arbeitet, bekommt so trotzdem ein lesbares Bild.
- Kommentare und Leerzeilen im Text bleiben bei Änderungen aus der Grafik unberührt.

**Standard-Ansicht:** Text. Wer in Einstellungen › Editor „Grafik“ wählt, startet jeden Chip in der Grafik. Die zuletzt benutzte Ansicht pro Chip gewinnt.

**Wann welche Ansicht** (steht so auch im Spickzettel):
- Grafik: zum Verstehen, beim ersten Verdrahten kleiner Gatter (Not bis DMux), zum Fehlersuchen mit einer Testzeile.
- Text: bei vielen gleichartigen Bauteilen (16-Bit, Mehrweg), bei Bussen, zum schnellen Ändern.

### 2.5 Ausprobieren: Signale in der Grafik

**Eingänge sind Schalter.** Ein Tipp stellt auf 1, der nächste auf 0. Beide Stellungen stehen immer da. Schaltplan und Reiter „Pins“ zeigen denselben Zustand.

- Eingänge bleiben über Ansichtswechsel, Testlauf und Neustart. Sie stehen je Chip in der Layout-Datei (`/layouts/01/Xor.json`, Feld `fest`). „Auf Vorlage zurücksetzen“ stellt sie auf 0.
- „All 0“ (Leiste) und „All to 0“ (Reiter „Pins“) stellen alle auf 0, auch Busse.
- Ein Testlauf ändert die Eingänge nicht. Er rechnet mit eigenen Werten; danach zeigt der Schaltplan wieder den eingestellten Stand.
- Antippen einer Testzeile („In der Grafik ansehen“) stellt genau die Werte dieser Zeile ein, auch ihre Nullen.
- Beim ersten Mal erklärt ein schwebender Hinweis Schalten und Verbinden. Er geht mit „Got it“, dem ersten Schalten oder dem ersten Draht und kommt nicht wieder.
- **Busse** (`a[16]`, `sel[2]`): Antippen öffnet die Bits und die Zahl. Die Kachel zeigt den Wert im gewählten Format, statt binär hexadezimal.
- **Lernschutz:** Ausgänge, innere Drähte und Lampen zeigen nur, was die eigene Schaltung aus den Eingängen berechnet. Sollwerte stehen nur im Reiter „Test“ nach einem Lauf, nie im Schaltplan und nie im Reiter „Pins“.
- Der Chip wird nach jeder Änderung sofort ausgewertet (kein „Eval“-Knopf in Kapitel 1).
- Die neuen Werte laufen sichtbar durch die Drähte: Jeder Draht wechselt in Ausbreitungsreihenfolge (Tiefe im Schaltplan) seine Farbe, 70 ms pro Stufe, höchstens 600 ms gesamt. Bei „Bewegung reduzieren“ springen alle Farben gleichzeitig.
- Innere Drähte zeigen ihren Wert als kleine Ziffer am Draht, wenn man ihn antippt.
- Im Text-Modus übernimmt das der Reiter „Pins“ im Blatt (2.7).

### 2.6 Fokus (Vollbild)

- ⤢ blendet Navigationsleiste, Segment, Werkzeugleiste und Blatt aus. Es bleiben der Editor bzw. die Grafik randlos und eine schwebende Kapsel unten rechts (Höhe 44): **▶** und **⤡** (Fokus verlassen).
- Wischen vom unteren Rand nach oben (oberhalb des Home-Balkens) zeigt das Blatt in Stufe „klein“, ohne den Fokus zu verlassen.
- Die Statusleiste von iOS bleibt sichtbar (Uhrzeit beruhigt).
- Ein Testlauf im Fokus zeigt das Ergebnis als kurze Kapsel oben („4 von 4 ✓“ bzw. „Zeile 2 weicht ab“, antippbar öffnet das Blatt).

### 2.7 Blatt: Reiter

**Auftrag**
1. Spezifikation aus dem Kopfkommentar der Vorlage (`projects/src/project_01/04_xor.ts`, nicht aus der Datei der Nutzerin bzw. des Nutzers), in New York 17, ohne die Copyright-Zeilen.
2. Schnittstelle als zwei Zeilen Bausteinpins: `IN a, b` · `OUT out`.
3. **Wahrheitstabelle** aus `Xor.cmp`. Beim ersten Öffnen schreibt sie sich Zeile für Zeile (Tinte läuft von links nach rechts, 60 ms je Zeile). Antippen einer Zeile im Grafik-Modus stellt die Eingänge dieser Zeile fest (2.5).
4. Videokarte(n) der Einheit (siehe 5).
5. Buchverweis: „Buch, Kapitel 1“ als Text.

**Test**
- Tabelle: Eingänge | soll | ist. Ziffern in SF Mono mit Tabellenziffern.
- Laufende Zeile: Textmarker-Hintergrund (`--marker`).
- Abweichende Zeile: Korrekturstift-Rahmen, Wert „ist“ in `--coral`, daneben „soll 1“.
- Steuerung unter der Tabelle: **▶ Alles testen** · **Schritt** (eine Testzeile weiter) · **↺ Von vorn**. Tempo-Regler gibt es in Kapitel 1 nicht (vier bis 512 Zeilen laufen ohnehin in unter einer Sekunde); er kommt mit den Kapiteln, in denen Programme laufen.
- Antippen einer Zeile: „In der Grafik ansehen“ (wechselt in die Grafik und stellt die Eingänge dieser Zeile fest, 2.5).

**Pins**
- Eingänge als **Schalter** wie im Schaltplan (2.5): Name und beide Stellungen `0` und `1`, ein Tipp wechselt. 16-Bit-Eingänge als Bitreihe mit 16 Feldern plus Zahl. Ausgänge daneben, nur lesend. Darunter einklappbar „Innere Drähte“.
- Im Reiter **All to 0**, ausgegraut, wenn schon alles 0 ist. Derselbe Zustand wie im Schaltplan.
- Jede Änderung wertet sofort aus.

---

## 3. Testzustände

| Zustand | Editor | Blatt | Haptik | Bewegung |
|---|---|---|---|---|
| noch nie getestet | normal | klein: „Noch nicht getestet“ | – | – |
| läuft | bleibt bearbeitbar; ein neuer Lauf bricht den alten ab | mittel, Reiter Test, Zeilen schreiben sich | – | Zeilen erscheinen, 120 ms Abstand |
| Übersetzungsfehler | Randnotiz an der Zeile | klein: Fehlertext + „Hinspringen“ | `error` | Randnotiz gleitet von rechts ein (180 ms) |
| rot | – | mittel, Test, erste abweichende Zeile im Blick | `warning` | Tabelle rollt zur Zeile, Marker zieht sich über die Zeile (240 ms) |
| grün, nicht zum ersten Mal | – | mittel, alle Zeilen gestaffelt grün | `success` | Haken zeichnen sich nacheinander |
| grün zum ersten Mal | – | wie grün, danach Abschluss-Moment | `success` | siehe unten |

### Abschluss-Moment (erstes Grün)

Vollbild über der Werkbank, Papier mit 92 % Deckkraft:

```
          ┌───────────┐
       ○──┤    Xor    ├──○        Baustein wird gestempelt:
       ○──┤           │           fällt aus 1,08 auf 1,0, Tinte füllt
          └───────────┘           sich von unten (500 ms)
             Xor gebaut           New York 34
   Dein vierter eigener Chip.     Body, ink-2
   Grün nach 3 Testläufen.

   Xor kommt in Kapitel 2 wieder vor.

   ┌─────────────────────────────┐
   │        Zur Platine          │  Hauptknopf
   └─────────────────────────────┘
          Weiter bauen            Text-Knopf, bleibt in der Werkbank
```

- Kein Konfetti. Statt Partikeln laufen von den Pins des gestempelten Bausteins kurze Tintenlinien nach außen (Web Animations API, 700 ms).
- „Zur Platine“ führt zurück; dort wandert die Tinte in den Xor-Baustein (Füllung von unten, 500 ms) und die Weiter-Karte wechselt auf „Mux“.
- Neues Abzeichen im selben Lauf (z. B. „Erstes Grün“ bei Not): eine zweite, kleinere Karte nach „Zur Platine“, nicht übereinander.
- Bei „Bewegung reduzieren“: Karte blendet ein, keine Linien, kein Stempeln.

---

## 4. Fehler als Randnotiz

Die Randnotiz steht rechts neben der Fehlerzeile, an einer Linie vom Zeilenende, auf `--coral-wash` mit Text in `--coral`, Breite höchstens 220 pt; ist kein Platz, steht sie unter der Zeile. Das fehlerhafte Wort ist mit einer handgezogenen Wellenlinie in `--coral` unterstrichen. Antippen der Notiz klappt eine Langfassung auf. Es gibt immer nur eine Notiz gleichzeitig: die erste.

Übersetzung der häufigsten Meldungen aus `simulator/src/chip/builder.ts` (Englisch bleibt, wie der Kern es liefert; D1 übersetzt):

| Meldung des Kerns | Randnotiz (de) | Randnotiz (en) |
|---|---|---|
| Parser: Ausdruck erwartet `;` | Hier fehlt ein `;`. | A `;` is missing here. |
| `Undefined chip name: Nto` | Ein Bauteil „Nto“ gibt es nicht. Bauteil + zeigt alle. | There is no part called “Nto”. Part + lists them all. |
| `Undefined pin name: x` | „x“ ist kein Anschluss dieses Bauteils. | “x” is not a pin of this part. |
| `Different bus widths: a(16) and in(1)` | Breiten passen nicht: `a` hat 16 Bit, `in` hat 1 Bit. | Widths differ: `a` is 16 bits, `in` is 1 bit. |
| `Cannot write to pin out multiple times` | `out` wird an zwei Stellen beschrieben. | `out` is written in two places. |
| `Cannot write to input pin a` | `a` ist ein Eingang und kann nicht beschrieben werden. | `a` is an input and cannot be written. |
| `Internal pin w1 already defined` | Der Draht `w1` wird schon an anderer Stelle beschrieben. | Wire `w1` is already written elsewhere. |
| `Undefined internal pin name: w2` | Der Draht `w2` wird nirgends beschrieben. | Wire `w2` is never written. |
| `Looping wire …` | Dieser Draht führt im Kreis. | This wire loops back on itself. |
| `Cannot use chip Xor to implement itself` | Xor kann nicht in sich selbst stecken. | Xor cannot contain itself. |
| `Wrong chip name` | Der Name nach `CHIP` muss `Xor` heißen, wie die Datei. | The name after `CHIP` must be `Xor`, like the file. |

Die Randnotiz nennt das Problem, nie die Lösung („Hier fehlt ein `;`“ ist Mechanik und erlaubt; „Verbinde `a` mit `in`“ wäre verboten).

---

## 5. Video

- **Videokarte im Auftrag:** Vorschaubild (erstes Bild der Datei), Titel der Einheit, Dauer, Status „gesehen“ (ab 90 %).
- **Antippen:** Video spielt im Blatt oben (16:9, volle Breite), das Blatt geht auf „groß“. Bild-in-Bild-Knopf in der Ecke. Zieht man das Blatt herunter, während das Video läuft, wechselt es in Bild-in-Bild und man schreibt weiter.
- **Kein Video vorhanden:** Karte „Video zu Einheit 1.x ablegen“: „Lege deine Videodatei in der Dateien-App unter Auf meinem iPhone › Nand2Tetris › Videos ab.“ Knopf „Dateien öffnen“.
- Die App zeigt keine Videos, die nicht auf dem Gerät liegen.

---

## 6. Eingebauten Chip ausprobieren

Blatt „Eingebautes Xor“, Stufe mittel: der Baustein groß in der Mitte, Eingänge als Taster mit Feststellen links (2.5), Ausgang rechts als Lampe in Tinte (0 = Kreis leer, 1 = Kreis gefüllt, mit Ziffer). Darunter: „So verhält sich Xor. Wie es innen aussieht, baust du selbst.“ Kein HDL, kein Schaltplan.

---

## 7. Gesten

| Geste | Wo | Wirkung |
|---|---|---|
| Tippen | Baustein auf der Platine | Werkbank öffnen |
| Langer Druck | Baustein auf der Platine | Vorschau und Menü |
| Wischen vom linken Rand | Werkbank, Blätter in der Werkbank | zurück |
| Ziehen am Griff / Wischen auf der Statuszeile | Blatt | Stufe wechseln |
| Wischen nach unten | jedes Blatt in Stufe mittel | schließen bzw. auf klein |
| Wischen nach oben vom unteren Rand | Fokus | Blatt kurz zeigen |
| Langer Druck auf Zeilennummer | Text-Editor | Zeilenmenü, Zeile ziehen |
| Leertaste lange drücken | Text-Editor | Cursor als Trackpad (iOS) |
| Drei Finger nach links / rechts | Text-Editor | Rückgängig / Wiederholen (iOS) |
| Tippen Pin, Tippen Pin | Grafik | Draht |
| Ziehen von Pin zu Pin | Grafik | Draht, mit Beschriftung über dem Finger und Einrasten |
| Ziehen auf Baustein | Grafik | verschieben |
| Ein Finger auf leerer Fläche | Grafik | Ausschnitt verschieben |
| Zwei Finger | Grafik | zoomen |
| Tippen auf Eingang | Grafik, Reiter Pins | zwischen 0 und 1 wechseln |
| Halten und Ziehen auf Kachel | Grafik | Reihenfolge ändern |
| Halten auf Baustein | Grafik | Details mit allen Pins |
| Tippen auf Testzeile | Blatt Test | In der Grafik ansehen |
| Wischen auf der Tastaturzeile | über der Tastatur | weitere Zeichen und Namen |

Wischen nach links und rechts zwischen Text und Grafik gibt es nicht: Es kollidiert mit dem Markieren im Editor und dem Verschieben in der Grafik. Das Segment ist der einzige Umschalter.

---

## 8. Barrierefreiheit

- Jeder Baustein auf der Platine: „Xor, offen“ / „Xor, gebaut am 20. Dezember“ / „Xor, letzter Test mit Abweichung“.
- Die Grafik hat eine gleichwertige Liste für VoiceOver: „Bauteile und Verbindungen“, je Baustein seine Anschlüsse („Not 1: in verbunden mit a, out verbunden mit Draht nb“). Verbinden geht dort über „Anschluss wählen“ und „Ziel wählen“ als Aktionen im Rotor.
- Eingänge sind für VoiceOver Schalter mit den Zuständen ein und aus. Jeder Pin der Zeichnung ist ein eigenes Element („Nand 2.a“); zweimal auslösen verbindet.
- Werte nie nur über Farbe: 1 ist dicker als 0, Ziffern stehen an Tabellen, Abweichungen tragen zusätzlich „soll“.
- Dynamic Type: Alle Texte außerhalb des Editors folgen der Systemgröße bis AX5. Der Editor hat eine eigene Schriftgröße (Einstellungen › Editor, 14 bis 22 pt). Ab xxxL gilt das AX-Layout aus [theme.md](theme.md#große-schrift-dynamic-type-bis-ax5): Platine als Liste, Leisten höchstens 1,35-fach mit Großansicht beim langen Druck, Tabellen als Zeilenkarten, Schaltplan auch „Als Liste“.
- Bewegung reduzieren: Überblendungen statt Bewegung, keine Ausbreitungsanimation, kein Stempeln.
