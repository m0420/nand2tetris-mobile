import { describe, expect, it } from "vitest";
import { gesetzt } from "./bildschirm";
import { zeichenVon } from "./tastatur";

describe("Bildschirm", () => {
  // Wort 0 ist die Zeile 0, Spalten 0 bis 15; das niederste Bit steht links.
  const speicher = new Map([
    [0, 0b1],
    [1, 0x8000],
    [32, 0b10],
  ]);
  const woerter = { get: (i: number) => speicher.get(i) ?? 0 };

  it("das niederste Bit eines Wortes ist der linkeste Punkt", () => {
    expect(gesetzt(woerter, 0, 0)).toBe(true);
    expect(gesetzt(woerter, 1, 0)).toBe(false);
  });

  it("32 Wörter sind eine Zeile, das höchste Bit der rechteste Punkt", () => {
    expect(gesetzt(woerter, 31, 0)).toBe(true);
    expect(gesetzt(woerter, 16, 0)).toBe(false);
    expect(gesetzt(woerter, 1, 1)).toBe(true);
  });
});

describe("Tastatur", () => {
  it("nennt das Zeichen zu einem Code", () => {
    expect(zeichenVon(75)).toBe("K");
    expect(zeichenVon(32)).toBe("␣");
    expect(zeichenVon(128)).toBe("↵");
    expect(zeichenVon(141)).toBe("F1");
    expect(zeichenVon(0)).toBe("");
  });
});
