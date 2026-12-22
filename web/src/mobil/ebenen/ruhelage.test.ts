import { describe, expect, it } from "vitest";
import { mitPunkt, nachLoslassen, type Spurpunkt, tempo } from "./ruhelage";

const spurVon = (punkte: [number, number][]) =>
  punkte.reduce<Spurpunkt[]>(
    (spur, [lage, zeit]) => mitPunkt(spur, { lage, zeit }),
    [],
  );

describe("Ruhelage", () => {
  it("lässt den Inhalt rollen, solange das Blatt an der Oberkante steht", () => {
    expect(nachLoslassen(900, 600, -3)).toBe("innen");
    expect(nachLoslassen(600, 600, 0)).toBe("innen");
  });

  it("geht ohne Schwung in die nähere Lage", () => {
    expect(nachLoslassen(500, 600, 0)).toBe("auf");
    expect(nachLoslassen(359, 600, 0)).toBe("zu");
  });

  it("folgt dem Schwung, auch gegen die Lage", () => {
    expect(nachLoslassen(550, 600, -0.8)).toBe("zu");
    expect(nachLoslassen(100, 600, 0.8)).toBe("auf");
  });

  it("misst das Tempo nur über die letzten 100 ms", () => {
    const spur = spurVon([
      [600, 0],
      [500, 100],
      [440, 160],
    ]);
    expect(tempo(spur, 160)).toBeCloseTo(-1);
    // Angehalten und dann losgelassen: kein Schwung.
    expect(tempo(spur, 400)).toBe(0);
    expect(tempo([], 0)).toBe(0);
  });
});
