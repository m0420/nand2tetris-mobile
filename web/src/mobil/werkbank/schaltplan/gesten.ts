// Die Gesten des Schaltplans als reine Rechnung (kapitel-1.md 2.4). „Bild“ sind
// Punkte auf der Fläche in pt, „Welt“ die Koordinaten der Zeichnung; dazwischen
// liegt die Sicht. Alle Maße kommen aus touch.ts.
//
// Lernschutz: Gefangen wird nur der nächste Anschluss, ob er passt oder nicht.
import { touch } from "../../theme/touch";
import type { Punkt } from "./netzliste";

export interface Sicht {
  zoom: number;
  x: number;
  y: number;
}

export interface Flaeche {
  breite: number;
  hoehe: number;
}

export const zuWelt = (s: Sicht, p: Punkt): Punkt => ({
  x: (p.x - s.x) / s.zoom,
  y: (p.y - s.y) / s.zoom,
});

export const zuBild = (s: Sicht, p: Punkt): Punkt => ({
  x: p.x * s.zoom + s.x,
  y: p.y * s.zoom + s.y,
});

const abstand = (a: Punkt, b: Punkt) => Math.hypot(a.x - b.x, a.y - b.y);

// --- Treffen und Fangen ----------------------------------------------------

/** Der nächste Mittelpunkt im Umkreis von `radius` pt auf dem Bildschirm. */
function naechster<T extends Punkt>(
  punkte: readonly T[],
  welt: Punkt,
  zoom: number,
  radius: number,
): T | undefined {
  let beste: T | undefined;
  let weite = radius;
  for (const punkt of punkte) {
    const d = abstand(punkt, welt) * zoom;
    if (d <= weite) {
      beste = punkt;
      weite = d;
    }
  }
  return beste;
}

/** Trefferfläche eines Pins: 44 pt auf dem Bildschirm bei jedem Zoom. */
export const trefferPin = <T extends Punkt>(
  pins: readonly T[],
  welt: Punkt,
  zoom: number,
) => naechster(pins, welt, zoom, touch["pin-hit"] / 2);

/** Fang am Ende eines gezogenen Drahts. */
export const fang = <T extends Punkt>(
  pins: readonly T[],
  welt: Punkt,
  zoom: number,
) => naechster(pins, welt, zoom, touch["snap-radius"]);

/** Unter diesem Zoom wird nicht verdrahtet: Ein Tipp holt 100 %. */
export const beiTipp = (zoom: number): "waehlen" | "Zoom auf 100 %" =>
  zoom < touch["zoom-edit-min"] ? "Zoom auf 100 %" : "waehlen";

/** Abstand eines Punkts zu einer Strecke, für den Tipp auf einen Draht. */
export function zurStrecke(p: Punkt, von: Punkt, nach: Punkt): number {
  const dx = nach.x - von.x;
  const dy = nach.y - von.y;
  const l = dx * dx + dy * dy;
  const t =
    l === 0
      ? 0
      : Math.max(0, Math.min(1, ((p.x - von.x) * dx + (p.y - von.y) * dy) / l));
  return abstand(p, { x: von.x + t * dx, y: von.y + t * dy });
}

// --- Sicht -------------------------------------------------------------------

export const grenzeZoom = (zoom: number, max: number) =>
  Math.max(touch["zoom-min"], Math.min(max, zoom));

/** Zoomt so, dass der Weltpunkt unter `an` liegen bleibt. */
export function zoomAn(
  sicht: Sicht,
  an: Punkt,
  zoom: number,
  max: number,
): Sicht {
  const neu = grenzeZoom(zoom, max);
  const welt = zuWelt(sicht, an);
  return { zoom: neu, x: an.x - welt.x * neu, y: an.y - welt.y * neu };
}

