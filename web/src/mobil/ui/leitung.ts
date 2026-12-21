// Die Geometrie des Schaltplans als reine Rechnung: wie groß ein Baustein ist,
// wo seine Pins und die Kacheln am Rand sitzen. Wie Leitungen laufen, steht in
// wege.ts.
// „Welt“ sind die Koordinaten der Bausteine, „Bild“ Punkte auf der Fläche in
// pt; dazwischen liegt die Sicht. Leitungen und Pins rechnen im Bild: So sind
// sie bei jedem Zoom gleich gut zu sehen und zu treffen.
import { touch } from "../theme/touch";
import { artVon } from "./bausteinform";

export interface Punkt {
  x: number;
  y: number;
}

export interface Flaeche {
  breite: number;
  hoehe: number;
}

export type Kasten = Punkt & Flaeche;

export type Sicht = Punkt & { zoom: number };

export interface PinBild {
  /** Eindeutig im ganzen Bild, z. B. `Nand#0:a`. */
  schluessel: string;
  text: string;
  /** Es hängt etwas daran. */
  belegt: boolean;
  /** Steht links am Pin statt einer Leitung: `0`, `1` oder ein loser Name. */
  schild?: string;
  /** Das Schild ist ein Name, den niemand treibt. */
  lose?: boolean;
}

export interface TeilBild {
  id: string;
  name: string;
  ein: readonly PinBild[];
  aus: readonly PinBild[];
}

/** Ein Ein- oder Ausgang des Chips am Rand der Fläche. */
export interface Kachel {
  /** Schlüssel seines Pins, z. B. `:a`. */
  schluessel: string;
  name: string;
  breite: number;
  /** Fehlt ohne Simulation. */
  wert?: number;
  /** Der Wert eines Busses, wie er auf der Kachel steht. */
  text?: string;
}

/** Was sich bewegt, ohne dass React rendert. */
export interface Stand {
  sicht: Sicht;
  /** Linke obere Ecke je Baustein, in der Welt. */
  lagen: Readonly<Record<string, Punkt>>;
  /** Wie weit die Kacheln nach oben gerollt sind, wenn nicht alle passen. */
  roll: { ein: number; aus: number };
  /** Der Draht am Finger: von einem Pin zu einem Punkt im Bild. */
  gummi?: { von: string; nach: Punkt };
}

/** Ein Anschluss im Bild; `richtung`: wohin Leitungen von ihm weggehen. */
export interface Ort extends Punkt {
  richtung: 1 | -1;
  /** So weit reicht er in seinen Baustein hinein, ohne ihn zu verdecken. */
  innen: number;
}

export const zuWelt = (s: Sicht, p: Punkt): Punkt => ({
  x: (p.x - s.x) / s.zoom,
  y: (p.y - s.y) / s.zoom,
});

export const zuBild = (s: Sicht, p: Punkt): Punkt => ({
  x: p.x * s.zoom + s.x,
  y: p.y * s.zoom + s.y,
});

// --- Bausteine -------------------------------------------------------------

const KOPF = touch["part-head"];
const REIHE = touch["pin-pitch"];
/** Mittlere Zeichenbreite der Beschriftung bei 13 pt. */
export const ZEICHEN = 7.5;
const FUSS = 4;

/** Wie groß ein Baustein ist; `faktor` ist die Systemschrift, höchstens 1,35. */
export function masse(teil: TeilBild, faktor = 1): Flaeche {
  const laengster = (pins: readonly PinBild[]) =>
    Math.max(0, ...pins.map((p) => p.text.length));
  const breite = Math.max(
    touch["part-width"],
    (teil.name.length * ZEICHEN * 1.15 + 16) * faktor,
    ((laengster(teil.ein) + laengster(teil.aus)) * ZEICHEN + 12) * faktor +
      // Zwischen den Pins eines Addierers steht sein `+`.
      (artVon(teil.name) === "rechner" ? 40 : 24),
  );
  return {
    breite: Math.ceil(breite / 8) * 8,
    hoehe: KOPF + Math.max(teil.ein.length, teil.aus.length, 1) * REIHE + FUSS,
  };
}

/** Breite eines Schilds links an einem Pin, `0` oder ein Name. */
export const schildBreite = (text: string) =>
  Math.max(24, text.length * ZEICHEN + 12);

