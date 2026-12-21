import { describe, expect, it } from "vitest";
import type { Kasten, Punkt } from "./leitung";
import { abstandZu, abzweige, fuehre, type Strecke, type Weg } from "./wege";

const strecke = (
  id: string,
  a: [number, number],
  b: [number, number],
  mehr: Partial<Strecke> = {},
): Strecke => ({
  id,
  netz: id.charCodeAt(0),
  a: { x: a[0], y: a[1] },
  b: { x: b[0], y: b[1] },
  ...mehr,
});
const kasten = (x: number, y: number): Kasten => ({
  x,
  y,
  breite: 72,
  hoehe: 100,
});
const weg = (wege: Map<string, Weg>, id: string): Weg => {
  const w = wege.get(id);
  if (!w) throw new Error(id);
  return w;
};
const paare = ({ punkte }: Weg): [Punkt, Punkt][] =>
  punkte.slice(1).map((q, i) => [punkte[i], q]);
const schneidet = (w: Weg, k: Kasten) =>
  paare(w).some(
    ([p, q]) =>
      Math.max(p.x, q.x) > k.x + 1 &&
      Math.min(p.x, q.x) < k.x + k.breite - 1 &&
      Math.max(p.y, q.y) > k.y + 1 &&
      Math.min(p.y, q.y) < k.y + k.hoehe - 1,
  );

describe("Leitungen", () => {
  it("verbinden genau die beiden Enden, nur waagerecht und senkrecht", () => {
    for (const b of [
      [300, 100],
      [300, -200],
      [-200, 40],
      [112, 300],
    ] as [number, number][]) {
      const w = weg(fuehre([strecke("w", [100, 100], b)], new Map()), "w");
      expect(w.punkte[0]).toEqual({ x: 100, y: 100 });
      expect(w.punkte.at(-1)).toEqual({ x: b[0], y: b[1] });
      for (const [p, q] of paare(w))
        expect(p.x === q.x || p.y === q.y).toBe(true);
    }
  });

  it("laufen gerade, wenn beide Pins auf einer Höhe liegen", () => {
    const wege = fuehre([strecke("w", [0, 50], [300, 50])], new Map());
    expect(weg(wege, "w").punkte).toHaveLength(2);
  });

  it("umgehen Bausteine, auch auf dem Weg zurück", () => {
    const kaesten = new Map([
      ["k", kasten(100, 60)],
      ["l", kasten(200, 20)],
    ]);
    const wege = fuehre(
      [
        strecke("v", [0, 100], [320, 100]),
        strecke("r", [272, 70], [100, 90], { von: "l", nach: "k" }),
      ],
      kaesten,
    );
    for (const w of wege.values()) {
      for (const k of kaesten.values()) expect(schneidet(w, k)).toBe(false);
    }
  });

  it("legen verschiedene Netze nie aufeinander", () => {
    const wege = fuehre(
      [
        strecke("a", [0, 0], [200, 100]),
        strecke("b", [0, 30], [200, 130]),
        strecke("c", [0, 60], [200, 160]),
      ],
      new Map(),
    );
    const senkrecht = [...wege.values()].map((w) => w.punkte[1].x);
    for (const [i, x] of senkrecht.entries()) {
      for (const y of senkrecht.slice(0, i)) {
        expect(Math.abs(x - y)).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it("teilen im selben Netz den Stamm und zeigen, wo er sich teilt", () => {
    const wege = fuehre(
      [
        strecke("a", [0, 0], [200, 60], { netz: 1 }),
        strecke("b", [0, 0], [200, 160], { netz: 1 }),
      ],
      new Map(),
    );
    const [a, b] = [weg(wege, "a"), weg(wege, "b")];
    expect(a.punkte[1]).toEqual(b.punkte[1]);
    expect(abzweige([a, b])).toEqual([{ x: a.punkte[2].x, y: 60 }]);
  });

  it("bleiben liegen, während ein fremder Baustein vorbeigezogen wird", () => {
    const strecken = [
      strecke("w", [0, 100], [400, 180]),
      strecke("m", [0, 300], [180, 250], { nach: "m" }),
    ];
    const bei = (x: number, y: number) =>
      weg(fuehre(strecken, new Map([["m", kasten(x, y)]]), 1, "m"), "w").d;
    const ruhig = bei(180, 210);
    for (let y = 200; y > 0; y -= 10) expect(bei(180, y)).toBe(ruhig);
    // Losgelassen weicht sie ihm aus.
    expect(
      weg(fuehre(strecken, new Map([["m", kasten(180, 60)]])), "w").d,
    ).not.toBe(ruhig);
  });

  it("finden einen Finger neben sich", () => {
    const w = weg(fuehre([strecke("w", [0, 100], [300, 100])], new Map()), "w");
    expect(abstandZu(w, { x: 150, y: 110 })).toBeCloseTo(10, 0);
    expect(abstandZu(w, { x: 150, y: 180 })).toBeGreaterThan(40);
  });
});