/** Zwei Finger: Abstand bestimmt den Zoom, die Mitte verschiebt. */
export function zweiFinger(
  sicht: Sicht,
  vorher: readonly [Punkt, Punkt],
  nachher: readonly [Punkt, Punkt],
  max: number,
): Sicht {
  const mitte = ([a, b]: readonly [Punkt, Punkt]) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });
  const alt = mitte(vorher);
  const neu = mitte(nachher);
  const weite = abstand(...vorher);
  const faktor = weite > 0 ? abstand(...nachher) / weite : 1;
  const gezoomt = zoomAn(sicht, alt, sicht.zoom * faktor, max);
  return {
    ...gezoomt,
    x: gezoomt.x + neu.x - alt.x,
    y: gezoomt.y + neu.y - alt.y,
  };
}

/** Die ganze Zeichnung mittig, höchstens in 100 %. */
export function einpassen(
  kaesten: readonly (Punkt & Flaeche)[],
  flaeche: Flaeche,
  rand = 16,
): Sicht {
  // Die Taster der Eingänge sind mindestens 44 pt groß und ragen bei kleinem
  // Zoom über ihren Kasten hinaus. Links liegt dort die Wischkante.
  const links0 =
    rand +
    Math.max(
      0,
      (touch["target-min"] - touch["io-size"] * touch["zoom-min"]) / 2,
    );
  if (kaesten.length === 0) return { zoom: 1, x: links0, y: rand };
  const links = Math.min(...kaesten.map((k) => k.x));
  const oben = Math.min(...kaesten.map((k) => k.y));
  const breite = Math.max(...kaesten.map((k) => k.x + k.breite)) - links;
  const hoehe = Math.max(...kaesten.map((k) => k.y + k.hoehe)) - oben;
  const zoom = grenzeZoom(
    Math.min(
      (flaeche.breite - links0 - rand) / breite,
      (flaeche.hoehe - 2 * rand) / hoehe,
    ),
    1,
  );
  // Passt es auch bei 50 % nicht, beginnt die Zeichnung links oben.
  const versatz = (
    vorn: number,
    platz: number,
    groesse: number,
    start: number,
  ) => Math.max(vorn, (platz - groesse * zoom) / 2) - start * zoom;
  return {
    zoom,
    x: versatz(links0, flaeche.breite, breite, links),
    y: versatz(rand, flaeche.hoehe, hoehe, oben),
  };
}

/** Wie schnell die Fläche am Rand mitrollt, in pt je Sekunde. */
export function rollen(finger: Punkt, flaeche: Flaeche): Punkt {
  const rand = touch["edge-pan"];
  const achse = (p: number, laenge: number) => {
    const tief =
      p < rand ? rand - p : p > laenge - rand ? laenge - rand - p : 0;
    return Math.max(-1, Math.min(1, tief / rand)) * touch["edge-pan-speed"];
  };
  return {
    x: achse(finger.x, flaeche.breite),
    y: achse(finger.y, flaeche.hoehe),
  };
}

export const rollSchritt = (tempo: Punkt, ms: number): Punkt => ({
  x: (tempo.x * ms) / 1000,
  y: (tempo.y * ms) / 1000,
});

/** Mittelpunkt der Lupe: über dem Finger, am oberen Rand daneben. */
export function lupenOrt(finger: Punkt, flaeche: Flaeche): Punkt {
  const halb = touch["loupe-size"] / 2;
  const weg = touch["loupe-offset"];
  const innen = (p: number, laenge: number) =>
    Math.max(halb, Math.min(laenge - halb, p));
  if (finger.y - weg - halb >= 0) {
    return { x: innen(finger.x, flaeche.breite), y: finger.y - weg };
  }
  return {
    x: finger.x < flaeche.breite / 2 ? finger.x + weg : finger.x - weg,
    y: innen(finger.y, flaeche.hoehe),
  };
}

// --- Ein oder zwei Finger ----------------------------------------------------

