import { describe, expect, it } from "vitest";
import {
  type Lagen,
  naechsteStufe,
  type Stufe,
  stufeBei,
  zielStufe,
} from "./blatt_stufen";

const lagen: Lagen = { klein: 0, mittel: 260, gross: 560 };

describe("Blatt-Stufen", () => {
  it("nennt die Stufe, bei der das Blatt angekommen ist", () => {
    expect(stufeBei(0, lagen, "mittel")).toBe("klein");
    expect(stufeBei(258, lagen, "klein")).toBe("mittel");
    expect(stufeBei(560, lagen, "klein")).toBe("gross");
  });

  it("nennt keine, solange es unterwegs ist", () => {
    expect(stufeBei(130, lagen, "klein")).toBeUndefined();
    expect(stufeBei(500, lagen, "gross")).toBeUndefined();
  });

  it("bleibt groß, wenn der Inhalt rollt, und klein, wenn es federt", () => {
    expect(stufeBei(900, lagen, "gross")).toBe("gross");
    expect(stufeBei(-3, lagen, "klein")).toBe("klein");
  });

  it("geht ohne Schwung in die nähere Stufe", () => {
    expect([100, 140, 420].map((lage) => zielStufe(lage, lagen, 0.1))).toEqual([
      "klein",
      "mittel",
      "gross",
    ]);
  });

  it("geht mit Schwung eine Stufe weiter, ohne über die Enden hinaus", () => {
    expect(zielStufe(30, lagen, 1)).toBe("mittel");
    expect(zielStufe(300, lagen, 1)).toBe("gross");
    expect(zielStufe(540, lagen, -1)).toBe("mittel");
    expect(zielStufe(-10, lagen, -1)).toBe("klein");
  });

  it("wechselt nicht, wenn Stufen zusammenfallen", () => {
    const eng: Lagen = { klein: 0, mittel: 0, gross: 200 };
    expect(stufeBei(0, eng, "mittel")).toBe("mittel");
    expect(stufeBei(0, eng, "klein")).toBe("klein");
  });

  it("wechselt beim Antippen des Griffs reihum", () => {
    expect(
      ["klein", "mittel", "gross"].map((s) => naechsteStufe(s as Stufe)),
    ).toEqual(["mittel", "gross", "klein"]);
  });
});
