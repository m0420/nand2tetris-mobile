import { describe, expect, it } from "vitest";
import { FORMATE, formatiere, lies } from "./zahlen";

const BREITEN = [1, 2, 3, 8, 15, 16];

describe("zahlen", () => {
  it.each(BREITEN.flatMap((b) => FORMATE.map((f) => [b, f] as const)))(
    "Breite %i, %s: Lesen kehrt Schreiben um",
    (breite, format) => {
      const falsch: number[] = [];
      for (let x = 0; x < 2 ** breite; x++) {
        const gelesen = lies(formatiere(x, breite, format), breite, format);
        if (gelesen.art !== "wert" || gelesen.wert !== x) falsch.push(x);
      }
      expect(falsch).toEqual([]);
    },
  );

  it("zeigt 16 Bit im Dezimalen mit Vorzeichen, schmale Busse ohne", () => {
    expect(formatiere(0xffff, 16, "dez")).toBe("-1");
    expect(formatiere(0x8000, 16, "dez")).toBe("-32768");
    expect(formatiere(0x7fff, 16, "dez")).toBe("32767");
    expect(formatiere(7, 3, "dez")).toBe("7");
  });

  it("füllt Hex und Bin auf die Breite auf", () => {
    expect(formatiere(1, 16, "hex")).toBe("0x0001");
    expect(formatiere(5, 3, "hex")).toBe("0x5");
    expect(formatiere(5, 8, "bin")).toBe("00000101");
  });

  it("liest Hex ohne Vorsatz und in Kleinbuchstaben", () => {
    expect(lies("ffff", 16, "hex")).toEqual({ art: "wert", wert: 0xffff });
  });

  it.each([
    ["32768", 16, "dez", "zu-gross", "32767"],
    ["-32769", 16, "dez", "zu-klein", "-32768"],
    ["8", 3, "dez", "zu-gross", "7"],
    ["-1", 3, "dez", "zu-klein", "0"],
    ["10000", 16, "hex", "zu-gross", "0xFFFF"],
    ["2", 1, "dez", "zu-gross", "1"],
    ["1000", 3, "bin", "zu-gross", "111"],
  ] as const)("lehnt %s bei Breite %i (%s) ab", (text, b, f, art, grenze) => {
    expect(lies(text, b, f)).toEqual({ art, grenze });
  });

  it("hält Leeres und Unsinn nicht für eine Zahl", () => {
    expect(lies("", 16, "dez")).toEqual({ art: "leer" });
    expect(lies("-", 16, "dez")).toEqual({ art: "leer" });
    expect(lies("1F", 16, "dez")).toEqual({ art: "ungueltig" });
    expect(lies("2", 16, "bin")).toEqual({ art: "ungueltig" });
  });
});
