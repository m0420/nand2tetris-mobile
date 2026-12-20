import { msg } from "@lingui/core/macro";
import type { KapitelManifest } from "./typen";

export const kapitel01: KapitelManifest = {
  nummer: 1,
  titel: msg`Boolean logic`,
  werkzeug: "hdl",
  grundstein: "Nand",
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
  blattReiter: ["auftrag", "test", "pins"],
  auftrag: {
    Nand: msg`out is 0 only when both a and b are 1. Otherwise out is 1.`,
    Not: msg`out is the opposite of in.`,
    And: msg`out is 1 only when a and b are both 1.`,
    Or: msg`out is 1 when a or b is 1, or both.`,
    Xor: msg`out is 1 when a and b differ, and 0 when they are equal.`,
    Mux: msg`out is a when sel is 0, and b when sel is 1.`,
    DMux: msg`When sel is 0, in goes to a and b is 0. When sel is 1, in goes to b and a is 0.`,
    Not16: msg`out is each bit of in, inverted. 16 bits wide.`,
    And16: msg`out is the bitwise And of a and b. 16 bits wide.`,
    Or16: msg`out is the bitwise Or of a and b. 16 bits wide.`,
    Mux16: msg`out is a when sel is 0, and b when sel is 1. 16 bits wide.`,
    Or8Way: msg`out is 1 when at least one of the 8 input bits is 1.`,
    Mux4Way16: msg`out is a, b, c or d, chosen by the 2-bit sel. 16 bits wide.`,
    Mux8Way16: msg`out is one of a to h, chosen by the 3-bit sel. 16 bits wide.`,
    DMux4Way: msg`in goes to the output a, b, c or d chosen by the 2-bit sel. The other outputs are 0.`,
    DMux8Way: msg`in goes to the output a to h chosen by the 3-bit sel. The other outputs are 0.`,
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
