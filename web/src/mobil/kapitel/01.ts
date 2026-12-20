import { msg } from "@lingui/core/macro";
import type { KapitelManifest } from "./typen";

export const kapitel01: KapitelManifest = {
  nummer: 1,
  titel: msg`Boolean logic`,
  werkzeug: "hdl",
  grundstein: "Nand",
  grundsteinInfo: {
    einleitung: msg({
      message:
        "`Nand` is the one part you are given. Everything else in this course, you build yourself.",
    }),
    fakten: [
      msg({
        message:
          "The name is short for “Not And”: `out` is `0` only when both inputs are `1`.",
      }),
      msg({
        message:
          "`Nand` is universal: every logic circuit, up to a whole computer, can be built from `Nand` *gates* alone.",
      }),
      msg`Logicians write it as p ↑ q, the Sheffer stroke, after Henry Sheffer, who showed in 1913 that a single operation is enough for all of Boolean algebra. Charles S. Peirce had noticed this around 1880 but never published it.`,
      msg({
        message:
          "In CMOS *chips*, a two-input `Nand` needs only four transistors, which makes it one of the cheapest *gates* there is.",
      }),
      msg({
        message:
          "NAND flash, the memory in SSDs and in your iPhone, is named after it: its memory cells are wired in a chain, like the transistors inside a `Nand` *gate*.",
      }),
      msg({
        message:
          "Its symbol is a D-shaped *gate* with a small circle at the output. The circle means “not”.",
      }),
    ],
  },
  anschluesse: {
    Not: { ein: [1], aus: [1] },
    And: { ein: [1, 1], aus: [1] },
    Or: { ein: [1, 1], aus: [1] },
    Xor: { ein: [1, 1], aus: [1] },
    Mux: { ein: [1, 1, 1], aus: [1] },
    DMux: { ein: [1, 1], aus: [1, 1] },
    Not16: { ein: [16], aus: [16] },
    And16: { ein: [16, 16], aus: [16] },
    Or16: { ein: [16, 16], aus: [16] },
    Mux16: { ein: [16, 16, 1], aus: [16] },
    Or8Way: { ein: [8], aus: [1] },
    Mux4Way16: { ein: [16, 16, 16, 16, 2], aus: [16] },
    Mux8Way16: { ein: [16, 16, 16, 16, 16, 16, 16, 16, 3], aus: [16] },
    DMux4Way: { ein: [1, 2], aus: [1, 1, 1, 1] },
    DMux8Way: { ein: [1, 3], aus: [1, 1, 1, 1, 1, 1, 1, 1] },
  },
  gruppen: [
    {
      titel: msg`Basic gates`,
      chips: ["Not", "And", "Or", "Xor"],
    },
    {
      titel: msg`Selection`,
      chips: ["Mux", "DMux"],
    },
    {
      titel: msg`16-bit`,
      chips: ["Not16", "And16", "Or16", "Mux16"],
    },
    {
      titel: msg`Multiway`,
      chips: ["Or8Way", "Mux4Way16", "Mux8Way16", "DMux4Way", "DMux8Way"],
    },
  ],
  blattReiter: {
    Not: ["auftrag", "test", "pins"],
    And: ["auftrag", "test", "pins"],
    Or: ["auftrag", "test", "pins"],
    Xor: ["auftrag", "test", "pins"],
    Mux: ["auftrag", "test", "pins"],
    DMux: ["auftrag", "test", "pins"],
    Not16: ["auftrag", "test", "pins"],
    And16: ["auftrag", "test", "pins"],
    Or16: ["auftrag", "test", "pins"],
    Mux16: ["auftrag", "test", "pins"],
    Or8Way: ["auftrag", "test", "pins"],
    Mux4Way16: ["auftrag", "test", "pins"],
    Mux8Way16: ["auftrag", "test", "pins"],
    DMux4Way: ["auftrag", "test", "pins"],
    DMux8Way: ["auftrag", "test", "pins"],
  },
  auftrag: {
    Nand: msg({
      message:
        "`out` is `0` only when both `a` and `b` are `1`. Otherwise `out` is `1`.",
    }),
    Not: msg({ message: "`out` is the opposite of `in`." }),
    And: msg({ message: "`out` is `1` only when `a` and `b` are both `1`." }),
    Or: msg({ message: "`out` is `1` when `a` or `b` is `1`, or both." }),
    Xor: msg({
      message:
        "`out` is `1` when `a` and `b` differ, and `0` when they are equal.",
    }),
    Mux: msg({
      message: "`out` is `a` when `sel` is `0`, and `b` when `sel` is `1`.",
    }),
    DMux: msg({
      message:
        "When `sel` is `0`, `in` goes to `a` and `b` is `0`. When `sel` is `1`, `in` goes to `b` and `a` is `0`.",
    }),
    Not16: msg({
      message: "`out` is each bit of `in`, inverted. 16 bits wide.",
    }),
    And16: msg({
      message: "`out` is the bitwise `And` of `a` and `b`. 16 bits wide.",
    }),
    Or16: msg({
      message: "`out` is the bitwise `Or` of `a` and `b`. 16 bits wide.",
    }),
    Mux16: msg({
      message:
        "`out` is `a` when `sel` is `0`, and `b` when `sel` is `1`. 16 bits wide.",
    }),
    Or8Way: msg({
      message: "`out` is `1` when at least one of the 8 input bits is `1`.",
    }),
    Mux4Way16: msg({
      message:
        "`out` is `a`, `b`, `c` or `d`, chosen by the 2-bit `sel`. 16 bits wide.",
    }),
    Mux8Way16: msg({
      message:
        "`out` is one of `a` to `h`, chosen by the 3-bit `sel`. 16 bits wide.",
    }),
    DMux4Way: msg({
      message:
        "`in` goes to the output `a`, `b`, `c` or `d` chosen by the 2-bit `sel`. The other outputs are `0`.",
    }),
    DMux8Way: msg({
      message:
        "`in` goes to the output `a` to `h` chosen by the 3-bit `sel`. The other outputs are `0`.",
    }),
  },
  // Aus CHIP_USES in shell/celebration.tsx abgeleitet: nur die späteren
  // Kapitel, nie die Chips, in denen ein Chip steckt (Lernschutz).
  wiederIn: {
    Not: [2],
    And: [2],
    Or: [2],
    Xor: [2],
    Mux: [3],
    Not16: [2],
    And16: [2],
    Mux16: [2, 3],
    Or8Way: [2],
    Mux4Way16: [3],
    Mux8Way16: [3],
    DMux4Way: [3],
    DMux8Way: [3],
  },
};
