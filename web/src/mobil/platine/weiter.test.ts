import { emptyProgress } from "@nand2tetris/components/stores/progress.store.js";
import { describe, expect, it } from "vitest";
import { weiter } from "./modell";

const CHIPS = ["Not", "And", "Or", "Xor"];
const gruen = { passed: true, runs: 1 };
const rot = { passed: false, runs: 1 };
const zuletzt = (file: string, project = "01") => ({ project, file, at: 1 });

describe("Weiter-Karte", () => {
  it("nennt ohne Fortschritt den ersten Chip", () => {
    expect(weiter(emptyProgress(), "01", CHIPS)).toBe("Not");
  });

  it("nennt die zuletzt geöffnete Datei, solange sie nicht grün ist", () => {
    const offen = { ...emptyProgress(), last: zuletzt("Or") };
    expect(weiter(offen, "01", CHIPS)).toBe("Or");
    expect(weiter({ ...offen, files: { "01/Or": rot } }, "01", CHIPS)).toBe(
      "Or",
    );
  });

  it("nennt sonst die erste, die nicht grün ist", () => {
    const fortschritt = {
      ...emptyProgress(),
      files: { "01/Not": gruen, "01/And": rot, "01/Or": gruen },
      last: zuletzt("Or"),
    };
    expect(weiter(fortschritt, "01", CHIPS)).toBe("And");
  });

  it("übergeht die zuletzt geöffnete Datei eines anderen Kapitels", () => {
    const fortschritt = { ...emptyProgress(), last: zuletzt("Xor", "02") };
    expect(weiter(fortschritt, "01", CHIPS)).toBe("Not");
    const fremd = { ...emptyProgress(), last: zuletzt("HalfAdder") };
    expect(weiter(fremd, "01", CHIPS)).toBe("Not");
  });

  it("nennt nichts, wenn alles grün ist", () => {
    const files = Object.fromEntries(CHIPS.map((c) => [`01/${c}`, gruen]));
    expect(weiter({ ...emptyProgress(), files }, "01", CHIPS)).toBeUndefined();
  });
});
