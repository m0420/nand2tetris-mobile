import type { Run } from "@nand2tetris/components/stores/progress.store.js";
import { describe, expect, it } from "vitest";
import { isQuiet } from "../../shell/feedback";
import { type Gerechnet, testeAlle, type Zeile } from "./alle_testen_lauf";

const gruen = (): Gerechnet => ({
  bestanden: true,
  abweichend: [],
  run: { own: true },
});

describe("testeAlle", () => {
  it("meldet jeden Lauf wie einen einzelnen Testlauf, in der Reihenfolge der Chips", async () => {
    const gemeldet: [string, boolean, Run][] = [];
    const zeilen = await testeAlle({
      chips: ["Not", "And", "Or"],
      rechne: async (chip) =>
        chip === "And"
          ? { bestanden: false, abweichend: [2, 3], run: { own: true } }
          : gruen(),
      melde: async (chip, bestanden, run) => {
        gemeldet.push([chip, bestanden, run]);
      },
    });

    expect(gemeldet.map(([chip, bestanden]) => [chip, bestanden])).toEqual([
      ["Not", true],
      ["And", false],
      ["Or", true],
    ]);
    expect(zeilen).toEqual([
      { chip: "Not", art: "gruen" },
      { chip: "And", art: "rot", zeile: 3 },
      { chip: "Or", art: "gruen" },
    ]);
  });

  it("macht keinen Abschluss-Moment: Während der Läufe wird nichts gefeiert", async () => {
    const still: boolean[] = [];
    expect(isQuiet()).toBe(false);
    await testeAlle({
      chips: ["Not", "And"],
      rechne: async (chip) => gruen(),
      melde: async () => {
        still.push(isQuiet());
      },
    });
    expect(still).toEqual([true, true]);
    expect(isQuiet()).toBe(false);
  });

  it("macht bei einem Chip ohne Test oder mit Fehler weiter", async () => {
    const gemeldet: string[] = [];
    const zeilen = await testeAlle({
      chips: ["A", "B", "C"],
      rechne: async (chip) => {
        if (chip === "A") return undefined;
        if (chip === "B") throw new Error("Syntax error");
        return gruen();
      },
      melde: async (chip) => {
        gemeldet.push(chip);
      },
    });
    expect(gemeldet).toEqual(["C"]);
    expect(zeilen).toEqual<Zeile[]>([
      { chip: "A", art: "ohneTest" },
      { chip: "B", art: "fehler", text: "Syntax error" },
      { chip: "C", art: "gruen" },
    ]);
  });

  it("hört auf Abbruch und zählt den abgebrochenen Chip nicht", async () => {
    const abbruch = new AbortController();
    const gemeldet: string[] = [];
    const zeilen = await testeAlle({
      chips: ["A", "B", "C"],
      signal: abbruch.signal,
      rechne: async (chip) => {
        if (chip === "B") abbruch.abort();
        return gruen();
      },
      melde: async (chip) => {
        gemeldet.push(chip);
      },
    });
    expect(gemeldet).toEqual(["A"]);
    expect(zeilen.map((z) => z.chip)).toEqual(["A"]);
  });
});
