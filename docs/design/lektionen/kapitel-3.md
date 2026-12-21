# Kapitel 3: Sequentielle Logik

**Zeitleisten** zeigen je Takt `t` die Eingänge und den Ausgang, den man **während** dieses Takts sieht. Ein Tipp auf „Takt“ führt zu `t+1`.

## 3.1 Zeit

1. **Schalter:** „Alles bisher vergisst sofort. Lass den Eingang los, und das Ergebnis ist weg.“
2. **Text:** „Ein Taktgeber teilt die Zeit in Schritte: 0, 1, 2 … Was sich merken soll, ändert sich nur von Schritt zu Schritt.“
3. **Schalter** (eingebauter `DFF`): „Der zweite geschenkte Baustein. Er gibt aus, was im vorigen Takt anlag: `out(t+1) = in(t)`.“
4. **Zeitleiste** (`out` vorhersagen):

   | t | 0 | 1 | 2 | 3 | 4 |
   |---|---|---|---|---|---|
   | in | 1 | 0 | 1 | 1 | 0 |
   | out | 0 | 1 | 0 | 1 | 1 |

5. **Code** mit Takt-Knopf:

   ```hdl
   CHIP Echo2 {
       IN in;
       OUT out;

       PARTS:
       DFF(in=in, out=mitte);
       DFF(in=mitte, out=out);
   }
   ```

   „Zwei hintereinander: Das Echo kommt zwei Takte später.“
6. **Code** mit Takt-Knopf:

   ```hdl
   CHIP Blinker {
       OUT out;

       PARTS:
       Not(in=war, out=neu);
       DFF(in=neu, out=war, out=out);
   }
   ```

   „Ein Draht darf im Kreis führen, wenn ein `DFF` dazwischen liegt. Jeden Takt kippt der Wert: Es blinkt.“
7. **Text:** „Den eigenen Ausgang kann man nicht lesen. Gib den Wert an zwei Drähte: `out=war, out=out`.“
8. **Text:** „Die Testtabellen zählen `0+`, `1`, `1+`, `2` … Das `+` ist die erste Hälfte eines Takts. Der neue Wert erscheint in der Zeile ohne `+`.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| In `Echo2` liegt bei `t=0` eine 1 an. Wann erscheint sie? (`t=0` · `t=1` · `t=2`) | `t=2` | 5 |
| Was darf einen Kreis im Schaltplan schließen? (jedes Bauteil · nur über ein `DFF`) | nur über ein `DFF` | 6 |

Üben: – · Bauen: –

---

## 3.2 Merken

1. **Text:** „Ein Tipp auf den Lichtschalter, und das Licht bleibt an. Genau das fehlt noch.“
2. **Schalter** (eingebautes `Bit`, mit Takt-Knopf): „`load=1`: den Wert von `in` übernehmen. `load=0`: behalten, egal was an `in` passiert.“
3. **Zeitleiste** (`out` vorhersagen):

   | t | 0 | 1 | 2 | 3 | 4 | 5 |
   |---|---|---|---|---|---|---|
   | in | 1 | 0 | 0 | 0 | 1 | 0 |
   | load | 1 | 0 | 0 | 1 | 0 | 0 |
   | out | 0 | 1 | 1 | 1 | 0 | 0 |

4. **Text:** „Ein `Register` ist dasselbe mit 16 Bit und einem gemeinsamen `load`.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| `load=0`, `in` wechselt dreimal. Was tut `out`? (folgt `in` · bleibt) | bleibt | 2 |
| `load=1` bei `t=3`. Ab wann zeigt `out` den neuen Wert? (`t=3` · `t=4`) | `t=4` | 3 |

Üben: – · Bauen: **Bit, Register**

---

## 3.3 Adressen

1. **Text:** „Ein Register merkt sich eine Zahl. Für Tausende braucht man Schließfächer mit Nummern.“
2. **Schalter** (eingebautes `RAM8`): „`address` wählt eines von 8 Registern. `out` zeigt immer dessen Inhalt.“
3. **Zeitleiste:** „Mit `load=1` nimmt das gewählte Register `in` an, ab dem nächsten Takt. Alle anderen bleiben.“
4. **Tabelle:** „Jedes Adressbit verdoppelt die Zahl der Fächer.“

   | Speicher | Register | Adressbits |
   |---|---|---|
   | RAM8 | 8 | 3 |
   | RAM64 | 64 | 6 |
   | RAM512 | 512 | 9 |
   | RAM4K | 4 096 | 12 |
   | RAM16K | 16 384 | 14 |

5. **Text:** „Teile einer Adresse greifst du wie bei jedem Bus heraus, etwa `address[0..2]`.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| Wie viele Adressbits braucht `RAM512`? (8 · 9 · 10) | 9 | 4 |
| `address=5`, `load=1`: Welche Register ändern sich? (alle · nur Nummer 5) | nur Nummer 5 | 3 |

Üben: – · Bauen: **RAM8, RAM64, RAM512, RAM4K, RAM16K**

---

## 3.4 Zählen

1. **Text:** „Ein Computer muss wissen, welcher Befehl als Nächstes kommt. Dafür zählt er mit.“
2. **Schalter** (eingebauter `PC`, mit Takt-Knopf): „`reset` setzt auf 0. `load` springt auf `in`. `inc` zählt eins weiter. Sonst bleibt der Wert.“
3. **Text:** „Sind mehrere gesetzt, gilt: erst `reset`, dann `load`, dann `inc`.“
4. **Zeitleiste** (`out` vorhersagen):

   | t | 0 | 1 | 2 | 3 | 4 | 5 |
   |---|---|---|---|---|---|---|
   | in | 0 | 0 | 7 | 0 | 0 | 0 |
   | reset | 0 | 0 | 0 | 0 | 1 | 0 |
   | load | 0 | 0 | 1 | 0 | 0 | 0 |
   | inc | 1 | 1 | 1 | 1 | 1 | 0 |
   | out | 0 | 1 | 2 | 7 | 8 | 0 |

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| `reset=1` und `load=1`: Ergebnis? (0 · `in`) | 0 | 3 |
| Stand 7, alle Steuerbits `0`: Stand danach? (0 · 7 · 8) | 7 | 2 |

Üben: – · Bauen: **PC**

---

## Kapitelabschluss

„Was du jetzt kannst: mit Takten denken, Werte merken, Speicher adressieren. Rechenwerk, Speicher und Zähler liegen bereit. Daraus wird in Kapitel 5 ein Computer. Vorher lernst du in Kapitel 4 seine Sprache.“
