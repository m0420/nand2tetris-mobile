import { isErr, Ok } from "@davidsouther/jiffies/result.ts";
import type { MessageDescriptor } from "@lingui/core";
import {
  BUILTIN_CHIP_PROJECTS,
  CHIP_ORDER,
  CHIP_PROJECTS,
} from "@nand2tetris/projects/base.js";
import * as project02 from "@nand2tetris/projects/project_02/index.js";
import * as project03 from "@nand2tetris/projects/project_03/index.js";
import * as project05 from "@nand2tetris/projects/project_05/index.js";
import { getBuiltinChip } from "@nand2tetris/simulator/chip/builtins/index.js";
import type { Pins } from "@nand2tetris/simulator/chip/chip.js";
import { HDL } from "@nand2tetris/simulator/languages/hdl.js";
import { describe, expect, it } from "vitest";
import { kapitel01 } from "./01";
import { kapitel02 } from "./02";
import { kapitel03 } from "./03";
import { kapitel05 } from "./05";
import { KAPITEL_MANIFESTE } from "./index";
import type { KapitelManifest } from "./typen";
import { WERKZEUG_BILDSCHIRM } from "./werkzeuge";

const chipsKapitel01 = kapitel01.gruppen.flatMap((gruppe) => gruppe.chips);

/** Die Kapitel, die Aufträge, Anschlüsse und Reiter haben. */
const GESTALTET: KapitelManifest[] = [kapitel02, kapitel03, kapitel05];

/** Die Chips der Kapitel, in Gruppenreihenfolge. */
const chipsVon = (kapitel: KapitelManifest) =>
  kapitel.gruppen.flatMap((gruppe) => gruppe.chips);

/** Alle Chipnamen der Projektlisten. Der Lernschutz prüft Texte gegen sie. */
const ALLE_CHIP_NAMEN = [
  ...Object.values(CHIP_PROJECTS).flat(),
  ...Object.values(CHIP_ORDER).flatMap((liste) => liste ?? []),
  ...Object.values(BUILTIN_CHIP_PROJECTS).flat(),
];

/** Die HDL-Vorlagen. Eingebaute Chips stehen in `BUILTIN_CHIPS`, ohne `.hdl`. */
const VORLAGEN: Record<string, string> = {
  ...project02.CHIPS,
  ...project03.CHIPS,
  ...project03.BUILTIN_CHIPS,
  ...project05.CHIPS,
  ...project05.BUILTIN_CHIPS,
};

/** Die Breiten der Pins, wie sie im Vorlagen-HDL stehen. */
function vorlageBreiten(chip: string) {
  const hdl = VORLAGEN[`${chip}.hdl`] ?? VORLAGEN[chip];
  if (hdl === undefined) throw new Error(`Keine Vorlage für ${chip}`);
  const ergebnis = HDL.parse(hdl);
  if (isErr(ergebnis)) throw new Error(`HDL von ${chip} ist nicht lesbar`);
  const { ins, outs } = Ok(ergebnis);
  return {
    ein: ins.map(({ width }) => width),
    aus: outs.map(({ width }) => width),
  };
}

/** Die Chip-Namen, die ein Text nennt, außer dem eigenen. */
function fremdeNamen(text: string, eigen: string): string[] {
  return ALLE_CHIP_NAMEN.filter(
    (name) => name !== eigen && new RegExp(`\\b${name}\\b`).test(text),
  );
}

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
      (kapitel) => ![1, 2, 3, 5].includes(kapitel.nummer),
    );
    for (const kapitel of ohneGestaltung) {
      expect(kapitel.gruppen, `${kapitel.nummer}`).toEqual([]);
    }
  });

  it("Kapitel 2, 3 und 5 haben die Chips aus CHIP_PROJECTS, Kapitel 5 die aus CHIP_ORDER, in derselben Reihenfolge", () => {
    expect(chipsVon(kapitel02)).toEqual(CHIP_PROJECTS["02"]);
    expect(chipsVon(kapitel03)).toEqual(CHIP_PROJECTS["03"]);
    expect(chipsVon(kapitel05)).toEqual(CHIP_ORDER["05"]);
  });

  it("jeder Chip von Kapitel 2, 3 und 5 steht genau einmal, mit Auftrag und Anschlüssen aus dem Vorlagen-HDL", () => {
    for (const kapitel of GESTALTET) {
      const chips = chipsVon(kapitel);
      expect(new Set(chips).size, `${kapitel.nummer}`).toBe(chips.length);
      for (const chip of chips) {
        expect(kapitel.auftrag[chip], chip).toBeDefined();
        expect(kapitel.anschluesse?.[chip], chip).toEqual(vorlageBreiten(chip));
      }
    }
  });

  it("Lernschutz: kein Auftrag und kein Grundstein-Text nennt einen fremden Chip", () => {
    for (const kapitel of GESTALTET) {
      for (const [chip, auftrag] of Object.entries(kapitel.auftrag)) {
        expect(fremdeNamen(textVon(auftrag), chip), `Auftrag ${chip}`).toEqual(
          [],
        );
      }
    }
    const { grundstein, grundsteinInfo: info } = kapitel03;
    if (!grundstein || !info)
      throw new Error("Kapitel 3 hat keinen Grundstein");
    for (const text of [info.einleitung, ...info.fakten]) {
      expect(fremdeNamen(textVon(text), grundstein), grundstein).toEqual([]);
    }
  });

  it("Lernschutz: wiederIn nennt nur Kapitelnummern nach dem eigenen Kapitel", () => {
    for (const kapitel of GESTALTET) {
      for (const [chip, nummern] of Object.entries(kapitel.wiederIn)) {
        expect(chipsVon(kapitel), chip).toContain(chip);
        for (const nummer of nummern) {
          expect(Number.isInteger(nummer), `${chip}: ${nummer}`).toBe(true);
          expect(nummer, chip).toBeGreaterThan(kapitel.nummer);
          expect(nummer, chip).toBeLessThanOrEqual(12);
        }
      }
    }
  });

  it("jeder Chip mit Gruppe hat die Reiter Auftrag, Test und Pins", () => {
    for (const kapitel of [kapitel01, ...GESTALTET]) {
      for (const chip of chipsVon(kapitel)) {
        expect(kapitel.blattReiter[chip], chip).toEqual(
          expect.arrayContaining(["auftrag", "test", "pins"]),
        );
      }
    }
  });
});

/** Der Text eines Deskriptors, so wie er in der Quelle steht. */
function textVon(deskriptor: MessageDescriptor): string {
  if (deskriptor.message === undefined) {
    throw new Error("Der Lingui-Deskriptor trägt keinen Quelltext");
  }
  return deskriptor.message;
}
