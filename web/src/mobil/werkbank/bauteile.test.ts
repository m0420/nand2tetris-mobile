import {
  FileSystem,
  ObjectFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { unwrap } from "@davidsouther/jiffies/result.ts";
import { parse } from "@nand2tetris/simulator/chip/builder.js";
import { describe, expect, it } from "vitest";
import { bauteileVon, stelleImText } from "./bauteile";

// Erfundene Chips, keine Kurs-Lösung. Das zweite Bauteil speist das erste:
// Nach Datenfluss stünde es vorn, im Text steht es hinten.
const HDL = `CHIP Probe {
    IN a, b;
    OUT out;

    PARTS:
    Paar(in=w, out=x);
    And(a=a, b=b, out=w);
    DFF(in=x, out=out);
}`;

const PAAR = `CHIP Paar {
    IN in;
    OUT out;

    PARTS:
    Not(in=in, out=out);
}`;

async function baue() {
  const fs = new FileSystem(new ObjectFileSystemAdapter({ "Paar.hdl": PAAR }));
  return unwrap(await parse(HDL, ".", "Probe", fs));
}

describe("bauteile", () => {
  it("nennt sie in Textreihenfolge, mit Herkunft und Takt", async () => {
    const chip = await baue();
    const text = ["Paar", "And", "DFF"];
    expect(chip.parts.map((teil) => teil.name)).not.toEqual(text);
    expect(
      bauteileVon(chip).map(({ name, eingebaut, getaktet }) => ({
        name,
        eingebaut,
        getaktet,
      })),
    ).toEqual([
      { name: "Paar", eingebaut: false, getaktet: false },
      { name: "And", eingebaut: true, getaktet: false },
      { name: "DFF", eingebaut: true, getaktet: true },
    ]);
  });

  it("liest die Werte an den Pins eines Bauteils", async () => {
    const chip = await baue();
    chip.in("a").busVoltage = 1;
    chip.in("b").busVoltage = 1;
    chip.eval();
    const und = bauteileVon(chip)[1];
    expect(und.eingaenge.map((p) => [p.name, p.wert])).toEqual([
      ["a", 1],
      ["b", 1],
    ]);
    expect(und.ausgaenge).toEqual([{ name: "out", breite: 1, wert: 1 }]);
  });

  it("findet die Zeile eines Bauteils im Text", () => {
    const stelle = stelleImText(HDL, 1);
    expect(stelle && HDL.slice(stelle.start, stelle.end)).toBe(
      "And(a=a, b=b, out=w);",
    );
    expect(stelleImText("CHIP kaputt {", 0)).toBeUndefined();
  });
});
