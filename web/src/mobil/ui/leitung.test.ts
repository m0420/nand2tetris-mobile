import { describe, expect, it } from "vitest";
import { touch } from "../theme/touch";
import { masse, ortsplan, pinHoehe, schiene, type TeilBild } from "./leitung";

const teil = (id: string, ein: string[], aus: string[]): TeilBild => {
  const pin = (text: string) => ({
    schluessel: `${id}:${text}`,
    text,
    belegt: false,
  });
  return { id, name: id, ein: ein.map(pin), aus: aus.map(pin) };
};

describe("Bausteine", () => {
  it("wächst mit langen Namen und mit der Systemschrift", () => {
    const kurz = masse(teil("Nand", ["a", "b"], ["out"]));
    expect(kurz.breite).toBeGreaterThanOrEqual(touch["part-width"]);
    const lang = teil("ALU", ["x[0..15]", "address[13]"], ["zr"]);
    expect(masse(lang).breite).toBeGreaterThan(kurz.breite);
    expect(masse(lang, 1.35).breite).toBeGreaterThan(masse(lang).breite);
  });

  it("stellt die kürzere Seite mittig", () => {
    const nand = teil("Nand", ["a", "b"], ["out"]);
    expect(pinHoehe(nand, 0, 1)).toBe(
      (pinHoehe(nand, 0, 2) + pinHoehe(nand, 1, 2)) / 2,
    );
  });
});

describe("Kacheln", () => {
  it("bleiben mindestens 44 pt hoch und rollen, wenn sie nicht passen", () => {
    for (const n of [1, 2, 8, 9, 12]) {
      for (const hoehe of [200, 480]) {
        const s = schiene(n, hoehe);
        expect(s.hoehe).toBeGreaterThanOrEqual(touch["target-min"]);
        const ende = s.oben + (n - 1) * s.schritt + s.hoehe - s.weg;
        expect(ende, `${n} auf ${hoehe}`).toBeLessThanOrEqual(hoehe);
        expect(s.oben).toBeGreaterThanOrEqual(0);
      }
    }
    expect(schiene(3, 480).weg).toBe(0);
    expect(schiene(9, 200).weg).toBeGreaterThan(0);
  });

  it("stehen am Rand, egal wohin man schiebt und wie weit man zoomt", () => {
    const szene = {
      teile: [teil("Nand", ["a"], ["out"])],
      ein: [{ schluessel: ":a", name: "a", breite: 1 }],
      aus: [{ schluessel: ":out", name: "out", breite: 1 }],
      faktor: 1,
    };
    const plan = (zoom: number, x: number) =>
      ortsplan(
        szene,
        {
          sicht: { zoom, x, y: 0 },
          lagen: { Nand: { x: 0, y: 0 } },
          roll: { ein: 0, aus: 0 },
        },
        { breite: 393, hoehe: 480 },
      );
    expect(plan(1, 0).orte.get(":a")).toEqual(plan(0.5, 300).orte.get(":a"));
    expect(plan(1, 0).orte.get("Nand:a")).not.toEqual(
      plan(0.5, 300).orte.get("Nand:a"),
    );
  });
});
