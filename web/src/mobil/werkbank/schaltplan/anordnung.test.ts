import { describe, expect, it } from "vitest";
import {
  freierPlatz,
  type Kante,
  type Knoten,
  ordneAn,
  richteAus,
} from "./anordnung";

const knoten = (...ids: string[]): Knoten[] =>
  ids.map((id) => ({ id, breite: 72, hoehe: 104 }));
const kante = (von: string | null, nach: string | null): Kante => ({
  von,
  nach,
  vonY: 0,
  nachY: 0,
});
const beruehren = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.abs(a.x - b.x) < 72 && Math.abs(a.y - b.y) < 104;

describe("Anordnung", () => {
  it("folgt dem Signal von links nach rechts", () => {
    const l = ordneAn(knoten("c", "a", "b"), [
      kante(null, "a"),
      kante("a", "b"),
      kante("b", "c"),
      kante("a", "c"),
      kante("c", null),
    ]);
    expect(l.a.x).toBeLessThan(l.b.x);
    expect(l.b.x).toBeLessThan(l.c.x);
  });

  it("lässt nichts überlappen, auch nicht mit Rückkopplung", () => {
    const ids = Array.from({ length: 14 }, (_, i) => `t${i}`);
    const kanten = ids.flatMap((id, i) => [
      kante(id, ids[(i * 5 + 3) % 14]),
      kante(id, ids[(i * 3 + 1) % 14]),
    ]);
    const lagen = ordneAn(knoten(...ids), kanten);
    for (const a of ids) {
      for (const b of ids) {
        if (a < b)
          expect(beruehren(lagen[a], lagen[b]), `${a} ${b}`).toBe(false);
      }
    }
  });

  it("legt Bausteine so, dass Leitungen gerade laufen", () => {
    const l = ordneAn(knoten("a", "b", "c"), [
      { von: "a", nach: "b", vonY: 0, nachY: -18 },
      { von: "b", nach: "c", vonY: 0, nachY: 18 },
    ]);
    expect(l.a.y).toBe(l.b.y - 18);
    expect(l.b.y).toBe(l.c.y + 18);
  });

  it("stellt nichts in den Weg einer langen Leitung", () => {
    // `a` geht an `b` vorbei bis `c`; `b` macht ihr Platz.
    const l = ordneAn(knoten("a", "b", "c"), [
      { von: "a", nach: "b", vonY: 18, nachY: 0 },
      { von: "a", nach: "c", vonY: -18, nachY: -18 },
      { von: "b", nach: "c", vonY: 0, nachY: 18 },
    ]);
    const versatz = (n: string) => Math.abs(l.b.y - l[n].y);
    expect(versatz("a") + versatz("c")).toBeGreaterThan(40);
  });

  it("beginnt eine Rückkopplung hinter dem getakteten Baustein", () => {
    const [mux, dff] = knoten("mux", "dff");
    const schleife = [
      kante("dff", "mux"),
      kante("mux", "dff"),
      kante("dff", null),
    ];
    const l = ordneAn([{ ...dff, getaktet: true }, mux], schleife);
    expect(l.mux.x).toBeLessThan(l.dff.x);
  });

  it("rückt Losgelassenes nur um Weniges gerade", () => {
    expect(richteAus([30, -5, 7], 8)).toBe(-5);
    expect(richteAus([30], 8)).toBe(0);
  });

  it("gibt für dieselbe Schaltung immer dasselbe Bild", () => {
    const k = [kante("a", "b"), kante("b", "a"), kante(null, "a")];
    expect(ordneAn(knoten("a", "b"), k)).toEqual(ordneAn(knoten("a", "b"), k));
  });

  it("lässt einen freien Platz fast unberührt und sucht sonst den nächsten", () => {
    const k = { x: 101, y: 50, breite: 72, hoehe: 104 };
    expect(freierPlatz(k, [])).toEqual({ x: 102, y: 50 });
    const andere = [{ x: 96, y: 40, breite: 72, hoehe: 104 }];
    const platz = freierPlatz(k, andere);
    expect(beruehren(platz, andere[0])).toBe(false);
    expect(Math.hypot(platz.x - k.x, platz.y - k.y)).toBeLessThan(140);
  });
});
