import { REGISTRY } from "@nand2tetris/simulator/chip/builtins/index.js";
import type { Chip } from "@nand2tetris/simulator/chip/chip.js";
import { describe, expect, it } from "vitest";
import { findeGeraete, REIHENFOLGE } from "./finden";

const eingebaut = (name: string): Chip => {
  const chip = REGISTRY.get(name)?.();
  if (!chip) throw new Error(`${name} ist nicht eingebaut`);
  return chip;
};

const arten = (name: string) =>
  findeGeraete(eingebaut(name)).map((geraet) => geraet.art);

describe("findeGeraete", () => {
  it("Computer: Register, ALU, ROM, RAM, Bildschirm, Tastatur in dieser Reihenfolge", () => {
    expect(arten("Computer")).toEqual([
      "register",
      "register",
      "register",
      "alu",
      "rom",
      "ram",
      "bildschirm",
      "tastatur",
    ]);
    expect(
      findeGeraete(eingebaut("Computer"))
        .filter((geraet) => geraet.art === "register")
        .map((geraet) => geraet.name),
    ).toEqual(["A", "D", "PC"]);
  });

  it("Xor enthält kein Gerät", () => {
    expect(arten("Xor")).toEqual([]);
  });

  it("findet Geräte, die ein Chip nur enthält", () => {
    expect(arten("Memory")).toEqual(["ram", "bildschirm", "tastatur"]);
    expect(arten("CPU")).toEqual(["register", "register", "register", "alu"]);
  });

  it("jeder eingebaute Chip nennt die Geräte nur in der Reihenfolge der Karten", () => {
    for (const name of REGISTRY.keys()) {
      const rang = findeGeraete(eingebaut(name)).map((geraet) =>
        REIHENFOLGE.indexOf(geraet.art),
      );
      expect(rang, name).toEqual([...rang].sort((a, b) => a - b));
    }
  });

  it("gleiche Namen bekommen eine Nummer", () => {
    const chip = eingebaut("Memory");
    const ram = findeGeraete(chip).find((geraet) => geraet.art === "ram");
    expect(ram?.name).toBe("RAM16K");
    const doppelt = findeGeraete({
      parts: [eingebaut("Register"), eingebaut("Register")],
    } as Chip);
    expect(doppelt.map((geraet) => geraet.name)).toEqual([
      "Register 1",
      "Register 2",
    ]);
  });

  it("ein Register wird gelesen und gesetzt", () => {
    const pc = findeGeraete(eingebaut("PC"))[0];
    if (pc?.art !== "register") throw new Error("kein Register");
    pc.setze(0x1234);
    expect(pc.lies()).toBe(0x1234);
  });

  it("die ALU der CPU liest D, A und die Anweisung", () => {
    const cpu = eingebaut("CPU");
    const alu = findeGeraete(cpu).find((geraet) => geraet.art === "alu");
    if (alu?.art !== "alu") throw new Error("keine ALU");
    // D=D+A
    cpu.in("instruction").busVoltage = 0b1110000010010000;
    expect(alu.lies().op).toBe(0b000010);
  });

  it("der Speicher zeigt die Adresse des Chips", () => {
    const ram = findeGeraete(eingebaut("RAM8"))[0];
    if (ram?.art !== "ram") throw new Error("kein RAM");
    ram.speicher.set(5, 42);
    expect(ram.speicher.get(5)).toBe(42);
    expect(ram.adresse()).toBe(0);
  });
});
