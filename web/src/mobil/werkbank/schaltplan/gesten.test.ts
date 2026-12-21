import { describe, expect, it } from "vitest";
import { touch } from "../../theme/touch";
import type { Ort, Ortsplan } from "../../ui/leitung";
import {
  type Ereignis,
  einpassen,
  fang,
  geste,
  haltImBild,
  imFeld,
  insBild,
  mitte,
  pinBei,
  RUHE,
  type Wirkung,
  type Ziel,
  zielBei,
  zoomAn,
} from "./gesten";

const ort = (x: number, y: number, richtung: 1 | -1, innen = 18): Ort => ({
  x,
  y,
  richtung,
  innen,
});

/** Spielt Ereignisse ab und sammelt, was sie bewirken. */
function spiele(ereignisse: Ereignis[], rollt = false) {
  let zustand = RUHE;
  const wirkungen: Wirkung[] = [];
  for (const e of ereignisse) {
    const [neu, w] = geste(zustand, e, rollt);
    zustand = neu;
    if (w) wirkungen.push(w);
  }
  return { zustand, wirkungen };
}
const ab = (ziel: Ziel, x = 100, y = 100, finger = 1): Ereignis => ({
  art: "ab",
  finger,
  bild: { x, y },
  ziel,
});
const zug = (x: number, y: number, finger = 1): Ereignis => ({
  art: "zug",
  finger,
  bild: { x, y },
});
const auf = (x: number, y: number, finger = 1): Ereignis => ({
  art: "auf",
  finger,
  bild: { x, y },
});

describe("Treffen", () => {
  const orte = new Map([
    ["n:a", ort(100, 100, -1)],
    ["n:b", ort(100, 118, -1)],
    ["n:out", ort(160, 109, 1)],
  ]);

  it("reicht außen 22 pt und mehr, innen nur ein Stück", () => {
    expect(pinBei(orte, { x: 78, y: 100 })).toBe("n:a");
    expect(pinBei(orte, { x: 182, y: 109 })).toBe("n:out");
    expect(pinBei(orte, { x: 130, y: 109 })).toBeUndefined();
  });

  it("nimmt bei dichten Pins den näheren", () => {
    expect(pinBei(orte, { x: 95, y: 106 })).toBe("n:a");
    expect(pinBei(orte, { x: 95, y: 112 })).toBe("n:b");
  });

  it("Lernschutz: Gefangen wird der nächste, gleich ob er passt", () => {
    expect(fang(orte, { x: 104, y: 104 }, "n:out")).toBe("n:a");
    expect(fang(orte, { x: 104, y: 104 }, "n:a")).toBe("n:b");
    expect(fang(orte, { x: 100, y: 118 + touch["snap-radius"] + 1 })).toBe(
      undefined,
    );
  });

  it("stellt Kacheln über Pins, Pins über Bausteine, Bausteine über Leitungen", () => {
    const plan: Ortsplan = {
      orte: new Map([...orte, [":x", ort(60, 100, 1, 0)]]),
      kaesten: new Map([["n", { x: 100, y: 60, breite: 60, hoehe: 90 }]]),
      kacheln: new Map([[":x", { oben: 78, hoehe: 44 }]]),
    };
    const bei = (x: number, y: number) =>
      zielBei(plan, { x, y }, () => "leitung").art;
    expect(bei(30, 100)).toBe("kachel");
    expect(bei(58, 100)).toBe("pin");
    expect(bei(66, 100)).toBe("pin");
    expect(bei(130, 70)).toBe("teil");
    expect(bei(250, 300)).toBe("leitung");
  });
});

