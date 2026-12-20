import { msg } from "@lingui/core/macro";
import type { KapitelManifest } from "./typen";

export const kapitel02: KapitelManifest = {
  nummer: 2,
  titel: msg`Boolean arithmetic`,
  werkzeug: "hdl",
  anschluesse: {
    HalfAdder: { ein: [1, 1], aus: [1, 1] },
    FullAdder: { ein: [1, 1, 1], aus: [1, 1] },
    Add16: { ein: [16, 16], aus: [16] },
    Inc16: { ein: [16], aus: [16] },
    ALU: { ein: [16, 16, 1, 1, 1, 1, 1, 1], aus: [16, 1, 1] },
  },
  gruppen: [
    {
      titel: msg`Adders`,
      chips: ["HalfAdder", "FullAdder"],
    },
    {
      titel: msg`16-bit`,
      chips: ["Add16", "Inc16"],
    },
    {
      titel: msg`Arithmetic logic unit`,
      chips: ["ALU"],
    },
  ],
  blattReiter: {
    HalfAdder: ["auftrag", "test", "pins"],
    FullAdder: ["auftrag", "test", "pins"],
    Add16: ["auftrag", "test", "pins"],
    Inc16: ["auftrag", "test", "pins"],
    ALU: ["auftrag", "test", "pins", "geraete"],
  },
  auftrag: {
    HalfAdder: msg({
      message:
        "`sum` is the right bit of `a + b`, and `carry` is the left bit of `a + b`.",
    }),
    FullAdder: msg({
      message:
        "`sum` is the right bit of `a + b + c`, and `carry` is the left bit of `a + b + c`.",
    }),
    Add16: msg({
      message:
        "`out` is `a + b` in two's complement. A carry out of the leftmost bit is ignored. 16 bits wide.",
    }),
    Inc16: msg({
      message: "`out` is `in + 1`. 16 bits wide.",
    }),
    ALU: msg({
      message:
        "`out` is one of the 18 functions listed in the specification, computed from the 16-bit inputs `x` and `y`. The six control bits `zx`, `nx`, `zy`, `ny`, `f` and `no` choose it. `zr` is `1` when `out` is `0`. `ng` is `1` when `out` is negative.",
    }),
  },
  // Aus CHIP_USES in shell/celebration.tsx abgeleitet: nur die späteren
  // Kapitel, nie die Chips, in denen ein Chip steckt (Lernschutz).
  wiederIn: {
    Inc16: [3],
    ALU: [5],
  },
};
