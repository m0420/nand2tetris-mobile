// Stabilität des Schaltplans (Plan n-nachbesserung.md, N1, Kriterium 1): Ein
// Zug bewegt nur, was die Person bewegt. Was davor lag, bleibt Punkt für Punkt.
import { describe, expect, it } from "vitest";
import { type Fortsetzung, fuehre, raste } from "./fuehrung";
import { type Bild, type Kasten, pruefeGeometrie, RASTER } from "./geometrie";
import type { Baustein, Lagen, Netzliste, Punkt } from "./netzliste";
import { wuerfel, zufallsNetzliste } from "./zufall";

const LANGSAM = { timeout: 180_000 };

function zeichne(
  netzliste: Netzliste,
  lagen?: Lagen,
  fortsetzung?: Fortsetzung,
): Bild {
  const bild = fuehre(netzliste, lagen, 1, fortsetzung);
  if (!bild) throw new Error("kombinatorische Schleife");
  return bild;
}

const FREI: Baustein = {
  id: "frei",
  name: "Frei",
  eingaenge: [{ name: "x", breite: 1 }],
  ausgaenge: [],
  getaktet: false,
};

const sortiert = (bild: Bild) =>
  bild.segmente
    .map((s) => `${s.netz}:${s.von.x},${s.von.y}-${s.bis.x},${s.bis.y}`)
    .sort();

const schneidet = (a: Kasten, b: Kasten) =>
  a.x < b.x + b.breite &&
  b.x < a.x + a.breite &&
  a.y < b.y + b.hoehe &&
  b.y < a.y + a.hoehe;

/**
 * Eine Stelle für das freie Teil, die keine Leitung und keine Beschriftung
 * berührt: zufällig im Bild, sonst unter allem.
 */
function stelle(bild: Bild, netzliste: Netzliste, seed: number): Punkt {
  const rnd = wuerfel(seed);
  const teil = bild.bausteine.find((b) => b.id === "frei") as Kasten;
  const alle: Kasten[] = [...bild.bausteine, ...bild.anschluesse];
  const xs = alle.flatMap((k) => [k.x, k.x + k.breite]);
  const ys = alle.flatMap((k) => [k.y, k.y + k.hoehe]);
  const [x0, x1, y0, y1] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const linien: Kasten[] = bild.segmente.map(({ von, bis }) => ({
    x: Math.min(von.x, bis.x),
    y: Math.min(von.y, bis.y),
    breite: Math.abs(von.x - bis.x),
    hoehe: Math.abs(von.y - bis.y),
  }));
  const schriften = [...bild.schilder, ...bild.fahnen, ...bild.marken].map(
    (s) => s.kasten,
  );
  const lagen = bild.lagen;
  for (let versuch = 0; versuch < 30; versuch++) {
    const ziel = {
      x: x0 + rnd() * (x1 - x0),
      y: y0 + rnd() * (y1 - y0),
    };
    const p = raste(netzliste, lagen, "frei", ziel, 1, bild.anschluesse);
    // Mit Zone für Stummel und Schild, ein Raster Luft ringsum.
    const zone: Kasten = {
      x: p.x - 5 * RASTER,
      y: p.y - 2 * RASTER,
      breite: teil.breite + 7 * RASTER,
      hoehe: teil.hoehe + 4 * RASTER,
    };
    if (![...linien, ...schriften].some((k) => schneidet(zone, k))) return p;
  }
  return raste(
    netzliste,
    lagen,
    "frei",
    { x: x0, y: y1 + 40 * RASTER },
    1,
    bild.anschluesse,
  );
}

