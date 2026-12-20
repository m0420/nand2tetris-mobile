import { unwrap } from "@davidsouther/jiffies/result.ts";
import { CHIPS } from "@nand2tetris/projects/project_03/index.js";
import { describe, expect, it } from "vitest";
import { getBuiltinChip } from "../chip/builtins/index.js";
import { Clock } from "../chip/clock.js";
import { TST } from "../languages/tst.js";
import { ChipTest } from "./chiptst.js";

async function bitTest() {
  const chip = unwrap(await getBuiltinChip("Bit"));
  Clock.get().reset();
  return unwrap(
    ChipTest.from(unwrap(TST.parse(CHIPS["Bit.tst"] as string))),
  ).with(chip);
}

/** Lässt das Skript zu Ende laufen und merkt sich jeden Halt. */
async function halts(test: ChipTest) {
  const found: { time: string; out: number }[] = [];
  let done = false;
  while (!done) {
    done = await test.step();
    if (test.halt) {
      found.push({
        time: `${test.getVar("time")}`,
        out: Number(test.getVar("out")),
      });
    }
  }
  return found;
}

describe("haltepunkt", () => {
  it("hält bei time = 3 genau einmal", async () => {
    const test = await bitTest();
    test.addBreakpoint("time", 3);

    const found = await halts(test);

    expect(found.map((halt) => halt.time)).toEqual(["3"]);
  });

  it("läuft nach dem Halt weiter und liefert dieselbe Ausgabe", async () => {
    const plain = await bitTest();
    await halts(plain);
    const expected = plain.log();

    const test = await bitTest();
    test.addBreakpoint("time", 3);
    await halts(test);

    expect(test.log()).toBe(expected);
  });

  it("greift wieder, sobald sich der Wert geändert hat", async () => {
    const test = await bitTest();
    test.addBreakpoint("out", 1);

    const found = await halts(test);

    // Jedes Mal, wenn out von 0 auf 1 geht, nicht solange es 1 bleibt.
    const log = test.log().trim().split("\n").slice(1);
    const values = log.map((line) => line.split("|")[4]?.trim());
    const risen = values.filter(
      (value, i) => value === "1" && values[i - 1] !== "1",
    ).length;
    expect(risen).toBeGreaterThan(1);
    expect(found).toHaveLength(risen);
  });

  it("clearBreakpoints entfernt alle", async () => {
    const test = await bitTest();
    test.addBreakpoint("time", 3);
    test.addBreakpoint("out", 1);
    test.clearBreakpoints();

    expect(await halts(test)).toEqual([]);
  });

  it("liest eine Speicherzelle als name[n] und -1 wie 0xffff", async () => {
    const chip = unwrap(await getBuiltinChip("RAM8"));
    const test = new ChipTest().with(chip);
    test.addBreakpoint("RAM8[3]", -1);
    test.setVar("RAM8", 0xffff, 3);
    test.addInstruction({
      do: async () => undefined,
      *steps() {
        yield this;
      },
    });
    test.reset();

    await test.step();

    expect(test.halt).toEqual({ variable: "RAM8[3]", value: -1 });
  });
});
