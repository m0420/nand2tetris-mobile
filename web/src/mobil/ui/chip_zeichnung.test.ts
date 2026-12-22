import { describe, expect, it } from "vitest";
import { chipZeichnung } from "./chip_zeichnung";
import { ortsplan } from "./leitung";
import { fuehre } from "./wege";

const pin = (name: string, wert = 0, breite = 1) => ({ name, wert, breite });
const FLAECHE = { breite: 340, hoehe: 176 };

describe("chipZeichnung", () => {
  const { szene, leitungen, stand } = chipZeichnung(
    "Mux",
    [pin("a", 1), pin("b"), pin("sel", 1)],
    [pin("out", 1)],
    FLAECHE,
  );
  const plan = ortsplan(szene, stand, FLAECHE);

  it("stellt den Baustein mittig zwischen seine Anschlüsse", () => {
    const k = plan.kaesten.get("chip");
    if (!k) throw new Error("kein Baustein");
    expect(k.x + k.breite / 2).toBeCloseTo(FLAECHE.breite / 2, 0);
    expect(k.y).toBeGreaterThanOrEqual(0);
    expect(k.y + k.hoehe).toBeLessThanOrEqual(FLAECHE.hoehe);
  });

  it("verbindet jeden Anschluss genau einmal, der Ausgang eine Stufe später", () => {
    expect(leitungen.map((l) => [l.id, l.wert, l.tiefe])).toEqual([
      ["a", 1, 0],
      ["b", 0, 0],
      ["sel", 1, 0],
      ["out", 1, 1],
    ]);
  });

  it("führt keine Leitung durch den Baustein", () => {
    const k = plan.kaesten.get("chip");
    for (const l of leitungen) {
      const [von, nach] = [plan.orte.get(l.von), plan.orte.get(l.nach)];
      if (!k || !von || !nach) throw new Error(l.id);
      const strecke = { id: l.id, netz: l.netz, a: von, b: nach };
      for (const p of fuehre([strecke], new Map()).get(l.id)?.punkte ?? []) {
        expect(p.x <= k.x + 0.5 || p.x >= k.x + k.breite - 0.5, l.id).toBe(
          true,
        );
      }
    }
  });

  /** Höhenunterschied zwischen den Enden je Leitung. */
  const stufen = (bild: ReturnType<typeof chipZeichnung>) => {
    const { orte, kacheln } = ortsplan(bild.szene, bild.stand, FLAECHE);
    return bild.leitungen.map((l) => {
      const [kachel, am] = l.tiefe === 0 ? [l.von, l.nach] : [l.nach, l.von];
      const k = kacheln.get(kachel);
      const p = orte.get(am);
      if (!k || !p) throw new Error(l.id);
      return Math.abs(k.oben + k.hoehe / 2 - p.y);
    });
  };
  /** Weder gerade noch eine deutliche Stufe. */
  const winzig = (dy: number) => dy > 0.5 && dy < 8;
  const zeichne = (ein: string[], aus: string[]) =>
    chipZeichnung(
      "Nand",
      ein.map((n) => pin(n)),
      aus.map((n) => pin(n)),
      FLAECHE,
    );

  it("knickt keine Leitung um wenige Punkte", () => {
    for (const [ein, aus] of [
      [["a", "b"], ["out"]],
      [["in"], ["out"]],
      [["a", "b", "sel"], ["out"]],
      [
        ["in", "sel"],
        ["a", "b"],
      ],
    ]) {
      expect(
        stufen(zeichne(ein, aus)).filter(winzig),
        `${ein} → ${aus}`,
      ).toEqual([]);
    }
  });

  it("Umkehrprobe: mittig nach dem Kasten knickt `b` um wenige Punkte", () => {
    const bild = zeichne(["a", "b"], ["out"]);
    const { kaesten } = ortsplan(bild.szene, bild.stand, FLAECHE);
    const k = kaesten.get("chip");
    if (!k) throw new Error("kein Baustein");
    bild.stand.lagen.chip.y = (FLAECHE.hoehe - k.hoehe) / 2;
    expect(stufen(bild).filter(winzig)).toEqual([2]);
  });

  it("gibt einem Bus keine Farbe", () => {
    const bus = chipZeichnung("Not16", [pin("in", 5, 16)], [], FLAECHE);
    expect(bus.leitungen[0]).toMatchObject({ bus: true, wert: undefined });
    expect(bus.szene.ein[0].text).toBe("5");
  });
});
