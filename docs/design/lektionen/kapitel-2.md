# Kapitel 2: Boolesche Arithmetik

## 2.1 Zahlen aus Bits

1. **Text:** „Ein Draht kennt nur `0` und `1`. Wie steht da eine 13?“
2. **Schalter** (4 Bit mit Stellenwerten 8 · 4 · 2 · 1, Summe darunter): „Jede Stelle ist doppelt so viel wert wie die rechts davon.“
3. **Schalter:** „Stell die 13 ein.“ *Lösung des Nutzers: `1101`.*
4. **Text:** „Mit n Bit gibt es 2ⁿ Muster. 4 Bit reichen von 0 bis 15, 16 Bit haben 65 536 Muster.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| Was ist `0101`? (3 · 5 · 10) | 5 | 2 |
| Wie schreibt man 11 mit 4 Bit? (`1011` · `1101` · `0111`) | `1011` | 2 |
| Größte Zahl mit 4 Bit ohne Vorzeichen? (8 · 15 · 16) | 15 | 4 |

Üben: `umrechnen` · Bauen: –

---

## 2.2 Addieren

1. **Text:** „Addiert wird wie in der Schule: Spalte für Spalte von rechts, mit Übertrag.“
2. **Tabelle** (ansehen): „In einer Spalte kommt höchstens 3 zusammen.“

   | Einsen in der Spalte | links (`carry`) | rechts (`sum`) |
   |---|---|---|
   | 0 | 0 | 0 |
   | 1 | 0 | 1 |
   | 2 | 1 | 0 |
   | 3 | 1 | 1 |

3. **Zeitleiste** (Spalte für Spalte): `0110 + 0111 = 1101` (6 + 7 = 13). *Der Übertrag wandert sichtbar nach links.*
4. **Text:** „Für eine Spalte baust du zwei Bausteine: `HalfAdder` addiert zwei Bits, `FullAdder` drei, weil von rechts ein Übertrag kommen kann.“
5. **Text:** „Jeder Ausgang hat seine eigene Tabelle.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| `1 + 1`: Was sind `carry` und `sum`? (`1, 0` · `0, 1` · `1, 1`) | `1, 0` | 2 |
| Warum hat `FullAdder` drei Eingänge? (für den Übertrag von rechts · für das Vorzeichen) | für den Übertrag | 4 |
| `0101 + 0011`? (`1000` · `0110` · `1001`) | `1000` | 3 |

Üben: `addieren`, `addierer_tabelle` · Bauen: **HalfAdder, FullAdder**

---

## 2.3 16 Stellen

1. **Text:** „Dein Rechner addiert Zahlen mit 16 Bit, also 16 Spalten.“
2. **Zeitleiste** (4 Bit zur Anschauung): `1111 + 0001 = 0000`. „Was links über den Rand läuft, fällt weg.“
3. **Text:** „Um eins weiterzählen braucht ein Computer ständig, etwa für den nächsten Befehl. Dafür gibt es `Inc16`.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| 4 Bit: `1110 + 0011`? (`0001` · `1111` · `10001`) | `0001` | 2 |
| Was liefert `Inc16` für `in=7`? (6 · 8 · 14) | 8 | 3 |

Üben: `addieren` · Bauen: **Add16, Inc16**

---

## 2.4 Negative Zahlen

1. **Text:** „Ein Minuszeichen gibt es nicht. Wie schreibt man dann −3?“
2. **Zeitleiste** (Kilometerzähler rückwärts): `0001`, `0000`, `1111`. „Eins vor `0000` kommt `1111`. Also ist `1111` die −1.“
3. **Schalter** (4-Bit-Zahlenkreis): „Von `0000` bis `0111`: 0 bis 7. Von `1000` bis `1111`: −8 bis −1. Das linke Bit verrät das Vorzeichen.“
4. **Zeitleiste:** „Vorzeichen wechseln: alle Bits umdrehen, dann 1 addieren. `0011` → `1100` → `1101` = −3.“
5. **Zeitleiste:** `0101 + 1101 = 0010`, also 5 + (−3) = 2. „Dein Addierer rechnet schon mit negativen Zahlen. Er merkt nichts davon.“

Diese Schreibweise heißt Zweierkomplement.

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| Welche Zahl ist `1111`? (15 · −1 · −7) | −1 | 2 |
| −5 mit 4 Bit? (`1011` · `1101` · `1010`) | `1011` | 4 |
| Größte positive Zahl mit 16 Bit? (32 767 · 65 535) | 32 767 | 3 |

Üben: `zweierkomplement`, `addieren` · Bauen: –

---

## 2.5 Die ALU

1. **Text:** „Ein einziger Baustein, der rechnen und vergleichen kann: die ALU, das Rechenwerk.“
2. **Schalter:** „Zwei Zahlen `x` und `y` gehen hinein. Sechs Steuerbits sagen, was passiert.“
3. **Zeitleiste** (sechs Schritte, Werte nach jedem Schritt): „Der Reihe nach: `zx` macht `x` zu 0. `nx` dreht alle Bits von `x` um. `zy` und `ny` dasselbe für `y`. `f` wählt: `1` addiert, `0` verundet. `no` dreht das Ergebnis um.“
4. **Zeitleiste** (`x=0101`, `y=0011`, `nx=1`, `f=1`, `no=1`): `1010`, dann `1010 + 0011 = 1101`, umgedreht `0010` = 2. „Das war `x − y`, ohne Subtrahierer.“
5. **Schalter:** „`zr=1`, wenn das Ergebnis 0 ist. `ng=1`, wenn es negativ ist. Damit vergleicht der Computer später Zahlen.“

**Fragen**

| Frage | Antwort | zurück zu |
|---|---|---|
| `zx=1`, `zy=1`, `f=1`, Rest `0`: Ergebnis? (0 · 1 · −1) | 0 | 3 |
| Alle sechs Steuerbits `0`: Ergebnis? (`x + y` · `x & y` · 0) | `x & y` | 3 |
| Ergebnis `1000` (4 Bit): Was ist `ng`? (0 · 1) | 1 | 5 |

Üben: `alu_rechnen`, `alu_steuern` · Bauen: **ALU**

---

## Kapitelabschluss

„Was du jetzt kannst: binär und im Zweierkomplement rechnen, und du hast ein Rechenwerk. Es vergisst aber jedes Ergebnis sofort. Das ändert Kapitel 3.“