describe("Gesten", () => {
  it("tippt unter 8 pt und zieht darüber", () => {
    const ziel: Ziel = { art: "teil", id: "n" };
    expect(
      spiele([ab(ziel), zug(105, 103), auf(105, 103)]).wirkungen,
    ).toMatchObject([{ art: "tipp", ziel }]);
    expect(spiele([ab(ziel), zug(120, 100), auf(120, 100)]).wirkungen).toEqual([
      { art: "teil-los", id: "n" },
    ]);
  });

  it("zieht aus Pin und Kachel einen Draht", () => {
    for (const ziel of [
      { art: "pin", schluessel: "p" },
      { art: "kachel", schluessel: "p" },
    ] as const) {
      expect(spiele([ab(ziel), zug(140, 100), auf(200, 90)]).wirkungen).toEqual(
        [{ art: "draht-los", von: "p", bild: { x: 200, y: 90 } }],
      );
    }
  });

  it("verschiebt eine Kachel erst nach langem Druck", () => {
    const { wirkungen, zustand } = spiele([
      ab({ art: "kachel", schluessel: "p" }),
      { art: "lang" },
      zug(100, 160),
    ]);
    expect(wirkungen).toEqual([]);
    expect(zustand.art).toBe("ordnen");
    // Gehalten und losgelassen legt den Schalter nicht um.
    expect(
      spiele([
        ab({ art: "kachel", schluessel: "p" }),
        { art: "lang" },
        auf(100, 100),
      ]).wirkungen,
    ).toEqual([]);
  });

  it("rollt Kacheln nur, wenn sie nicht alle passen, und nur senkrecht", () => {
    const start = ab({ art: "kachel", schluessel: "p" });
    expect(spiele([start, zug(102, 140)], true).zustand.art).toBe("rollen");
    expect(spiele([start, zug(140, 102)], true).zustand.art).toBe("draht");
    expect(spiele([start, zug(102, 140)], false).zustand.art).toBe("draht");
  });

  it("der zweite Finger bricht den Draht ab und zoomt", () => {
    const { zustand, wirkungen } = spiele([
      ab({ art: "pin", schluessel: "p" }),
      zug(150, 100),
      ab({ art: "leer" }, 200, 200, 2),
      zug(220, 220, 2),
      auf(220, 220, 2),
    ]);
    expect(wirkungen.map((w) => w.art)).toEqual(["zwei"]);
    expect(zustand.art).toBe("schwenk");
  });

  it("schwenkt genau so weit wie der Finger, ohne Nachlauf", () => {
    const { wirkungen, zustand } = spiele([
      ab({ art: "leer" }),
      zug(120, 100),
      zug(150, 110),
      auf(150, 110),
    ]);
    expect(wirkungen).toEqual([
      { art: "schwenk", dx: 20, dy: 0 },
      { art: "schwenk", dx: 30, dy: 10 },
    ]);
    expect(zustand).toEqual(RUHE);
  });
});

describe("Sicht", () => {
  const flaeche = { breite: 393, hoehe: 480 };

  it("hält beim Zoomen den Punkt unter den Fingern", () => {
    const vorher = { zoom: 1, x: 10, y: 20 };
    const nachher = zoomAn(vorher, { x: 200, y: 100 }, 1.5, 2);
    expect((200 - nachher.x) / nachher.zoom).toBeCloseTo(190);
    expect(zoomAn(vorher, { x: 0, y: 0 }, 9, 2).zoom).toBe(2);
    expect(zoomAn(vorher, { x: 0, y: 0 }, 0.1, 2).zoom).toBe(touch["zoom-min"]);
  });

  it("passt alles zwischen die Kacheln ein", () => {
    const k = { x: -50, y: 30, breite: 296, hoehe: 220 };
    const s = einpassen([k], flaeche);
    const platz = mitte(flaeche);
    expect(k.x * s.zoom + s.x).toBeGreaterThanOrEqual(platz.x - 0.01);
    expect((k.x + k.breite) * s.zoom + s.x).toBeLessThanOrEqual(
      platz.x + platz.breite + 0.01,
    );
    expect(einpassen([{ ...k, breite: 40, hoehe: 40 }], flaeche).zoom).toBe(1);
  });

  it("hält die Zeichnung ganz im Bild, wenn sie hineinpasst", () => {
    const platz = mitte(flaeche);
    const klein = { x: 0, y: 0, breite: 80, hoehe: 200 };
    expect(
      haltImBild({ zoom: 1, x: 5000, y: -5000 }, [klein], flaeche),
    ).toEqual({ zoom: 1, x: platz.x + platz.breite - 80, y: platz.y });
    const frei = { zoom: 1, x: platz.x + 5, y: platz.y + 5 };
    expect(haltImBild(frei, [klein], flaeche)).toEqual(frei);
    // Größer als die Fläche: Mehr als die Hälfte bleibt gefüllt.
    const gross = { x: 0, y: 0, breite: 900, hoehe: 200 };
    const { x } = haltImBild({ zoom: 1, x: -5000, y: 100 }, [gross], flaeche);
    expect((x + 900 - platz.x) / platz.breite).toBeCloseTo(0.6);
  });

  it("lässt einen gezogenen Baustein am Rand liegen, statt mitzurollen", () => {
    const s = { zoom: 0.5, x: 20, y: 10 };
    const platz = mitte(flaeche);
    const k = { x: 9000, y: -9000, breite: 72, hoehe: 104 };
    const p = imFeld(k, s, flaeche);
    expect((p.x + 72) * s.zoom + s.x).toBeCloseTo(platz.x + platz.breite);
    expect(p.y * s.zoom + s.y).toBeCloseTo(platz.y);
    const drin = { ...k, x: 300, y: 200 };
    expect(imFeld(drin, s, flaeche)).toEqual({ x: 300, y: 200 });
  });

  it("rückt nur so weit, bis Neues zu sehen ist", () => {
    const s = { zoom: 1, x: 0, y: 0 };
    const drin = { x: 150, y: 100, breite: 72, hoehe: 104 };
    expect(insBild(s, drin, flaeche)).toEqual(s);
    const rechts = insBild(s, { ...drin, x: 400 }, flaeche);
    const platz = mitte(flaeche);
    expect(400 + 72 + rechts.x).toBeCloseTo(platz.x + platz.breite);
    expect(rechts.y).toBe(0);
  });
});