/** Worauf der Finger lag. */
export type Ziel =
  | { art: "pin"; schluessel: string }
  | { art: "teil"; id: string; ecke: Punkt }
  /** Der Körper eines Rahmenpins (Taster, Lampe); `lage`: sein Pin. */
  | { art: "rahmen"; schluessel: string; lage: Punkt }
  | { art: "netz"; netz: number; bei: Punkt }
  | { art: "leer" };

export type Geste =
  | { art: "ruhe"; leerGetippt?: number }
  | {
      art: "gedrueckt";
      finger: number;
      start: Punkt;
      ziel: Ziel;
      zuvor?: number;
      /** Lange gedrückt: Loslassen öffnet das Menü, Ziehen zieht trotzdem. */
      lang?: true;
    }
  | { art: "draht"; finger: number; von: string; bild: Punkt }
  | {
      art: "teil";
      finger: number;
      id: string;
      start: Punkt;
      ecke: Punkt;
      bild: Punkt;
    }
  /** Ein Rahmenpin gleitet entlang seines Rands. */
  | {
      art: "rahmen";
      finger: number;
      schluessel: string;
      start: Punkt;
      lage: Punkt;
      bild: Punkt;
    }
  | { art: "schwenk"; finger: number; bild: Punkt }
  | { art: "zwei"; finger: [number, number]; bild: [Punkt, Punkt] }
  /** Nichts mehr, bis alle Finger oben sind (nach langem Druck). */
  | { art: "verbraucht"; finger: number };

export type Ereignis =
  | { art: "ab"; finger: number; bild: Punkt; ziel: Ziel }
  | { art: "zug"; finger: number; bild: Punkt }
  | { art: "auf"; finger: number; bild: Punkt; zeit: number }
  | { art: "abbruch"; finger: number }
  | { art: "lang" };

export type Wirkung =
  | { art: "tipp"; ziel: Ziel; bild: Punkt }
  | { art: "doppeltipp"; bild: Punkt }
  | { art: "draht-los"; von: string; bild: Punkt }
  | { art: "teil-los"; id: string; ecke: Punkt }
  | { art: "rahmen-los"; schluessel: string; y: number }
  | { art: "menue"; id: string }
  | { art: "schwenk"; dx: number; dy: number }
  | {
      art: "zwei";
      vorher: [Punkt, Punkt];
      nachher: [Punkt, Punkt];
    };

export const RUHE: Geste = { art: "ruhe" };

/** Wohin der gezogene Baustein gerade gehört, in Weltkoordinaten. */
export const teilEcke = (
  geste: Extract<Geste, { art: "teil" }>,
  zoom: number,
): Punkt => ({
  x: geste.ecke.x + (geste.bild.x - geste.start.x) / zoom,
  y: geste.ecke.y + (geste.bild.y - geste.start.y) / zoom,
});

/** Wohin der gezogene Rahmenpin gehört: nur die Höhe folgt dem Finger. */
export const rahmenHoehe = (
  geste: Extract<Geste, { art: "rahmen" }>,
  zoom: number,
): number => geste.lage.y + (geste.bild.y - geste.start.y) / zoom;

