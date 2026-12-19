import { describe, expect, it } from "vitest";
import { chipSpec, parseSpec } from "./spec";

describe("chipSpec", () => {
  it("liefert Beschreibung und Pins aus der Vorlage für Not", () => {
    expect(chipSpec("Not")).toEqual({
      chip: "Not",
      description: "Not gate:\nif (in) out = 0, else out = 1",
      inputs: [{ name: "in", width: 1 }],
      outputs: [{ name: "out", width: 1 }],
    });
  });

  it("liest Bitbreiten für Mux16", () => {
    const spec = chipSpec("Mux16");
    expect(spec?.description).toContain("16-bit multiplexor");
    expect(spec?.inputs).toEqual([
      { name: "a", width: 16 },
      { name: "b", width: 16 },
      { name: "sel", width: 1 },
    ]);
    expect(spec?.outputs).toEqual([{ name: "out", width: 16 }]);
  });

  it("liest die mehrzeilige Schnittstelle von CPU mit Kommentaren", () => {
    const spec = chipSpec("CPU");
    expect(
      spec?.description.startsWith("The Hack Central Processing unit (CPU)."),
    ).toBe(true);
    expect(spec?.inputs).toEqual([
      { name: "inM", width: 16 },
      { name: "instruction", width: 16 },
      { name: "reset", width: 1 },
    ]);
    expect(spec?.outputs).toEqual([
      { name: "outM", width: 16 },
      { name: "writeM", width: 1 },
      { name: "addressM", width: 15 },
      { name: "pc", width: 15 },
    ]);
  });

  it("nimmt nie Zeilen aus dem PARTS-Teil auf", () => {
    for (const chip of ["Not", "Mux16", "CPU"]) {
      const text = JSON.stringify(chipSpec(chip));
      expect(text).not.toContain("PARTS");
      expect(text).not.toContain("Replace this comment");
    }
  });

  it("liefert undefined für einen Chip ohne Vorlage", () => {
    expect(chipSpec("GibtEsNicht")).toBeUndefined();
  });
});

describe("parseSpec", () => {
  const withSolution = `// File name: Demo.hdl
/**
 * Demo chip:
 * out = in
 */
CHIP Demo {
    IN in,   // IN kommt im Kommentar vor
         ignored[4]; /* OUT auch hier */
    OUT out;

    PARTS:
    Not(in=in, out=out);
    // IN fake;
}`;

  it("ignoriert alles ab PARTS und Kommentare im Kopf", () => {
    const spec = parseSpec("Demo", withSolution);
    expect(spec.description).toBe("Demo chip:\nout = in");
    expect(spec.inputs).toEqual([
      { name: "in", width: 1 },
      { name: "ignored", width: 4 },
    ]);
    expect(spec.outputs).toEqual([{ name: "out", width: 1 }]);
    expect(JSON.stringify(spec)).not.toContain("Not(");
  });
});
