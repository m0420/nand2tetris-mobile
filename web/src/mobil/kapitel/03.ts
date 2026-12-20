import { msg } from "@lingui/core/macro";
import type { KapitelManifest } from "./typen";

export const kapitel03: KapitelManifest = {
  nummer: 3,
  titel: msg`Sequential logic`,
  werkzeug: "hdl",
  grundstein: "DFF",
  grundsteinInfo: {
    einleitung: msg({
      message:
        "`DFF` is the one memory part you are given. Everything in this course that keeps a value between cycles is made from it.",
    }),
    fakten: [
      msg`The name is short for “data flip-flop”. Its output is always the input of the previous cycle.`,
      msg({
        message:
          "A flip-flop keeps its state between clock cycles. *Chips* without that ability are called combinational, and their output depends only on the inputs now.",
      }),
      msg({
        message:
          "`DFF` is the only memory part in this course that is not built from other parts.",
      }),
    ],
  },
  gruppen: [
    {
      titel: msg`Bit and register`,
      chips: ["Bit", "Register"],
    },
    {
      titel: msg`Random-access memory`,
      chips: ["RAM8", "RAM64", "RAM512", "RAM4K", "RAM16K"],
    },
    {
      titel: msg`Counter`,
      chips: ["PC"],
    },
  ],
  anschluesse: {
    Bit: { ein: [1, 1], aus: [1] },
    Register: { ein: [16, 1], aus: [16] },
    RAM8: { ein: [16, 1, 3], aus: [16] },
    RAM64: { ein: [16, 1, 6], aus: [16] },
    RAM512: { ein: [16, 1, 9], aus: [16] },
    RAM4K: { ein: [16, 1, 12], aus: [16] },
    RAM16K: { ein: [16, 1, 14], aus: [16] },
    PC: { ein: [16, 1, 1, 1], aus: [16] },
  },
  blattReiter: {
    Bit: ["auftrag", "test", "pins"],
    Register: ["auftrag", "test", "pins", "geraete"],
    RAM8: ["auftrag", "test", "pins", "geraete"],
    RAM64: ["auftrag", "test", "pins", "geraete"],
    RAM512: ["auftrag", "test", "pins", "geraete"],
    RAM4K: ["auftrag", "test", "pins", "geraete"],
    RAM16K: ["auftrag", "test", "pins", "geraete"],
    PC: ["auftrag", "test", "pins", "geraete"],
  },
  auftrag: {
    DFF: msg({
      message: "`out` is `in` from the previous cycle: `out(t+1) = in(t)`.",
    }),
    Bit: msg({
      message:
        "If `load` is `1`, `out` takes the value of `in`. Otherwise `out` keeps its value. It remembers one bit.",
    }),
    Register: msg({
      message:
        "If `load` is `1`, `out` takes the value of `in`. Otherwise `out` keeps its value. 16 bits wide.",
    }),
    RAM8: msg({
      message:
        "Eight 16-bit words. If `load` is `1`, the word chosen by the 3-bit `address` takes the value of `in`. `out` always shows the chosen word.",
    }),
    RAM64: msg({
      message:
        "Sixty-four 16-bit words. If `load` is `1`, the word chosen by the 6-bit `address` takes the value of `in`. `out` always shows the chosen word.",
    }),
    RAM512: msg({
      message:
        "Five hundred and twelve 16-bit words. If `load` is `1`, the word chosen by the 9-bit `address` takes the value of `in`. `out` always shows the chosen word.",
    }),
    RAM4K: msg({
      message:
        "Four thousand ninety-six 16-bit words. If `load` is `1`, the word chosen by the 12-bit `address` takes the value of `in`. `out` always shows the chosen word.",
    }),
    RAM16K: msg({
      message:
        "Sixteen thousand three hundred eighty-four 16-bit words. If `load` is `1`, the word chosen by the 14-bit `address` takes the value of `in`. `out` always shows the chosen word.",
    }),
    PC: msg({
      message:
        "A 16-bit counter. If `reset` is `1`, `out` becomes `0`. Otherwise, if `load` is `1`, `out` takes the value of `in`. Otherwise, if `inc` is `1`, `out` goes up by 1. Otherwise `out` keeps its value. Set at most one of the three control bits at a time.",
    }),
  },
  // Aus CHIP_USES in shell/celebration.tsx abgeleitet: nur die späteren
  // Kapitel, nie die Chips, in denen ein Chip steckt (Lernschutz).
  wiederIn: {
    RAM16K: [5],
    PC: [5],
  },
};
