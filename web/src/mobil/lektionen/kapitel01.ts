// Karten und Fragen zu Kapitel 1 (docs/design/lektionen/kapitel-1.md).
// Lernschutz: Kein Text, Beispiel oder Bild zeigt, wie ein Kurs-Chip innen
// aussieht.
import { msg } from "@lingui/core/macro";
import type { Funktion, Lektion } from "./typen";

const nand: Funktion = {
  ein: ["a", "b"],
  aus: "out",
  rechne: ([a, b]) => (a && b ? 0 : 1),
};

const und: Funktion = {
  ein: ["a", "b"],
  aus: "a ∧ b",
  rechne: ([a, b]) => a && b,
};

const oder: Funktion = {
  ein: ["a", "b"],
  aus: "a ∨ b",
  rechne: ([a, b]) => a || b,
};

const nicht: Funktion = {
  ein: ["a"],
  aus: "¬a",
  rechne: ([a]) => (a ? 0 : 1),
};

const licht: Funktion = {
  ein: ["door", "dark", "guest"],
  aus: "light",
  rechne: ([door, dark, guest]) => (door && dark) || guest,
};

const sirene: Funktion = {
  ein: ["door", "window", "armed"],
  aus: "siren",
  rechne: ([door, window, armed]) => (door || window) && armed,
};

// Ein Beispiel, das kein Kurs-Chip ist. Beide Fassungen unterscheiden sich nur
// in der Reihenfolge der Bauteile. Eingerückt um zwei: So stehen die Zeilen auf
// dem iPhone ganz auf der Karte.
const alarm = (teile: readonly string[]) => `CHIP Alarm {
  IN door, window, armed;
  OUT siren;

  PARTS:
${teile.map((teil) => `  ${teil}`).join("\n")}
}`;
const oderTeil = "Or(a=door, b=window, out=open);";
const undTeil = "And(a=open, b=armed, out=siren);";
const ALARM = alarm([oderTeil, undTeil]);
const ALARM_VERTAUSCHT = alarm([undTeil, oderTeil]);

/** Die Einheiten nach ihrer Nummer. */
export const kapitel01: Record<string, Lektion> = {
  "1.1": {
    karten: [
      {
        art: "text",
        text: msg({
          message:
            "A wire in a computer knows two states: low or high voltage. We write them as `0` and `1`. Such a value is called a bit.",
        }),
      },
      {
        art: "schalter",
        text: msg({
          message:
            "This is `Nand`: two inputs, one output. Find when the output becomes `0`.",
        }),
        funktion: nand,
      },
      {
        art: "tabelle",
        text: msg({
          message: "Write down what you saw. Tap a row to set `out`.",
        }),
        funktion: nand,
      },
      {
        art: "text",
        text: msg`A list of all cases is called a truth table. Two inputs give 4 rows, three give 8. Each input doubles them.`,
      },
    ],
    fragen: [
      {
        frage: msg`How many rows does the table have with 4 inputs?`,
        antworten: ["8", "16", "32"],
        richtig: 1,
        karte: 4,
      },
      {
        frage: msg({ message: "`Nand` with `a=1`, `b=0`: what is `out`?" }),
        antworten: ["0", "1"],
        richtig: 1,
        karte: 2,
      },
    ],
  },
  "1.2": {
    karten: [
      {
        art: "text",
        text: msg`The hall lamp should light when the door is open and it is dark. How do you write rules like this so that nobody can misread them?`,
      },
      {
        art: "schalter",
        text: msg({
          message: "And, written `a ∧ b`: `1` only when both are `1`.",
        }),
        funktion: und,
        tabelle: true,
      },
      {
        art: "schalter",
        text: msg({
          message:
            "Or, written `a ∨ b`: `1` when at least one is `1`. Also when both are, unlike “either or” in everyday speech.",
        }),
        funktion: oder,
        tabelle: true,
      },
      {
        art: "schalter",
        text: msg({ message: "Not, written `¬a`: it flips the value." }),
        funktion: nicht,
      },
      {
        art: "text",
        text: msg({ message: "`Nand` is “not and”: `¬(a ∧ b)`." }),
      },
      {
        art: "schalter",
        text: msg({
          message:
            "Rules can be nested: `(door ∧ dark) ∨ guest`. The light also goes on when a guest is there.",
        }),
        funktion: licht,
      },
      {
        art: "text",
        text: msg({
          message:
            "Without brackets the order is: first `¬`, then `∧`, then `∨`. Like multiplication before addition.",
        }),
      },
    ],
    fragen: [
      {
        frage: msg({ message: "`a=1`, `b=0`: what is `a ∨ b`?" }),
        antworten: ["0", "1"],
        richtig: 1,
        karte: 3,
      },
      {
        frage: msg({ message: "`a=1`, `b=0`: what is `¬a ∨ b`?" }),
        antworten: ["0", "1"],
        richtig: 0,
        karte: 7,
      },
      {
        frage: msg({ message: "`a=1`, `b=0`, `c=0`: what is `a ∨ b ∧ c`?" }),
        antworten: ["0", "1"],
        richtig: 1,
        karte: 7,
      },
    ],
  },
  "1.3": {
    bauen: msg`Build Not, And, Or`,
    karten: [
      {
        art: "text",
        text: msg({
          message:
            "A *chip* is a box with inputs and outputs. From outside, what counts is what it does. Inside is what it is made of.",
        }),
      },
      {
        art: "code",
        text: msg`The siren sounds when the alarm is armed and the door or the window is open.`,
        hdl: ALARM,
        funktion: sirene,
      },
      {
        art: "code",
        text: msg({
          message:
            "Left of the `=` is the *pin* of the part, right of it your wire.",
        }),
        hdl: ALARM,
        zeile: 6,
      },
      {
        art: "code",
        text: msg({
          message:
            "`open` is an internal wire. You choose its name. It is written in exactly one place and may be read often.",
        }),
        hdl: ALARM,
        wort: "open",
      },
      {
        art: "code",
        text: msg`The order of the lines does not matter. Hardware does everything at the same time.`,
        hdl: ALARM_VERTAUSCHT,
        funktion: sirene,
      },
      {
        art: "text",
        text: msg({
          message:
            "Test compares your *chip* with the expected table. Red shows you the first row that differs.",
        }),
      },
      {
        art: "text",
        text: msg`You may use a part you have not built yet. Then the built-in version runs.`,
      },
    ],
    fragen: [
      {
        frage: msg({ message: "In `And(a=x, b=y, out=z);`: what is `z`?" }),
        antworten: [msg`Pin of the part`, msg`Your wire`],
        richtig: 1,
        karte: 3,
      },
      {
        frage: msg({
          message:
            "Does anything change if the two lines in `Alarm` are swapped?",
        }),
        antworten: [msg`Yes`, msg`No`],
        richtig: 1,
        karte: 5,
      },
    ],
  },
};
