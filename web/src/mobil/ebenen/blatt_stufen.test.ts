import { describe, expect, it } from "vitest";
import { blattReducer, naechsteStufe, type Stufe } from "./blatt_stufen";

const hoehen: Record<Stufe, number> = { klein: 96, mittel: 390, gross: 790 };

describe("Blatt-Stufen", () => {
  it("folgt dem Finger und rastet bei der nächsten Höhe ein", () => {
    const zieht = blattReducer({ art: "klein" }, { art: "ziehen", dy: -200 });
    expect(zieht).toEqual({ art: "ziehend", von: "klein", dy: -200 });
    expect(blattReducer(zieht, { art: "loslassen", dy: -200, hoehen })).toEqual(
      { art: "mittel" },
    );
    expect(blattReducer(zieht, { art: "loslassen", dy: -600, hoehen })).toEqual(
      { art: "gross" },
    );
    expect(blattReducer(zieht, { art: "loslassen", dy: -50, hoehen })).toEqual({
      art: "klein",
    });
  });

  it("geht beim Wischen eine Stufe, ohne über die Enden hinaus", () => {
    const hoch = { art: "wischen", richtung: "hoch" } as const;
    const runter = { art: "wischen", richtung: "runter" } as const;
    expect(blattReducer({ art: "klein" }, hoch)).toEqual({ art: "mittel" });
    expect(blattReducer({ art: "gross" }, hoch)).toEqual({ art: "gross" });
    expect(blattReducer({ art: "klein" }, runter)).toEqual({ art: "klein" });
  });

  it("kehrt bei Abbruch zur Ausgangsstufe zurück", () => {
    expect(
      blattReducer(
        { art: "ziehend", von: "mittel", dy: 300 },
        { art: "abbruch" },
      ),
    ).toEqual({ art: "mittel" });
  });

  it("wechselt beim Antippen des Griffs reihum", () => {
    expect(
      ["klein", "mittel", "gross"].map((s) => naechsteStufe(s as Stufe)),
    ).toEqual(["mittel", "gross", "klein"]);
  });
});
