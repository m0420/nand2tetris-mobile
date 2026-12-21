// Das Symbol eines eingebauten Chips für den Spickzettel: ein Baustein, die
// Eingänge links, die Ausgänge rechts, jeder mit einer Leitung verbunden. Die
// Maße kommen aus den Touch-Tokens, damit das Symbol so aussieht wie im
// Schaltplan. Nur Anschlüsse und Namen: Das Innere bleibt verborgen (Lernschutz).
import { touch } from "../theme/touch";
import type { Netzbild, Zeichnung } from "./schaltbild";

export interface ChipPin {
  name: string;
  /** Zahl der Bits; ein Bus bleibt ohne Wert im Bild. */
  breite: number;
  wert: number;
}

export interface ChipSymbol {
  zeichnung: Zeichnung;
  /** Je Netz: erst die Eingänge, dann die Ausgänge. */
  netze: Netzbild[];
  ausgaenge: Map<string, number>;
}

/** Abstand der Anschlüsse zur Ober- und Unterkante des Bausteins. */
const RAND = 16;
/** Platz für den Namen über dem ersten Anschluss. */
const KOPF = 16;

/**
 * Zeichnet einen Chip als einen Baustein. Eingänge sind Netz 0…n−1, Ausgänge
 * n…n+m−1. Die Leitungen am Ausgang liegen eine Stufe hinter denen am Eingang:
 * Das Signal läuft von links nach rechts durch.
 */
export function chipZeichnung(
  name: string,
  eingaenge: readonly ChipPin[],
  ausgaenge: readonly ChipPin[],
): ChipSymbol {
  const pitch = touch["pin-pitch"];
  const zeilen = Math.max(eingaenge.length, ausgaenge.length, 1);
  const hoehe = KOPF + RAND + zeilen * pitch;
  const x0 = touch["io-stub"] + touch["io-size"] / 2;
  const x1 = x0 + touch["part-width"];
  const y0 = 0;
  const mitte = y0 + KOPF + (hoehe - KOPF) / 2;
  // k Anschlüsse im Abstand `pitch`, mittig zum Baustein.
  const lage = (i: number, k: number) => mitte + (i - (k - 1) / 2) * pitch;
  const bus = (p: ChipPin) => p.breite > 1;

  const ein = eingaenge.map((p, i) => ({
    ...p,
    netz: i,
    y: lage(i, eingaenge.length),
  }));
  const aus = ausgaenge.map((p, i) => ({
    ...p,
    netz: eingaenge.length + i,
    y: lage(i, ausgaenge.length),
  }));
  // Der Kasten eines Anschlusses ist sein Taster oder seine Lampe.
  const kasten = (y: number, art: "eingang" | "ausgang") => ({
    x:
      art === "eingang"
        ? x0 - touch["io-stub"] - touch["io-size"] / 2
        : x1 + touch["io-stub"] - touch["io-size"] / 2,
    y: y - touch["io-size"] / 2,
    breite: touch["io-size"],
    hoehe: touch["io-size"],
  });

  const zeichnung: Zeichnung = {
    bausteine: [
      {
        id: `${name}#0`,
        name,
        x: x0,
        y: y0,
        breite: x1 - x0,
        hoehe,
        pins: [
          ...ein.map((p) => ({
            name: p.name,
            seite: "links" as const,
            x: x0,
            y: p.y,
            netz: p.netz,
            breite: p.breite,
          })),
          ...aus.map((p) => ({
            name: p.name,
            seite: "rechts" as const,
            x: x1,
            y: p.y,
            netz: p.netz,
            breite: p.breite,
          })),
        ],
      },
    ],
    anschluesse: [
      ...ein.map((p) => ({
        art: "eingang" as const,
        ...kasten(p.y, "eingang"),
        pin: { name: p.name, x: x0, y: p.y, netz: p.netz, breite: p.breite },
      })),
      ...aus.map((p) => ({
        art: "ausgang" as const,
        ...kasten(p.y, "ausgang"),
        pin: {
          name: p.name,
          x: x1,
          y: p.y,
          netz: p.netz,
          breite: p.breite,
        },
      })),
    ],
    // Der Stummel des Anschlusses ist die ganze Leitung; der Pin des Anschlusses
    // liegt auf dem Pin des Bausteins, es steht also nur ein Punkt dort.
    segmente: [],
    punkte: [],
    farben: [...ein, ...aus].map(() => null),
    schilder: [],
    fahnen: [],
    konstanten: [],
    marken: [],
  };

  const netzbild = (p: ChipPin, tiefe: number): Netzbild => ({
    wert: bus(p) ? null : (p.wert & 1) === 1 ? 1 : 0,
    bus: bus(p),
    tiefe,
  });
  return {
    zeichnung,
    netze: [
      ...ein.map((p) => netzbild(p, 0)),
      ...aus.map((p) => netzbild(p, 1)),
    ],
    ausgaenge: new Map(aus.map((p) => [p.name, p.wert])),
  };
}

/**
 * Das Symbol mittig und so groß wie möglich, höchstens in 100 %. Die Taster
 * sind bei jedem Zoom mindestens `target-min` groß und ragen bei kleinem Zoom
 * über ihren Kasten hinaus: Dafür bleibt ringsum ein Rand.
 */
export function passeEin(
  zeichnung: Zeichnung,
  flaeche: { breite: number; hoehe: number },
  rand = touch["target-min"] / 2,
): { zoom: number; x: number; y: number } {
  const alle = [...zeichnung.bausteine, ...zeichnung.anschluesse];
  const links = Math.min(...alle.map((k) => k.x));
  const oben = Math.min(...alle.map((k) => k.y));
  const breite = Math.max(...alle.map((k) => k.x + k.breite)) - links;
  const hoehe = Math.max(...alle.map((k) => k.y + k.hoehe)) - oben;
  const zoom = Math.max(
    touch["zoom-min"],
    Math.min(
      1,
      (flaeche.breite - 2 * rand) / breite,
      (flaeche.hoehe - 2 * rand) / hoehe,
    ),
  );
  return {
    zoom,
    x: (flaeche.breite - breite * zoom) / 2 - links * zoom,
    y: (flaeche.hoehe - hoehe * zoom) / 2 - oben * zoom,
  };
}
