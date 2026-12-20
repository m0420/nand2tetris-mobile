import { describe, expect, it } from "vitest";
import {
  type GestenEreignis,
  gesteReducer,
  RUHEND,
  ZIEH_SCHWELLE,
} from "./geste";

/** Alle Ausgänge einer Folge und der Endzustand. */
function lauf(...ereignisse: GestenEreignis[]) {
  let zustand = RUHEND;
  const ausgaenge = [];
  for (const ereignis of ereignisse) {
    zustand = gesteReducer(zustand, ereignis);
    if (zustand.ausgang) ausgaenge.push(zustand.ausgang);
  }
  return { art: zustand.art, ausgaenge };
}

const bei = (art: "down" | "move" | "up", x: number, y: number, zeit: number) =>
  ({ art, x, y, zeit }) as const;

describe("Geste", () => {
  it("erkennt Tippen", () => {
    expect(lauf(bei("down", 0, 0, 0), bei("up", 3, 4, 100))).toEqual({
      art: "ruhend",
      ausgaenge: [{ art: "tippen" }],
    });
  });

  it("erkennt den langen Druck ab 500 ms, per Zeitgeber oder beim Loslassen", () => {
    const down = bei("down", 0, 0, 1000);
    expect(lauf(down, { art: "zeit", zeit: 1499 }).art).toBe("gedrueckt");
    expect(
      lauf(down, { art: "zeit", zeit: 1500 }, bei("up", 0, 0, 1900)),
    ).toEqual({ art: "ruhend", ausgaenge: [{ art: "langerDruck" }] });
    expect(lauf(down, bei("up", 0, 0, 1500)).ausgaenge).toEqual([
      { art: "langerDruck" },
    ]);
  });

  it("zieht erst ab 10 pt Weg", () => {
    expect(ZIEH_SCHWELLE).toBe(10);
    const down = bei("down", 0, 0, 0);
    expect(lauf(down, bei("move", 0, 9, 20)).ausgaenge).toEqual([]);
    expect(lauf(down, bei("move", 6, 8, 20))).toEqual({
      art: "ziehend",
      ausgaenge: [{ art: "ziehen", dx: 6, dy: 8 }],
    });
  });

  it("zieht nach dem langen Druck nicht mehr", () => {
    expect(
      lauf(
        bei("down", 0, 0, 0),
        { art: "zeit", zeit: 500 },
        bei("move", 0, 50, 600),
      ).ausgaenge,
    ).toEqual([{ art: "langerDruck" }]);
  });

  it("wischt, wenn das Loslassen Tempo hat", () => {
    const ende = lauf(
      bei("down", 0, 0, 0),
      bei("move", 0, 20, 20),
      bei("up", 2, 80, 80),
    ).ausgaenge.at(-1);
    expect(ende).toMatchObject({ art: "wischen", richtung: "runter", dy: 80 });
    expect(ende).toMatchObject({ tempo: expect.closeTo(1, 1) });
  });

  it.each([
    ["links", -90, 0],
    ["rechts", 90, 0],
    ["hoch", 0, -90],
    ["runter", 0, 90],
  ] as const)("wischt nach %s", (richtung, x, y) => {
    expect(
      lauf(bei("down", 0, 0, 0), bei("up", x, y, 60)).ausgaenge,
    ).toMatchObject([{ art: "wischen", richtung }]);
  });

  it("lässt nur los, wenn der Finger vorher stehen blieb", () => {
    expect(
      lauf(
        bei("down", 0, 0, 0),
        bei("move", 0, 80, 50),
        bei("up", 0, 80, 400),
      ).ausgaenge.at(-1),
    ).toEqual({ art: "loslassen", dx: 0, dy: 80 });
  });

  it("setzt bei cancel mitten im Ziehen zurück", () => {
    expect(
      lauf(bei("down", 0, 0, 0), bei("move", 0, 40, 20), { art: "cancel" }),
    ).toEqual({
      art: "ruhend",
      ausgaenge: [{ art: "ziehen", dx: 0, dy: 40 }, { art: "abbruch" }],
    });
    // Danach beginnt eine neue Geste von vorn.
    expect(
      lauf(
        bei("down", 0, 0, 0),
        { art: "cancel" },
        bei("down", 0, 100, 50),
        bei("up", 0, 100, 80),
      ).ausgaenge,
    ).toEqual([{ art: "abbruch" }, { art: "tippen" }]);
  });

  it("überhört Bewegung ohne Druck und einen zweiten Finger", () => {
    expect(lauf(bei("move", 50, 50, 0), bei("up", 50, 50, 10))).toEqual({
      art: "ruhend",
      ausgaenge: [],
    });
    expect(
      lauf(bei("down", 0, 0, 0), bei("down", 90, 90, 10), bei("up", 0, 0, 20))
        .ausgaenge,
    ).toEqual([{ art: "tippen" }]);
  });
});
