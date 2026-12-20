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

**Aufbau**
- Fläche mit Punktraster 16 pt in `--rule` (ein echtes Zeichenraster, auf dem Bausteine einrasten).
- **Chip-Rahmen**: die eigene Schnittstelle. Eingänge als Pins am linken Rand, Ausgänge am rechten, beschriftet (`a`, `b`, `out`). Busse als dicker Pin mit Breitenangabe.
- **Bausteine**: Gehäuse wie auf der Platine, Pins mit Namen (`in`, `a`, `sel`, `out`). Alle Bausteine, auch Nand, sind beschriftete Kästen. Gattersymbole (DIN oder ANSI) wären eine zweite Notation, die der Kurs nicht nutzt.
- **Drähte**: rechtwinklig mit Radius 6 an den Ecken, automatisch geführt. Wert 0: 1,5 pt `--signal-0`. Wert 1: 3 pt `--signal-1`. Ohne Simulation: 1,5 pt Tinte.
- **Werkzeugleiste unten** (52 pt, über dem Blatt): Bauteil + · ↶ · ↷ · ⊡ Einpassen · **↺ Eingänge lösen** (nur sichtbar, wenn mindestens ein Eingang festgestellt ist; die Zahl nennt, wie viele). Testen bleibt im Blatt.

**Griffigkeit (Maße als Tokens `touch.*` in [theme.md](theme.md#griffigkeit))**
- Jede Trefferfläche ist auf dem Bildschirm mindestens 44 × 44 pt groß, bei jeder Zoomstufe. Pins zeichnen sich mit 10 pt, ihre Trefferfläche bleibt 44 pt im Durchmesser; beim Herauszoomen wächst sie im Modell, damit sie am Bildschirm gleich bleibt (`touch.pin-hit`).
- Pins einer Bausteinseite stehen 48 pt auseinander (`touch.pin-pitch`, drei Rasterpunkte). Bei 100 % überlappen sich ihre Trefferflächen also nicht. Ein Baustein ist mindestens 112 pt breit (`touch.part-width`). Die Mitte bleibt frei zum Greifen und Verschieben.
- Überlappen sich Trefferflächen beim Herauszoomen doch, gewinnt der Pin, dessen Mitte dem Finger am nächsten liegt. Unter 75 % (`touch.zoom-edit-min`) nehmen Pins keine Taps mehr an: Ein Tipp zoomt dann um die getippte Stelle auf 100 % (`motion.ui`), danach kann man verbinden. Einpassen darf bis 50 % herauszoomen, für den Überblick.
- Eingänge und Ausgänge des Rahmens sind Blasen von 44 pt Durchmesser (`touch.io-size`). Ihr Anschlusspunkt liegt 48 pt daneben (`touch.io-stub`), damit Halten der Blase und Ziehen vom Anschluss sich nicht ins Gehege kommen.
- Drähte haben 24 pt Trefferbreite (`touch.wire-hit`). Automatisch gesetzte Bausteine halten mindestens 64 pt Abstand (`touch.part-gap`).

**Bedienung**

| Handlung | Wirkung im Bild | Wirkung im Text |
|---|---|---|
| Bauteil + › Mux | Baustein erscheint in der Mitte | `Mux(a= , b= , sel= , out= );` am Ende von `PARTS:` |
| Baustein ziehen | verschiebt ihn, rastet ein | keine (Lage steht in der Layout-Datei) |
| Pin antippen | Pin wächst auf 16 pt, Leiste: „Ziel antippen“ · Abbrechen | – |
| zweiten Pin antippen | Draht entsteht | Anschlüsse werden ausgefüllt, z. B. `in=a` |
| vom Pin ziehen | gestrichelter Draht folgt dem Finger, Lupe zeigt das Ziel (siehe unten) | – |
| über einem Pin loslassen | Draht entsteht | wie zweimal tippen |
| neben jedem Pin loslassen | Draht schnurrt zum Start zurück | – |
| Ausgang eines Bausteins mit Eingang eines anderen verbinden | Blatt „Drahtname“ fragt nach einem Namen | `out=nb` bzw. `in=nb`; leer gelassen: `w1` |
| Draht antippen | Draht markiert, Leiste: „Draht entfernen“ | Anschluss wird wieder leer (`in= `) |
| langer Druck auf Baustein | Menü: Duplizieren (leere Pins) · Entfernen · Im Text zeigen | Duplizieren fügt die Signatur mit leeren Pins ein |
| ein Finger auf leerer Fläche | verschieben | – |
| zwei Finger | zoomen (50 bis 200 %; Pins antippbar ab 75 %) | – |
| Tipp auf Baustein unter 75 % | zoomt dort auf 100 % | – |
| Doppeltipp auf leere Fläche | einpassen | – |

**Was die Grafik nie tut:** einen Draht ziehen, den man nicht gezogen hat; einen Pin als „passend“ hervorheben; Bausteine vorschlagen; Bausteine automatisch vervielfachen und mit Indizes verdrahten (bei Not16 setzt man 16 Not-Bausteine selbst oder schreibt sie im Text). Die einzige Prüfung beim Verbinden ist mechanisch: Passen die Breiten nicht (`a[16]` auf `in[1]`), federt der Draht zurück und eine Randnotiz nennt beide Breiten.

**Draht ziehen mit dem Daumen**
- Ein Druck auf einen Pin wird zum Ziehen, sobald sich der Finger 8 pt bewegt (`touch.drag-slop`). Vorher ist es ein Tipp.
- Während des Ziehens zeigt eine runde **Lupe** (96 pt, 1,75-fach, 72 pt über dem Finger; `touch.loupe-*`) die Stelle unter dem Daumen. Am oberen Rand wandert sie neben den Finger.
- Ein Pin im Umkreis von 32 pt (`touch.snap-radius`) rastet ein: Er wächst auf 16 pt, der Draht springt auf ihn, Haptik `selection`. Rasten bedeutet nur „hier ist ein Pin“, nie „das passt“. Jeder Pin rastet gleich, auch einer, der schon belegt ist (der alte Draht wird beim Loslassen ersetzt, wie beim Überschreiben im Text).
- Nahe am Rand der Fläche (40 pt, `touch.edge-pan`) rollt die Fläche mit, höchstens 600 pt/s.
- Tippen, dann Tippen bleibt gleichwertig: für VoiceOver, für Schalter-Bedienung und für alle, die lieber tippen.

**Busse (16-Bit-Chips in Kapitel 1)**
- Ein Bus-Pin trägt „16“. Antippen eines Bus-Pins öffnet einen kleinen Bitwähler (16 Felder in 2 Reihen, plus „alle“), damit man `a[3]` oder `a[0..7]` verbinden kann. Der Wähler zeigt Zahlen, keine Empfehlung.
- Verbundene Teilbereiche stehen als kleine Marke am Draht (`[3]`, `[0..7]`).

**Text und Grafik zusammen**
- Umschalten über das Segment behält Auswahl und Lage: Ein im Text markiertes Bauteil ist in der Grafik markiert und umgekehrt („Im Text zeigen“).
- **Text hat einen Syntaxfehler:** Die Grafik zeigt den letzten gültigen Stand, entsättigt, mit Banner „Der Text hat in Zeile 14 einen Fehler. Die Grafik zeigt den letzten gültigen Stand.“ und Knopf „Zum Fehler“. Bearbeiten ist gesperrt, bis der Text wieder gültig ist.
- **Lage der Bausteine** wird je Chip in einer Layout-Datei gespeichert (Vorschlag: `/layouts/01/Xor.json` im IDE-Dateisystem, nicht unter `/projects`, damit die HDL-Datei sauber bleibt). Bausteine ohne gespeicherte Lage stellt eine einfache Schichtung von links (Eingänge) nach rechts (Ausgänge) auf. Wer nur im Text arbeitet, bekommt so trotzdem ein lesbares Bild.
- Kommentare und Leerzeilen im Text bleiben bei Änderungen aus der Grafik unberührt.

**Standard-Ansicht:** Text. Wer in Einstellungen › Editor „Grafik“ wählt, startet jeden Chip in der Grafik. Die zuletzt benutzte Ansicht pro Chip gewinnt.

**Wann welche Ansicht** (steht so auch im Spickzettel):
- Grafik: zum Verstehen, beim ersten Verdrahten kleiner Gatter (Not bis DMux), zum Fehlersuchen mit einer Testzeile.
- Text: bei vielen gleichartigen Bauteilen (16-Bit, Mehrweg), bei Bussen, zum schnellen Ändern.

### 2.5 Ausprobieren: Signale in der Grafik

**Eingänge sind Taster mit Feststellen.** So kann man ein Gatter in Ruhe ausprobieren, ohne den Finger liegen zu lassen. Schaltplan und Reiter „Pins“ benutzen dasselbe Modell und denselben Zustand.

| Handlung | Wert | Bild |
|---|---|---|
| Halten | 1, solange der Finger liegt | Blase gefüllt, Signal läuft |
| kurz tippen | Impuls: 1 für 600 ms (`touch.pulse`, so lange wie die Ausbreitung), dann 0 | Blase blitzt, Signal läuft einmal durch |
| Doppeltippen | festgestellt auf 1 | Blase gefüllt, doppelter Rand, kleines Schloss; Haptik `selection` |
| Doppeltippen auf festgestellten Eingang | gelöst, 0 | Schloss verschwindet |
| ↺ Eingänge lösen | alle gelöst, 0 | Haptik `light` |

- Der Wert eines Eingangs ist 1, wenn er festgestellt **oder** gehalten ist. Zwei Daumen können zwei Eingänge zugleich halten.
- Festgestellte Eingänge bleiben über Ansichtswechsel, Testlauf und Neustart. Sie stehen je Chip in der Layout-Datei (`/layouts/01/Xor.json`, Feld `fest`). „Auf Vorlage zurücksetzen“ löst sie mit.
- Ein Testlauf ändert die Eingänge nicht. Er rechnet mit eigenen Werten; danach zeigt der Schaltplan wieder den festgestellten Stand.
- Antippen einer Testzeile („In der Grafik ansehen“) stellt genau die Eingänge dieser Zeile fest, die dort 1 sind, und löst die übrigen. Ein Hinweis in der Leiste sagt es: „Eingänge aus Zeile 2 festgestellt“.
- Beim ersten Öffnen eines Schaltplans erklärt eine Zeile in der Werkzeugleiste die Bedienung einmal: „Halten = 1 · Doppeltippen = feststellen“. Wegtippbar, erscheint nicht wieder.
- **Busse** (`a[16]`, `sel[2]`): Halten hat dort keinen Sinn. Antippen öffnet die Bitreihe (16 Felder plus Dezimalzahl, wie im Reiter „Pins“); jedes Feld rastet beim Antippen ein. „↺ Eingänge lösen“ setzt auch Busse auf 0.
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
- Eingänge als **Taster mit Feststellen** wie im Schaltplan (2.5): runde Taste 44 pt mit Name und Wert; Halten = 1, kurz tippen = Impuls, Doppeltippen = feststellen. 16-Bit-Eingänge als Bitreihe mit 16 Feldern plus Dezimalzahl; Felder rasten ein. Ausgänge daneben, nur lesend. Darunter einklappbar „Innere Drähte“.
- Oben rechts im Reiter **↺ Eingänge lösen**, sobald etwas festgestellt ist. Derselbe Zustand wie im Schaltplan: Was hier festgestellt ist, ist dort festgestellt.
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
| Ziehen von Pin zu Pin | Grafik | Draht, mit Lupe und Einrasten |
| Ziehen auf Baustein | Grafik | verschieben |
| Ein Finger auf leerer Fläche | Grafik | Ausschnitt verschieben |
| Zwei Finger | Grafik | zoomen |
| Doppeltipp auf leere Fläche | Grafik | einpassen |
| Halten auf Eingang | Grafik, Reiter Pins | 1, solange gehalten |
| Kurz tippen auf Eingang | Grafik, Reiter Pins | Impuls 600 ms |
| Doppeltippen auf Eingang | Grafik, Reiter Pins | feststellen bzw. lösen |
| Tippen auf Testzeile | Blatt Test | In der Grafik ansehen |
| Wischen auf der Tastaturzeile | über der Tastatur | weitere Zeichen und Namen |

Wischen nach links und rechts zwischen Text und Grafik gibt es nicht: Es kollidiert mit dem Markieren im Editor und dem Verschieben in der Grafik. Das Segment ist der einzige Umschalter.

---

## 8. Barrierefreiheit

- Jeder Baustein auf der Platine: „Xor, offen“ / „Xor, gebaut am 20. Dezember“ / „Xor, letzter Test mit Abweichung“.
- Die Grafik hat eine gleichwertige Liste für VoiceOver: „Bauteile und Verbindungen“, je Baustein seine Anschlüsse („Not 1: in verbunden mit a, out verbunden mit Draht nb“). Verbinden geht dort über „Anschluss wählen“ und „Ziel wählen“ als Aktionen im Rotor.
- Eingänge sind für VoiceOver Schalter mit dem Wert „0“, „1“ oder „1, festgestellt“. Doppeltippen mit VoiceOver stellt fest bzw. löst; die Aktionen „Impuls“ und „Alle Eingänge lösen“ stehen im Rotor. Halten braucht man dafür nie.
- Werte nie nur über Farbe: 1 ist dicker als 0, Ziffern stehen an Tabellen, Abweichungen tragen zusätzlich „soll“.
- Dynamic Type: Alle Texte außerhalb des Editors folgen der Systemgröße bis AX5. Der Editor hat eine eigene Schriftgröße (Einstellungen › Editor, 14 bis 22 pt). Ab xxxL gilt das AX-Layout aus [theme.md](theme.md#große-schrift-dynamic-type-bis-ax5): Platine als Liste, Leisten höchstens 1,35-fach mit Großansicht beim langen Druck, Tabellen als Zeilenkarten, Schaltplan auch „Als Liste“.
- Bewegung reduzieren: Überblendungen statt Bewegung, keine Ausbreitungsanimation, kein Stempeln.
