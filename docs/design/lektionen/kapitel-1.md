# Kapitel 1: Boolesche Logik

## Einstieg: Wohin die Reise geht

Nur beim ersten Start. Kein Test, keine Frage.

1. **Text:** „Am Ende dieses Kurses läuft ein Spiel auf einem Computer, den du selbst gebaut hast.“ *Darunter wächst der Bauplan von 00 bis 12.*
2. **Text:** „Du bekommst einen Baustein geschenkt: `Nand`. Später noch einen fürs Gedächtnis. Fast alles andere baust du.“
3. **Text:** „Die App erklärt und prüft. Verdrahten tust du.“ *Knopf: Los geht's.*

---

## 1.1 Nur 0 und 1

1. **Text:** „Ein Draht im Computer kennt zwei Zustände: Spannung niedrig oder hoch. Wir schreiben `0` und `1`. So ein Wert heißt Bit.“
2. **Schalter** (`Nand`): „Zwei Eingänge, ein Ausgang. Finde heraus, wann der Ausgang `0` wird.“
3. **Tabelle** (ausfüllen): „Halte fest, was du gesehen hast.“

   | a | b | out |
   |---|---|---|
   | 0 | 0 | 1 |
   | 0 | 1 | 1 |
   | 1 | 0 | 1 |
   | 1 | 1 | 0 |

4. **Text:** „Eine Liste aller Fälle heißt Wahrheitstabelle. Zwei Eingänge ergeben 4 Zeilen, drei ergeben 8. Jeder Eingang verdoppelt.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| Wie viele Zeilen hat die Tabelle bei 4 Eingängen? (8 · 16 · 32) | 16 | 4 |
| `Nand` mit `a=1`, `b=0`: Was ist `out`? (0 · 1) | 1 | 2 |

Üben: – · Bauen: –

---

## 1.2 Nicht, Und, Oder

1. **Text:** „Die Flurlampe soll leuchten, wenn die Tür offen **und** es dunkel ist. Wie schreibt man solche Regeln so auf, dass niemand sie falsch versteht?“
2. **Schalter** und **Tabelle** (Und, `a ∧ b`): „`1` nur, wenn beide `1` sind.“
3. **Schalter** und **Tabelle** (Oder, `a ∨ b`): „`1`, wenn mindestens einer `1` ist. Auch wenn es beide sind, anders als beim ‚entweder oder‘ im Alltag.“
4. **Schalter** (Nicht, `¬a`): „Dreht den Wert um.“
5. **Text:** „`Nand` ist ‚nicht und‘: `¬(a ∧ b)`.“
6. **Schalter** (`(tuer ∧ dunkel) ∨ gast`): „Regeln lassen sich schachteln. Das Licht geht auch an, wenn Besuch da ist.“
7. **Text:** „Reihenfolge ohne Klammern: erst `¬`, dann `∧`, dann `∨`. Wie Punkt vor Strich.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| `a=1`, `b=0`: Was ist `a ∨ b`? (0 · 1) | 1 | 3 |
| `a=1`, `b=0`: Was ist `¬a ∨ b`? (0 · 1) | 0 | 7 |
| `a=1`, `b=0`, `c=0`: Was ist `a ∨ b ∧ c`? (0 · 1) | 1 | 7 |

Üben: `auswerten`, `tabelle_fuellen` · Bauen: –

---

## 1.3 Dein erster Chip

1. **Text:** „Ein Chip ist ein Kasten mit Eingängen und Ausgängen. Von außen zählt, was er tut. Innen steckt, woraus er besteht.“
2. **Code** mit Schaltern:

   ```hdl
   CHIP Alarm {
       IN tuer, fenster, scharf;
       OUT sirene;

       PARTS:
       Or(a=tuer, b=fenster, out=offen);
       And(a=offen, b=scharf, out=sirene);
   }
   ```

   „Die Sirene heult, wenn die Anlage scharf ist und Tür oder Fenster offen stehen.“
3. **Text** (Zeile 1 markiert): „Links vom `=` steht der Anschluss des Bauteils, rechts dein Draht.“
4. **Text** (Draht `offen` markiert): „`offen` ist ein innerer Draht. Den Namen wählst du. Er wird an genau einer Stelle beschrieben und darf oft gelesen werden.“
5. **Schalter** (Zeilen vertauscht): „Die Reihenfolge der Zeilen ist egal. Hardware arbeitet gleichzeitig.“
6. **Text:** „▶ vergleicht deinen Chip mit der erwarteten Tabelle. Rot zeigt dir die erste Zeile, die abweicht.“
7. **Text:** „Ein Bauteil, das du noch nicht gebaut hast, darfst du trotzdem benutzen. Dann läuft die eingebaute Version.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| In `And(a=x, b=y, out=z);`: Was ist `z`? (Anschluss des Bauteils · dein Draht) | dein Draht | 3 |
| Ändert sich etwas, wenn die zwei Zeilen in `Alarm` vertauscht werden? (ja · nein) | nein | 5 |

Üben: `tabelle_teile` · Bauen: **Not, And, Or**

---

## 1.4 Von der Tabelle zum Ausdruck

1. **Text:** „Ein Tresor öffnet, wenn der Hauptschlüssel `h` allein steckt, oder wenn die beiden Teamschlüssel `a` und `b` stecken und `h` nicht.“
2. **Tabelle** (ansehen):

   | a | b | h | auf |
   |---|---|---|---|
   | 0 | 0 | 0 | 0 |
   | 0 | 0 | 1 | 1 |
   | 0 | 1 | 0 | 0 |
   | 0 | 1 | 1 | 0 |
   | 1 | 0 | 0 | 0 |
   | 1 | 0 | 1 | 0 |
   | 1 | 1 | 0 | 1 |
   | 1 | 1 | 1 | 0 |