describe("Stabil", () => {
  it(
    "Stabil: ein unverbundenes Teil verschoben, 200 Netzlisten, alles andere bleibt",
    LANGSAM,
    () => {
      const funde: string[] = [];
      for (let seed = 1; seed <= 200; seed++) {
        const netzliste = zufallsNetzliste(seed);
        const mehr = {
          ...netzliste,
          bausteine: [...netzliste.bausteine, FREI],
        };
        const vorher = zeichne(mehr);
        const ziel = stelle(vorher, mehr, seed);
        const nachher = zeichne(
          mehr,
          { ...vorher.lagen, frei: ziel },
          { rahmen: vorher.rahmen, vorher },
        );
        const gleich = (a: unknown, b: unknown) =>
          JSON.stringify(a) === JSON.stringify(b);
        if (nachher.lagen.frei.x !== ziel.x || nachher.lagen.frei.y !== ziel.y)
          funde.push(`${seed}: Teil nicht am Ziel`);
        if (!gleich(sortiert(nachher), sortiert(vorher)))
          funde.push(`${seed}: Segmente`);
        if (!gleich(nachher.rahmen, vorher.rahmen))
          funde.push(`${seed}: Rahmen`);
        if (!gleich(nachher.anschluesse, vorher.anschluesse))
          funde.push(`${seed}: Anschlüsse`);
        if (!gleich(nachher.farben, vorher.farben))
          funde.push(`${seed}: Farben`);
        if (pruefeGeometrie(nachher).length > 0) funde.push(`${seed}: Regeln`);
      }
      expect(funde).toEqual([]);
    },
  );

  it(
    "Stabil: ein verbundenes Teil verschoben, die Regeln gelten, Rahmen und andere Teile bleiben",
    LANGSAM,
    () => {
      const funde: string[] = [];
      let behalten = 0;
      let gesamt = 0;
      for (let seed = 1; seed <= 100; seed++) {
        const netzliste = zufallsNetzliste(seed, {
          bausteine: 3 + (seed % 20),
        });
        const vorher = zeichne(netzliste);
        const rnd = wuerfel(seed);
        const { id } =
          netzliste.bausteine[Math.floor(rnd() * netzliste.bausteine.length)];
        const alt = vorher.lagen[id];
        const ziel = raste(
          netzliste,
          vorher.lagen,
          id,
          { x: alt.x + (rnd() - 0.5) * 400, y: alt.y + (rnd() - 0.5) * 400 },
          1,
          vorher.anschluesse,
        );
        const nachher = zeichne(
          netzliste,
          { ...vorher.lagen, [id]: ziel },
          { rahmen: vorher.rahmen, vorher },
        );
        const v = pruefeGeometrie(nachher);
        if (v.length > 0) funde.push(`${seed}: ${v[0].regel} ${v[0].ort}`);
        if (JSON.stringify(nachher.rahmen) !== JSON.stringify(vorher.rahmen))
          funde.push(`${seed}: Rahmen`);
        for (const b of netzliste.bausteine) {
          const soll = b.id === id ? ziel : vorher.lagen[b.id];
          const ist = nachher.lagen[b.id];
          if (ist.x !== soll.x || ist.y !== soll.y)
            funde.push(`${seed}: ${b.id} bewegt`);
        }
        // Netze fern vom Teil behalten ihren Weg.
        const alte = new Set(sortiert(vorher));
        const neue = sortiert(nachher);
        gesamt += alte.size;
        behalten += neue.filter((s) => alte.has(s)).length;
      }
      expect(funde).toEqual([]);
      console.info(
        `Stabil: ${((100 * behalten) / gesamt).toFixed(1)} % der Segmente bleiben nach einem Zug`,
      );
      expect(behalten / gesamt).toBeGreaterThan(0.5);
    },
  );

  it("Stabil: ein im Text neues Teil kommt neben seinen Vorgänger", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const netzliste = zufallsNetzliste(seed, { bausteine: 8 });
      const vorher = zeichne(netzliste);
      const mitte = 4;
      const mehr: Netzliste = {
        ...netzliste,
        bausteine: [
          ...netzliste.bausteine.slice(0, mitte),
          FREI,
          ...netzliste.bausteine.slice(mitte),
        ],
      };
      const nachher = zeichne(mehr, vorher.lagen, {
        rahmen: vorher.rahmen,
        vorher,
      });
      const davor = nachher.lagen[netzliste.bausteine[mitte - 1].id];
      const neu = nachher.lagen.frei;
      // Nah am Vorgänger, nicht am anderen Ende des Plans.
      expect(Math.hypot(neu.x - davor.x, neu.y - davor.y)).toBeLessThan(
        40 * RASTER,
      );
      expect(pruefeGeometrie(nachher)).toEqual([]);
      for (const b of netzliste.bausteine) {
        expect(nachher.lagen[b.id]).toEqual(vorher.lagen[b.id]);
      }
    }
  });
});