/** Breite einer Bit-Angabe wie `[0..7]` vor einem Pin. */
export const bitsBreite = (text: string) => text.length * 8 + 2;

/** Höhe von Pin `i` unter `n` auf einer Seite, von der Oberkante aus. */
export function pinHoehe(teil: TeilBild, i: number, n: number): number {
  const zeilen = Math.max(teil.ein.length, teil.aus.length, 1);
  return KOPF + (i + 0.5 + (zeilen - n) / 2) * REIHE;
}

// --- Kacheln ---------------------------------------------------------------

export const KACHEL = touch["io-width"];
const RAND = touch["io-edge"];
/** Was links und rechts den Kacheln gehört. */
export const SCHIENE = RAND + KACHEL;
/** Dichter stehen sie nicht: 44 pt zum Treffen und eine Lücke. */
const ENG = touch["target-min"] + 4;

export interface Schiene {
  schritt: number;
  hoehe: number;
  /** Oberkante der ersten Kachel, ungerollt. */
  oben: number;
  /** So weit lässt sie sich rollen; 0, wenn alle passen. */
  weg: number;
}

export function schiene(anzahl: number, hoehe: number): Schiene {
  const schritt = Math.max(
    ENG,
    Math.min(touch["io-pitch"], (hoehe - RAND) / Math.max(anzahl, 1)),
  );
  const ganz = anzahl * schritt;
  return {
    schritt,
    hoehe: schritt - 4,
    oben: Math.max(RAND / 2, (hoehe - ganz) / 2) + 2,
    weg: Math.max(0, ganz + RAND - hoehe),
  };
}

// --- Alles zusammen --------------------------------------------------------

export interface Szene {
  teile: readonly TeilBild[];
  ein: readonly Kachel[];
  aus: readonly Kachel[];
  faktor: number;
}

export interface Ortsplan {
  /** Je Pinschlüssel. */
  orte: Map<string, Ort>;
  /** Die Bausteine im Bild, je `id`. */
  kaesten: Map<string, Kasten>;
  /** Oberkante und Höhe je Kachel, nach Pinschlüssel. */
  kacheln: Map<string, { oben: number; hoehe: number }>;
}

export function ortsplan(
  { teile, ein, aus, faktor }: Szene,
  { sicht, lagen, roll }: Stand,
  flaeche: Flaeche,
): Ortsplan {
  const orte = new Map<string, Ort>();
  const kaesten = new Map<string, Kasten>();
  const kacheln: Ortsplan["kacheln"] = new Map();
  for (const teil of teile) {
    const lage = lagen[teil.id];
    if (!lage) continue;
    const { breite, hoehe } = masse(teil, faktor);
    const ecke = zuBild(sicht, lage);
    kaesten.set(teil.id, {
      ...ecke,
      breite: breite * sicht.zoom,
      hoehe: hoehe * sicht.zoom,
    });
    const innen = Math.min(18, (breite * sicht.zoom) / 4);
    const setze = (pins: readonly PinBild[], x: number, richtung: 1 | -1) =>
      pins.forEach((pin, i) => {
        orte.set(pin.schluessel, {
          x,
          y: ecke.y + pinHoehe(teil, i, pins.length) * sicht.zoom,
          richtung,
          innen,
        });
      });
    setze(teil.ein, ecke.x, -1);
    setze(teil.aus, ecke.x + breite * sicht.zoom, 1);
  }
  const reihe = (
    liste: readonly Kachel[],
    x: number,
    richtung: 1 | -1,
    gerollt: number,
  ) => {
    const s = schiene(liste.length, flaeche.hoehe);
    liste.forEach((kachel, i) => {
      const oben = s.oben + i * s.schritt - gerollt;
      kacheln.set(kachel.schluessel, { oben, hoehe: s.hoehe });
      orte.set(kachel.schluessel, {
        x,
        y: oben + s.hoehe / 2,
        richtung,
        innen: 0,
      });
    });
  };
  reihe(ein, SCHIENE, 1, roll.ein);
  reihe(aus, flaeche.breite - SCHIENE, -1, roll.aus);
  return { orte, kaesten, kacheln };
}
