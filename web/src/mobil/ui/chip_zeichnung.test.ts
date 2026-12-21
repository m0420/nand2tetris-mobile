import { describe, expect, it } from "vitest";
import { touch } from "../theme/touch";
import { type ChipPin, chipZeichnung, passeEin } from "./chip_zeichnung";

const bit = (name: string, wert = 0): ChipPin => ({ name, breite: 1, wert });

describe("chipZeichnung", () => {
  const nand = chipZeichnung("Nand", [bit("a", 1), bit("b", 1)], [bit("out")]);
  const { zeichnung } = nand;
  const [baustein] = zeichnung.bausteine;

  it("zeichnet einen Baustein mit den Eingängen links und dem Ausgang rechts", () => {
    expect(zeichnung.bausteine).toHaveLength(1);
    expect(baustein.pins.map((p) => [p.name, p.seite])).toEqual([
      ["a", "links"],
      ["b", "links"],
      ["out", "rechts"],
    ]);
    expect(zeichnung.anschluesse.map((a) => [a.art, a.pin.name])).toEqual([
      ["eingang", "a"],
      ["eingang", "b"],
      ["ausgang", "out"],
    ]);
    const { x, breite } = baustein;
    for (const p of baustein.pins) {
      expect(p.x).toBe(p.seite === "links" ? x : x + breite);
    }
    // Der Ausgang liegt mittig zwischen den Eingängen.
    const [a, b, out] = baustein.pins;
    expect(out.y).toBe((a.y + b.y) / 2);
  });

  it("verbindet jeden Anschluss mit seinem Pin, und keine Leitung ragt in den Baustein", () => {
    const { x, y, breite, hoehe } = baustein;
    const innen = (px: number, py: number) =>
      px > x && px < x + breite && py > y && py < y + hoehe;
    // Je Anschluss ein Stummel; mehr Leitungen gibt es nicht.
    const stummel = zeichnung.anschluesse.map((a) => ({
      von: a.pin,
      bis: {
        x: a.pin.x + (a.art === "eingang" ? -1 : 1) * touch["io-stub"],
        y: a.pin.y,
      },
    }));
    expect(zeichnung.segmente).toHaveLength(0);
    expect(stummel).toHaveLength(3);
    for (const { von, bis } of stummel) {
      expect(innen(von.x, von.y)).toBe(false);
      expect(innen(bis.x, bis.y)).toBe(false);
      expect(innen((von.x + bis.x) / 2, (von.y + bis.y) / 2)).toBe(false);
    }
    // Jeder Anschluss liegt auf dem Pin des Bausteins: ein Punkt, nicht zwei.
    for (const a of zeichnung.anschluesse) {
      const pin = baustein.pins.find((p) => p.name === a.pin.name);
      expect(pin?.netz).toBe(a.pin.netz);
      expect(pin?.x).toBe(a.pin.x);
      expect(pin?.y).toBe(a.pin.y);
    }
  });

  it("zeigt die Werte und lässt das Signal von links nach rechts laufen", () => {
    expect(nand.netze).toEqual([
      { wert: 1, bus: false, tiefe: 0 },
      { wert: 1, bus: false, tiefe: 0 },
      { wert: 0, bus: false, tiefe: 1 },
    ]);
    expect(nand.ausgaenge.get("out")).toBe(0);
    expect(zeichnung.farben).toHaveLength(3);
  });

  it("zeichnet einen Chip mit einem Eingang und einem Ausgang", () => {
    const dff = chipZeichnung("DFF", [bit("in", 1)], [bit("out")]);
    const [b] = dff.zeichnung.bausteine;
    // Beide Pins liegen auf einer Höhe, unter dem Namen des Bausteins.
    const [ein, aus] = b.pins;
    expect(ein.y).toBe(aus.y);
    expect(ein.y).toBeGreaterThan(b.y);
    expect(ein.y).toBeLessThan(b.y + b.hoehe);
    expect(b.hoehe).toBeLessThan(baustein.hoehe);
  });

  it("zeigt einen Bus ohne Wert", () => {
    const bus = chipZeichnung("Probe", [{ name: "x", breite: 4, wert: 5 }], []);
    expect(bus.netze[0]).toEqual({ wert: null, bus: true, tiefe: 0 });
  });
});

describe("passeEin", () => {
  const { zeichnung } = chipZeichnung(
    "Nand",
    [bit("a"), bit("b")],
    [bit("out")],
  );
  const kaesten = [...zeichnung.bausteine, ...zeichnung.anschluesse];
  const rechts = Math.max(...kaesten.map((k) => k.x + k.breite));
  const unten = Math.max(...kaesten.map((k) => k.y + k.hoehe));

  it("zeigt das ganze Symbol, wo es in 100 % passt, und zentriert es", () => {
    const sicht = passeEin(zeichnung, { breite: 400, hoehe: 200 });
    expect(sicht.zoom).toBe(1);
    expect(sicht.x).toBeGreaterThan(0);
    expect(rechts + sicht.x).toBeLessThanOrEqual(400);
    expect(unten + sicht.y).toBeLessThanOrEqual(200);
  });

  it("verkleinert es, wo es breiter ist, aber nicht unter 50 %", () => {
    const eng = passeEin(zeichnung, { breite: 240, hoehe: 200 });
    expect(eng.zoom).toBeLessThan(1);
    expect((rechts + 0) * eng.zoom + eng.x).toBeLessThanOrEqual(240);
    expect(passeEin(zeichnung, { breite: 40, hoehe: 40 }).zoom).toBe(
      touch["zoom-min"],
    );
  });
});