3. **Tabelle** (Zeile `0 0 1` markiert): „Schreib eine Bedingung, die nur auf diese Zeile passt: `¬a ∧ ¬b ∧ h`.“
4. **Tabelle** (Zeile `1 1 0` markiert): „Und eine für die andere: `a ∧ b ∧ ¬h`.“
5. **Schalter:** „Mit Oder verbinden: `(¬a ∧ ¬b ∧ h) ∨ (a ∧ b ∧ ¬h)`. Fertig. Das geht mit jeder Tabelle.“
6. **Tabelle** (zwei nebeneinander): „`¬(a ∧ b)` und `¬a ∨ ¬b` haben dieselbe Spalte. Sie sind gleich.“
7. **Tabelle:** „Ebenso `¬(a ∨ b)` und `¬a ∧ ¬b`. Das sind die Gesetze von De Morgan.“
8. **Schalter:** „Man kann auch ausklammern: `(a ∧ b) ∨ (a ∧ c)` ist `a ∧ (b ∨ c)`. Kürzer heißt: weniger Bauteile.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| Welcher Ausdruck ist nur bei `a=1`, `b=0` wahr? (`a ∧ ¬b` · `¬a ∧ b` · `a ∨ ¬b`) | `a ∧ ¬b` | 3 |
| Eine Tabelle hat drei Zeilen mit `1`. Wie viele Bedingungen verbindest du? (1 · 3 · 8) | 3 | 5 |
| Was ist gleich `¬(a ∨ b)`? (`¬a ∨ ¬b` · `¬a ∧ ¬b`) | `¬a ∧ ¬b` | 7 |

Üben: `tabelle_lesen`, `gleich`, `vereinfachen`, `umschreiben` · Bauen: **Xor**

---

## 1.5 Auswählen und verteilen

1. **Text:** „Radio und Handy, aber nur ein Lautsprecher. Ein Schalter entscheidet, wen man hört.“
2. **Schalter** (eingebauter `Mux`): „`sel=0`: `a` kommt durch. `sel=1`: `b` kommt durch.“
3. **Schalter** (eingebauter `DMux`): „Der Rückweg: Ein Eingang, `sel` bestimmt, an welchem Ausgang er ankommt. Der andere bleibt `0`.“
4. **Text:** „So entscheidet ein Computer später, welche Zahl er nimmt und wohin das Ergebnis geht.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| `Mux` mit `a=0`, `b=1`, `sel=1`: Was ist `out`? (0 · 1) | 1 | 2 |
| `DMux` mit `in=1`, `sel=0`: Was ist `a` und `b`? (`a=1, b=0` · `a=0, b=1`) | `a=1, b=0` | 3 |

Üben: `tabelle_lesen` · Bauen: **Mux, DMux**

---

## 1.6 Viele Bits

1. **Text:** „Rechner verarbeiten viele Bits auf einmal. Ein Bündel Leitungen heißt Bus: `a[16]` sind 16 Bit.“
2. **Schalter** (4 Bit, Wert `1010`): „Gezählt wird von rechts ab 0. Hier ist `a[0]=0` und `a[3]=1`.“
3. **Code** mit Schaltern:

   ```hdl
   CHIP Raender {
       IN in[4];
       OUT beide;

       PARTS:
       And(a=in[0], b=in[3], out=beide);
   }
   ```

   „Mit `[ ]` greifst du ein Bit heraus, mit `[0..1]` einen Abschnitt.“
4. **Code** mit Schaltern:

   ```hdl
   CHIP Paar {
       IN x, y;
       OUT out[2];

       PARTS:
       And(a=x, b=y, out=out[0]);
       Or(a=x, b=y, out=out[1]);
   }
   ```

   „Auch ein Ausgang lässt sich Bit für Bit beschreiben.“
5. **Text:** „Innere Drähte kann man nicht mit `[ ]` anschneiden. `true` und `false` sind feste `1` und `0`.“
6. **Text:** „Die 16-Bit-Chips sind Fleißarbeit. Im Text geht sie schneller als in der Grafik.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| Bus `0110`: Was ist Bit 1? (0 · 1) | 1 | 2 |
| `w` ist ein innerer Draht mit 4 Bit. Darf man `w[0]` lesen? (ja · nein) | nein | 5 |

Üben: – · Bauen: **Not16, And16, Or16, Mux16**

---

## 1.7 Viele Wege

1. **Text:** „Acht Rauchmelder, eine Sirene. `Or8Way` meldet, ob irgendeiner `1` ist.“
2. **Schalter** (eingebauter `Mux4Way16`): „Vier Quellen brauchen 2 Bit zur Wahl: `00` ist `a`, `01` ist `b`, `10` ist `c`, `11` ist `d`.“
3. **Text:** „Acht Quellen brauchen 3 Bit: `000` ist `a`, `111` ist `h`.“
4. **Schalter** (eingebauter `DMux4Way`): „Und zurück: ein Eingang, vier Ziele.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| `sel=10` bei `Mux4Way16`: Wer kommt durch? (`b` · `c` · `d`) | `c` | 2 |
| `sel=101` bei acht Quellen: Wer? (`e` · `f` · `g`) | `f` | 3 |

Üben: – · Bauen: **Or8Way, Mux4Way16, Mux8Way16, DMux4Way, DMux8Way**

---

## Kapitelabschluss

Nach dem letzten grünen Chip: „Was du jetzt kannst: Regeln als Wahrheitstabelle schreiben, aus jeder Tabelle einen Ausdruck bauen, Chips in HDL verdrahten, mit Bussen arbeiten. In Kapitel 2 lernen deine Gatter rechnen.“
