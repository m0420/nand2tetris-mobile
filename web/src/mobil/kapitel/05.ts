import { msg } from "@lingui/core/macro";
import type { KapitelManifest } from "./typen";

export const kapitel05: KapitelManifest = {
  nummer: 5,
  titel: msg`Computer architecture`,
  werkzeug: "hdl",
  anschluesse: {
    Memory: { ein: [16, 1, 15], aus: [16] },
    CPU: { ein: [16, 16, 1], aus: [16, 1, 15, 15] },
    Computer: { ein: [1], aus: [] },
    Screen: { ein: [16, 1, 13], aus: [16] },
    Keyboard: { ein: [], aus: [16] },
    DRegister: { ein: [16, 1], aus: [16] },
    ARegister: { ein: [16, 1], aus: [16] },
    ROM32K: { ein: [15], aus: [16] },
    RAM16K: { ein: [16, 1, 14], aus: [16] },
  },
  gruppen: [
    {
      titel: msg`Computer`,
      chips: ["Memory", "CPU", "Computer"],
    },
    {
      titel: msg`Input and output`,
      chips: ["Screen", "Keyboard"],
    },
    {
      titel: msg`Registers`,
      chips: ["DRegister", "ARegister"],
    },
    {
      titel: msg`Program and data storage`,
      chips: ["ROM32K", "RAM16K"],
    },
  ],
  blattReiter: {
    Memory: ["auftrag", "test", "pins"],
    CPU: ["auftrag", "test", "pins"],
    Computer: ["auftrag", "test", "pins"],
    Screen: ["auftrag", "test", "pins", "geraete"],
    Keyboard: ["auftrag", "test", "pins", "geraete"],
    DRegister: ["auftrag", "test", "pins", "geraete"],
    ARegister: ["auftrag", "test", "pins", "geraete"],
    ROM32K: ["auftrag", "test", "pins", "geraete"],
    RAM16K: ["auftrag", "test", "pins", "geraete"],
  },
  auftrag: {
    Memory: msg({
      message:
        "`out` is the word at `address`. If `load` is `1`, `in` is first written to that address. The addresses `0` to `16383` are the data memory, `16384` to `24575` the screen map, and `24576` the keyboard. Any address above `24576` gives `0`.",
    }),
    CPU: msg({
      message:
        "Runs one Hack instruction per cycle. An A-instruction sets the `A` register. A C-instruction computes its function and can write to the word at `addressM`. `outM` and `writeM` show a write at once. `addressM` and `pc` take effect in the next cycle. If `reset` is `1`, `pc` goes back to `0`.",
    }),
    Computer: msg({
      message:
        "The Hack computer: a processor, an instruction memory and a data memory, connected. While `reset` is `0`, the loaded program runs. Set `reset` to `1` and back to `0` to start the program from the beginning.",
    }),
    Screen: msg({
      message:
        "The screen map: 8192 words of 16 bits. If `load` is `1`, the word at `address` takes the value of `in`. Each row of the display is 32 consecutive words, and the pixel in row `r` and column `c` shows bit `c mod 16` of word `32 × r + c ÷ 16`.",
    }),
    Keyboard: msg({
      message:
        "`out` is the code of the key currently pressed, or `0` when no key is pressed.",
    }),
    DRegister: msg({
      message:
        "If `load` is `1`, `out` takes the value of `in`. Otherwise `out` keeps its value. 16 bits wide.",
    }),
    ARegister: msg({
      message:
        "If `load` is `1`, `out` takes the value of `in`. Otherwise `out` keeps its value. 16 bits wide.",
    }),
    ROM32K: msg({
      message:
        "Read-only storage of 32K words of 16 bits. `out` is the word at `address`. The program is loaded from a file.",
    }),
    RAM16K: msg({
      message:
        "Sixteen thousand three hundred eighty-four 16-bit words. If `load` is `1`, the word chosen by the 14-bit `address` takes the value of `in`. `out` always shows the chosen word.",
    }),
  },
  wiederIn: {},
};