export function geste(
  zustand: Geste,
  e: Ereignis,
  zoom: number,
): [Geste, Wirkung?] {
  if (e.art === "lang") {
    if (zustand.art !== "gedrueckt") return [zustand];
    // Ein Baustein bleibt greifbar: Halten und dann Ziehen zieht ihn.
    return zustand.ziel.art === "teil"
      ? [{ ...zustand, lang: true }]
      : [{ art: "verbraucht", finger: zustand.finger }];
  }
  if (e.art === "ab") {
    if (zustand.art === "ruhe") {
      return [
        {
          art: "gedrueckt",
          finger: e.finger,
          start: e.bild,
          ziel: e.ziel,
          zuvor: zustand.leerGetippt,
        },
      ];
    }
    // Der zweite Finger bricht ab, was der erste vorhatte: Zoomen und Schieben.
    if (zustand.art === "zwei" || zustand.art === "verbraucht") {
      return [zustand];
    }
    const erster = zustand.art === "gedrueckt" ? zustand.start : zustand.bild;
    return [
      {
        art: "zwei",
        finger: [zustand.finger, e.finger],
        bild: [erster, e.bild],
      },
    ];
  }
  if (zustand.art === "ruhe") return [zustand];
  if (zustand.art === "zwei") {
    const i = zustand.finger.indexOf(e.finger);
    if (i < 0) return [zustand];
    if (e.art !== "zug") {
      // Der übrige Finger schiebt weiter, verbindet aber nichts.
      return [
        {
          art: "schwenk",
          finger: zustand.finger[1 - i],
          bild: zustand.bild[1 - i],
        },
      ];
    }
    const bild: [Punkt, Punkt] = [...zustand.bild];
    bild[i] = e.bild;
    return [
      { ...zustand, bild },
      { art: "zwei", vorher: zustand.bild, nachher: bild },
    ];
  }
  if (e.finger !== zustand.finger) return [zustand];
  if (e.art === "abbruch") return [RUHE];

  if (e.art === "zug") {
    switch (zustand.art) {
      case "gedrueckt": {
        const { start, ziel, finger } = zustand;
        if (abstand(start, e.bild) <= touch["drag-slop"]) return [zustand];
        // Zu klein zum Verdrahten: Dann schiebt auch ein Pin nur die Fläche.
        if (ziel.art === "pin" && beiTipp(zoom) === "waehlen") {
          return [{ art: "draht", finger, von: ziel.schluessel, bild: e.bild }];
        }
        if (ziel.art === "rahmen") {
          return [
            {
              art: "rahmen",
              finger,
              schluessel: ziel.schluessel,
              start,
              lage: ziel.lage,
              bild: e.bild,
            },
          ];
        }
        if (ziel.art === "teil") {
          return [
            {
              art: "teil",
              finger,
              id: ziel.id,
              start,
              ecke: ziel.ecke,
              bild: e.bild,
            },
          ];
        }
        return [
          { art: "schwenk", finger, bild: e.bild },
          { art: "schwenk", dx: e.bild.x - start.x, dy: e.bild.y - start.y },
        ];
      }
      case "schwenk":
        return [
          { ...zustand, bild: e.bild },
          {
            art: "schwenk",
            dx: e.bild.x - zustand.bild.x,
            dy: e.bild.y - zustand.bild.y,
          },
        ];
      case "draht":
      case "teil":
      case "rahmen":
        return [{ ...zustand, bild: e.bild }];
      default:
        return [zustand];
    }
  }

  switch (zustand.art) {
    case "gedrueckt": {
      if (zustand.lang && zustand.ziel.art === "teil") {
        return [RUHE, { art: "menue", id: zustand.ziel.id }];
      }
      if (zustand.ziel.art === "leer") {
        const doppelt =
          zustand.zuvor !== undefined &&
          e.zeit - zustand.zuvor <= touch["double-tap"];
        return doppelt
          ? [RUHE, { art: "doppeltipp", bild: e.bild }]
          : [
              { art: "ruhe", leerGetippt: e.zeit },
              { art: "tipp", ziel: zustand.ziel, bild: e.bild },
            ];
      }
      return [RUHE, { art: "tipp", ziel: zustand.ziel, bild: e.bild }];
    }
    case "draht":
      return [RUHE, { art: "draht-los", von: zustand.von, bild: e.bild }];
    case "teil":
      return [
        RUHE,
        {
          art: "teil-los",
          id: zustand.id,
          ecke: teilEcke({ ...zustand, bild: e.bild }, zoom),
        },
      ];
    case "rahmen":
      return [
        RUHE,
        {
          art: "rahmen-los",
          schluessel: zustand.schluessel,
          y: rahmenHoehe({ ...zustand, bild: e.bild }, zoom),
        },
      ];
    default:
      return [RUHE];
  }
}
