import { isErr, Ok } from "@davidsouther/jiffies/result.ts";
import { CHIP_PROJECTS } from "@nand2tetris/projects/base.js";
import { getBuiltinChip } from "@nand2tetris/simulator/chip/builtins/index.js";
import type { Pins } from "@nand2tetris/simulator/chip/chip.js";
import { describe, expect, it } from "vitest";
import { kapitel01 } from "./01";
import { KAPITEL_MANIFESTE } from "./index";
import type { KapitelManifest } from "./typen";
import { WERKZEUG_BILDSCHIRM } from "./werkzeuge";

const chipsKapitel01 = kapitel01.gruppen.flatMap((gruppe) => gruppe.chips);

describe("Kapitel-Manifest", () => {
  it("Kapitel 1 hat dieselben Chips wie CHIP_PROJECTS in derselben Reihenfolge", () => {
    expect(chipsKapitel01).toEqual(CHIP_PROJECTS["01"]);
  });

  it("jeder Chip von Kapitel 1 hat einen Auftrag", () => {
    for (const chip of chipsKapitel01) {
      expect(kapitel01.auftrag[chip], chip).toBeDefined();
    }
  });

  it("die Anschlüsse stimmen mit den eingebauten Chips überein", async () => {
    for (const chip of chipsKapitel01) {
      const ergebnis = await getBuiltinChip(chip);
      if (isErr(ergebnis)) throw new Error(chip);
      const breiten = (pins: Pins) =>
        [...pins.entries()].map(({ width }) => width);
      const { ins, outs } = Ok(ergebnis);
      expect(kapitel01.anschluesse?.[chip], chip).toEqual({
        ein: breiten(ins),
        aus: breiten(outs),
      });
    }
  });

  it("wiederIn nennt nur Kapitel nach Kapitel 1 und nur für Chips aus Kapitel 1", () => {
    for (const [chip, kapitel] of Object.entries(kapitel01.wiederIn)) {
      expect(chipsKapitel01, chip).toContain(chip);
      for (const nummer of kapitel) {
        expect(Number.isInteger(nummer), `${chip}: ${nummer}`).toBe(true);
        expect(nummer, `${chip}`).toBeGreaterThan(1);
        expect(nummer, `${chip}`).toBeLessThanOrEqual(12);
      }
    }
  });

  it("Texte sind msg-Deskriptoren", () => {
    const deskriptoren = [
      kapitel01.titel,
      ...kapitel01.gruppen.map((gruppe) => gruppe.titel),
      ...Object.values(kapitel01.auftrag),
    ];
    for (const deskriptor of deskriptoren) {
      expect(deskriptor).toHaveProperty("id");
    }
  });

  it("die Liste enthält die Kapitel 1 bis 12 in Reihenfolge", () => {
    expect(KAPITEL_MANIFESTE.map((kapitel) => kapitel.nummer)).toEqual(
      Array.from({ length: 12 }, (_, i) => i + 1),
    );
  });

  it("jedes Kapitel hat ein bekanntes Werkzeug mit Bildschirm", () => {
    for (const kapitel of KAPITEL_MANIFESTE) {
      expect(
        WERKZEUG_BILDSCHIRM[kapitel.werkzeug],
        `${kapitel.nummer}`,
      ).toBeDefined();
    }
  });

  it("Kapitel ohne Gestaltung haben leere Gruppen", () => {
    const ohneGestaltung: KapitelManifest[] = KAPITEL_MANIFESTE.filter(
      (kapitel) => kapitel.nummer > 1,
    );
    for (const kapitel of ohneGestaltung) {
      expect(kapitel.gruppen, `${kapitel.nummer}`).toEqual([]);
    }
  });
});
