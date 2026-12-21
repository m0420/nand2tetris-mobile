import { describe, expect, it } from "vitest";
import { touch } from "../theme/touch";
import { ringLagen } from "./aktionsring";

const ziel = touch["target-min"];
const flaeche = { breite: 390, hoehe: 500 };

/** Jede Aktion (Kreis, darunter ihr Wort) liegt ganz auf der Fläche. */
const ganzDrauf = (p: { x: number; y: number }) =>
  p.x - ziel >= 0 &&
  p.x + ziel <= flaeche.breite &&
  p.y - ziel / 2 >= 0 &&
  p.y + ziel <= flaeche.hoehe;

describe("Aktionsring", () => {
  it("legt die Aktionen im Bogen über das Teil, ohne Überlappung", () => {
    const mitte = { x: 195, y: 250 };
    const lagen = ringLagen(mitte, 100, 4, flaeche);
    expect(lagen).toHaveLength(4);
    expect(lagen.every(ganzDrauf)).toBe(true);
    for (const p of lagen) {
      expect(Math.hypot(p.x - mitte.x, p.y - mitte.y)).toBeCloseTo(100);
    }
    for (let i = 1; i < lagen.length; i++) {
      const d = Math.hypot(
        lagen[i].x - lagen[i - 1].x,
        lagen[i].y - lagen[i - 1].y,
      );
      expect(d).toBeGreaterThanOrEqual(ziel);
    }
  });

  it("dreht sich am Rand, bis jede Aktion zu sehen ist", () => {
    for (const mitte of [
      { x: flaeche.breite - 30, y: 250 },
      { x: 30, y: 250 },
      { x: 195, y: 20 },
      { x: flaeche.breite - 30, y: 20 },
    ]) {
      expect(ringLagen(mitte, 90, 4, flaeche).every(ganzDrauf)).toBe(true);
    }
  });
});
