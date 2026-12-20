// Welche Geräte ein Chip enthält (docs/aufgaben/h-hardware-simulator.md,
// „Geräte“): der Chip selbst und, rekursiv, seine Bauteile. Ein Gerät liest und
// schreibt den Zustand des Simulators, es kopiert ihn nicht.

import {
  CPU,
  Keyboard,
  ROM32K,
  Screen,
} from "@nand2tetris/simulator/chip/builtins/computer/computer.js";
import { ALU } from "@nand2tetris/simulator/chip/builtins/index.js";
import {
  PC,
  Register,
} from "@nand2tetris/simulator/chip/builtins/sequential/bit.js";
import { RAM } from "@nand2tetris/simulator/chip/builtins/sequential/ram.js";
import type { Chip } from "@nand2tetris/simulator/chip/chip.js";
import { decode } from "@nand2tetris/simulator/cpu/cpu.js";
import type { Memory } from "@nand2tetris/simulator/cpu/memory.js";

/** Die Werte der ALU im Moment des Lesens. */
export interface AluWerte {
  x: number;
  y: number;
  /** Die sechs Steuerbits als Zahl, `zx` ist das höchste. */
  op: number;
  out: number;
  zr: boolean;
  ng: boolean;
}

export type Geraet =
  | {
      art: "register";
      name: string;
      lies: () => number;
      setze: (wert: number) => void;
    }
  | { art: "alu"; name: string; lies: () => AluWerte }
  | {
      art: "rom" | "ram";
      name: string;
      speicher: Memory;
      /** Die Adresse, die der Chip gerade anliegen hat. */
      adresse: () => number;
    }
  | { art: "bildschirm"; name: string; speicher: Memory }
  | { art: "tastatur"; name: string; chip: Keyboard };

export type GeraeteArt = Geraet["art"];
export type SpeicherGeraet = Extract<Geraet, { art: "rom" | "ram" }>;

/** Die feste Reihenfolge im Reiter: Register, ALU, ROM, RAM, Bildschirm, Tastatur. */
export const REIHENFOLGE: readonly GeraeteArt[] = [
  "register",
  "alu",
  "rom",
  "ram",
  "bildschirm",
  "tastatur",
];

const maske = (wert: number) => wert & 0xffff;

function registerVon(chip: Register | PC, name: string): Geraet {
  return {
    art: "register",
    name,
    lies: () => maske(chip.bits),
    setze: (wert) => {
      chip.bits = maske(wert);
      // Der Ausgang zeigt den neuen Stand gleich, nicht erst nach dem Takt.
      chip.out().busVoltage = chip.bits;
    },
  };
}

function aluVon(chip: ALU): Geraet {
  return {
    art: "alu",
    name: "ALU",
    lies: () => ({
      x: maske(chip.in("x").busVoltage),
      y: maske(chip.in("y").busVoltage),
      op: chip.op(),
      out: maske(chip.out("out").busVoltage),
      zr: chip.out("zr").busVoltage === 1,
      ng: chip.out("ng").busVoltage === 1,
    }),
  };
}

function cpuVon(chip: CPU): Geraet[] {
  const zustand = () => chip.state;
  const register = (name: "A" | "D" | "PC"): Geraet => ({
    art: "register",
    name,
    lies: () => maske(zustand()[name]),
    setze: (wert) => {
      zustand()[name] = maske(wert);
    },
  });
  return [
    register("A"),
    register("D"),
    register("PC"),
    {
      art: "alu",
      name: "ALU",
      lies: () => {
        const { A, D, ALU: out } = zustand();
        const bits = decode(chip.in("instruction").busVoltage);
        const x = bits.am ? chip.in("inM").busVoltage : A;
        return {
          // `x` ist D, `y` ist A oder M, je nach Bit `a` der Anweisung.
          x: maske(D),
          y: maske(x),
          op: bits.op,
          out: maske(out ?? 0),
          zr: maske(out ?? 0) === 0,
          ng: maske(out ?? 0) > 0x7fff,
        };
      },
    },
  ];
}

/** Das Gerät, das dieser Chip selbst ist, ohne seine Bauteile. */
function eigene(chip: Chip): Geraet[] {
  if (chip instanceof ALU) return [aluVon(chip)];
  if (chip instanceof CPU) return cpuVon(chip);
  if (chip instanceof PC) return [registerVon(chip, "PC")];
  if (chip instanceof Register) {
    return [registerVon(chip, chip.name ?? "Register")];
  }
  if (chip instanceof Keyboard) {
    return [{ art: "tastatur", name: "Keyboard", chip }];
  }
  if (chip instanceof Screen) {
    return [{ art: "bildschirm", name: "Screen", speicher: chip.memory }];
  }
  if (chip instanceof ROM32K) {
    return [
      {
        art: "rom",
        name: "ROM32K",
        speicher: chip.memory,
        adresse: () => chip.address,
      },
    ];
  }
  if (chip instanceof RAM) {
    return [
      {
        art: "ram",
        name: chip.name ?? "RAM",
        speicher: chip.memory,
        adresse: () => chip.address,
      },
    ];
  }
  return [];
}

function sammle(chip: Chip, gesehen: Set<Chip>): Geraet[] {
  if (gesehen.has(chip)) return [];
  gesehen.add(chip);
  return [
    ...eigene(chip),
    ...chip.parts.flatMap((teil) => sammle(teil, gesehen)),
  ];
}

/**
 * Die Geräte des Chips in der festen Reihenfolge der Karten. Mehrere gleich
 * benannte tragen eine Nummer.
 */
export function findeGeraete(chip: Chip): Geraet[] {
  const alle = sammle(chip, new Set());
  const sortiert = REIHENFOLGE.flatMap((art) =>
    alle.filter((geraet) => geraet.art === art),
  );
  const anzahl = new Map<string, number>();
  for (const { name } of sortiert)
    anzahl.set(name, (anzahl.get(name) ?? 0) + 1);
  const gezaehlt = new Map<string, number>();
  return sortiert.map((geraet) => {
    if ((anzahl.get(geraet.name) ?? 0) < 2) return geraet;
    const nr = (gezaehlt.get(geraet.name) ?? 0) + 1;
    gezaehlt.set(geraet.name, nr);
    return { ...geraet, name: `${geraet.name} ${nr}` };
  });
}
