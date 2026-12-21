import { isErr, Ok } from "@davidsouther/jiffies/result.ts";
import { parse } from "@nand2tetris/simulator/chip/builder.js";
import { describe, expect, it } from "vitest";
import { KAPITEL_MANIFESTE } from "../kapitel";
import { kapitel01 } from "./kapitel01";
import type { Bit, Funktion } from "./typen";
import { EINHEITEN } from "./verzeichnis";

const karten = Object.values(kapitel01).flatMap((lektion) => lektion.karten);
const code = karten.flatMap((k) => (k.art === "code" ? [k] : []));

/** Alle Belegungen der Eingänge, in Tabellenreihenfolge. */
const belegungen = (anzahl: number): Bit[][] =>
  Array.from({ length: 2 ** anzahl }, (_, zahl) =>
    Array.from(
      { length: anzahl },
      (_, i) => ((zahl >> (anzahl - 1 - i)) & 1) as Bit,
    ),
  );

/** Vertauscht die Zeilen unter `PARTS:`. */
function vertausche(hdl: string): string {
  const zeilen = hdl.split("\n");
  const von = zeilen.findIndex((zeile) => zeile.includes("PARTS:")) + 1;
  const teile = zeilen.slice(von, -1).reverse();
  return [...zeilen.slice(0, von), ...teile, zeilen.at(-1)].join("\n");
}

async function stimmtUeberein(hdl: string, funktion: Funktion) {
  const ergebnis = await parse(hdl);
  if (isErr(ergebnis)) throw new Error(`Baut nicht: ${hdl}`);
  const chip = Ok(ergebnis);
  expect([...chip.ins.entries()].map((pin) => pin.name)).toEqual(funktion.ein);
  expect([...chip.outs.entries()].map((pin) => pin.name)).toEqual([
    funktion.aus,
  ]);
  for (const werte of belegungen(funktion.ein.length)) {
    funktion.ein.forEach((name, i) => {
      chip.in(name).busVoltage = werte[i];
    });
    chip.eval();
    expect(chip.out(funktion.aus).busVoltage, `${werte}`).toBe(
      funktion.rechne(werte),
    );
  }
}

describe("Lektionen Kapitel 1", () => {
  it("führt zu jeder Einheit des Verzeichnisses Karten und Fragen", () => {
    expect(Object.keys(kapitel01)).toEqual(EINHEITEN.map((e) => e.nummer));
    expect(
      Object.values(kapitel01).map(({ karten, fragen }) => [
        karten.length,
        fragen.length,
      ]),
    ).toEqual([
      [4, 2],
      [7, 3],
      [7, 2],
    ]);
  });

  it("jede Frage hat eine gültige Antwort und verweist auf eine Karte", () => {
    for (const [nummer, { karten, fragen }] of Object.entries(kapitel01)) {
      for (const { antworten, richtig, karte } of fragen) {
        expect(antworten.length, nummer).toBeGreaterThan(1);
        expect(antworten[richtig], nummer).toBeDefined();
        expect(karten[karte - 1], `${nummer}: Karte ${karte}`).toBeDefined();
      }
    }
  });

  it("der HDL-Text rechnet wie die Funktion, auch mit vertauschten Zeilen", async () => {
    const mitSchaltern = code.flatMap(({ hdl, funktion }) =>
      funktion ? [{ hdl, funktion }] : [],
    );
    expect(mitSchaltern.length).toBeGreaterThan(0);
    for (const { hdl, funktion } of mitSchaltern) {
      expect(vertausche(hdl)).not.toBe(hdl);
      await stimmtUeberein(hdl, funktion);
      await stimmtUeberein(vertausche(hdl), funktion);
    }
  });

  it("die Hervorhebung trifft eine Zeile oder ein Wort des Textes", () => {
    for (const { hdl, zeile, wort } of code) {
      if (zeile !== undefined) expect(hdl.split("\n")[zeile - 1]).toBeDefined();
      if (wort !== undefined) expect(hdl).toMatch(new RegExp(`\\b${wort}\\b`));
    }
  });

  it("Lernschutz: kein CHIP-Name steht in einem Kapitel-Manifest", () => {
    const kursChips = KAPITEL_MANIFESTE.flatMap(({ grundstein, gruppen }) => [
      grundstein,
      ...gruppen.flatMap((gruppe) => gruppe.chips),
    ]);
    const beispiele = code.map(({ hdl }) => /\bCHIP\s+(\w+)/.exec(hdl)?.[1]);
    expect(beispiele.length).toBeGreaterThan(0);
    for (const name of beispiele) {
      expect(name).toBeDefined();
      expect(kursChips).not.toContain(name);
    }
  });
});
