// Die Gesten des Schaltplans als reine Rechnung (kapitel-1.md 2.4), in Punkten
// auf der Fläche. Alle Maße kommen aus touch.ts.
//
// Lernschutz: Gefangen wird nur der nächste Anschluss, ob er passt oder nicht.
import { touch } from "../../theme/touch";
import {
  type Flaeche,
  type Kasten,
  type Ort,
  type Ortsplan,
  type Punkt,
  SCHIENE,
  type Sicht,
  zuWelt,
} from "../../ui/leitung";

const abstand = (a: Punkt, b: Punkt) => Math.hypot(a.x - b.x, a.y - b.y);

const innen = (k: Kasten, p: Punkt) =>
  p.x >= k.x && p.x <= k.x + k.breite && p.y >= k.y && p.y <= k.y + k.hoehe;

// --- Treffen und Fangen ----------------------------------------------------

/** Worauf der Finger liegt. */
export type Ziel =
  | { art: "pin"; schluessel: string }
  /** Eine Kachel am Rand; ihr Pin hat denselben Schlüssel. */
  | { art: "kachel"; schluessel: string }
  | { art: "teil"; id: string }
  | { art: "leitung"; id: string }
  | { art: "leer" };

/**
 * Der Pin unter dem Finger. Nach außen reicht seine Fläche 44 pt weit um ihn
 * herum, nach innen nur ein Stück: Der Baustein selbst bleibt zum Ziehen da.
 */
export function pinBei(
  orte: ReadonlyMap<string, Ort>,
  p: Punkt,
): string | undefined {
  let beste: string | undefined;
  let weite = 1;
  for (const [schluessel, o] of orte) {
    const nachInnen = (p.x - o.x) * -o.richtung;
    const radius = nachInnen > 0 ? o.innen : touch["pin-hit"] * 0.6;
    if (radius === 0 && nachInnen > 0) continue;
    const d = Math.hypot(
      nachInnen / Math.max(1, radius),
      (p.y - o.y) / (touch["pin-hit"] / 2),
    );
    if (d <= weite) {
      weite = d;
      beste = schluessel;
    }
  }
  return beste;
}

/** Der Pin, auf dem ein gezogener Draht einrastet: der nächste im Umkreis. */
export function fang(
  orte: ReadonlyMap<string, Ort>,
  p: Punkt,
  ausser?: string,
): string | undefined {
  let beste: string | undefined;
  let weite: number = touch["snap-radius"];
  for (const [schluessel, o] of orte) {
    const d = abstand(o, p);
    if (schluessel !== ausser && d <= weite) {
      weite = d;
      beste = schluessel;
    }
  }
  return beste;
}

export function kachelBei(
  { kacheln }: Pick<Ortsplan, "kacheln">,
  orte: ReadonlyMap<string, Ort>,
  p: Punkt,
): string | undefined {
  for (const [schluessel, { oben, hoehe }] of kacheln) {
    const o = orte.get(schluessel);
    if (!o || p.y < oben || p.y > oben + hoehe) continue;
    if (o.richtung === 1 ? p.x <= o.x : p.x >= o.x) return schluessel;
  }
  return undefined;
}

export function zielBei(
  plan: Ortsplan,
  p: Punkt,
  leitungBei: (p: Punkt) => string | undefined,
): Ziel {
  // Die Kacheln liegen über allem.
  const kachel = kachelBei(plan, plan.orte, p);
  if (kachel) {
    // Der Punkt selbst ist der Pin, auch wo er auf der Kachel liegt.
    const o = plan.orte.get(kachel);
    const amPunkt = o && abstand(o, p) < touch["pin-dot"];
    return { art: amPunkt ? "pin" : "kachel", schluessel: kachel };
  }
  const pin = pinBei(plan.orte, p);
  if (pin) return { art: "pin", schluessel: pin };
  // Der zuletzt gezeichnete liegt oben.
  const teil = [...plan.kaesten].reverse().find(([, k]) => innen(k, p));
  if (teil) return { art: "teil", id: teil[0] };
  const id = leitungBei(p);
  return id ? { art: "leitung", id } : { art: "leer" };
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

/** Was zwischen den beiden Schienen frei ist, mit Luft für die Leitungen. */
export const mitte = (flaeche: Flaeche): Kasten => {
  const seite = SCHIENE + touch["part-gap"] * 0.7;
  const rand = touch["part-gap"] / 2;
  return {
    x: seite,
    y: rand,
    breite: Math.max(1, flaeche.breite - 2 * seite),
    hoehe: Math.max(1, flaeche.hoehe - 2 * rand),
  };
};

/** Alle Bausteine mittig zwischen den Schienen, höchstens in 100 %. */
export function einpassen(kaesten: readonly Kasten[], flaeche: Flaeche): Sicht {
  const platz = mitte(flaeche);
  if (kaesten.length === 0) {
    return {
      zoom: 1,
      x: platz.x + platz.breite / 2,
      y: platz.y + platz.hoehe / 2,
    };
  }
  const links = Math.min(...kaesten.map((k) => k.x));
  const oben = Math.min(...kaesten.map((k) => k.y));
  const breite = Math.max(...kaesten.map((k) => k.x + k.breite)) - links;
  const hoehe = Math.max(...kaesten.map((k) => k.y + k.hoehe)) - oben;
  const zoom = grenzeZoom(
    Math.min(platz.breite / breite, platz.hoehe / hoehe),
    1,
  );
  // Passt es auch bei 50 % nicht, beginnt die Zeichnung links oben.
  const versatz = (vorn: number, weit: number, groesse: number, ab: number) =>
    vorn + Math.max(0, (weit - groesse * zoom) / 2) - ab * zoom;
  return {
    zoom,
    x: versatz(platz.x, platz.breite, breite, links),
    y: versatz(platz.y, platz.hoehe, hoehe, oben),
  };
}

/**
 * Hält die Zeichnung im Bild: Passt sie hinein, bleibt sie ganz zu sehen; ist
 * sie größer, füllt sie immer mehr als die Hälfte der Fläche.
 */
export function haltImBild(
  sicht: Sicht,
  kaesten: readonly Kasten[],
  flaeche: Flaeche,
): Sicht {
  if (kaesten.length === 0) return sicht;
  const platz = mitte(flaeche);
  const halte = (
    lage: number,
    ab: number,
    bis: number,
    vorn: number,
    weit: number,
  ) => {
    const rest = Math.min((bis - ab) * sicht.zoom, weit * 0.6);
    const unten = vorn + rest - bis * sicht.zoom;
    const oben = vorn + weit - rest - ab * sicht.zoom;
    return Math.max(unten, Math.min(oben, lage));
  };
  return {
    zoom: sicht.zoom,
    x: halte(
      sicht.x,
      Math.min(...kaesten.map((k) => k.x)),
      Math.max(...kaesten.map((k) => k.x + k.breite)),
      platz.x,
      platz.breite,
    ),
    y: halte(
      sicht.y,
      Math.min(...kaesten.map((k) => k.y)),
      Math.max(...kaesten.map((k) => k.y + k.hoehe)),
      platz.y,
      platz.hoehe,
    ),
  };
}

/** Rückt die Sicht so wenig wie nötig, bis `k` (Welt) frei zu sehen ist. */
export function insBild(sicht: Sicht, k: Kasten, flaeche: Flaeche): Sicht {
  const platz = mitte(flaeche);
  const rueck = (lo: number, groesse: number, ab: number, weit: number) =>
    lo < ab || groesse > weit
      ? ab - lo
      : Math.min(0, ab + weit - (lo + groesse));
  return {
    ...sicht,
    x:
      sicht.x +
      rueck(
        k.x * sicht.zoom + sicht.x,
        k.breite * sicht.zoom,
        platz.x,
        platz.breite,
      ),
    y:
      sicht.y +
      rueck(
        k.y * sicht.zoom + sicht.y,
        k.hoehe * sicht.zoom,
        platz.y,
        platz.hoehe,
      ),
  };
}

/**
 * Hält einen gezogenen Baustein zwischen den Schienen. Die Kamera steht still,
 * solange etwas am Finger hängt: Am Rand bleibt der Baustein liegen.
 */
export function imFeld(k: Kasten, sicht: Sicht, flaeche: Flaeche): Punkt {
  const platz = mitte(flaeche);
  const halte = (
    p: number,
    groesse: number,
    ab: number,
    vorn: number,
    weit: number,
  ) => {
    const lo = (vorn - ab) / sicht.zoom;
    const hi = (vorn + weit - ab) / sicht.zoom - groesse;
    return Math.max(lo, Math.min(Math.max(lo, hi), p));
  };
  return {
    x: halte(k.x, k.breite, sicht.x, platz.x, platz.breite),
    y: halte(k.y, k.hoehe, sicht.y, platz.y, platz.hoehe),
  };
}

// --- Ein oder zwei Finger ----------------------------------------------------

export type Geste =
  | { art: "ruhe" }
  | {
      art: "gedrueckt";
      finger: number;
      start: Punkt;
      ziel: Ziel;
      /** Lange gedrückt: Eine Kachel lässt sich jetzt verschieben. */
      lang?: true;
    }
  | { art: "draht"; finger: number; von: string; bild: Punkt }
  | { art: "teil"; finger: number; id: string; start: Punkt; bild: Punkt }
  /** Eine Kachel gleitet entlang ihres Rands. */
  | {
      art: "ordnen";
      finger: number;
      schluessel: string;
      start: Punkt;
      bild: Punkt;
    }
  /** Die Kacheln einer Seite rollen, wenn nicht alle auf den Rand passen. */
  | { art: "rollen"; finger: number; schluessel: string; bild: Punkt }
  | { art: "schwenk"; finger: number; bild: Punkt }
  | { art: "zwei"; finger: [number, number]; bild: [Punkt, Punkt] }
  /** Nichts mehr, bis der Finger oben ist. */
  | { art: "verbraucht"; finger: number };

export type Ereignis =
  | { art: "ab"; finger: number; bild: Punkt; ziel: Ziel }
  | { art: "zug"; finger: number; bild: Punkt }
  | { art: "auf"; finger: number; bild: Punkt }
  | { art: "abbruch"; finger: number }
  | { art: "lang" };

export type Wirkung =
  | { art: "tipp"; ziel: Ziel; bild: Punkt }
  | { art: "draht-los"; von: string; bild: Punkt }
  | { art: "teil-los"; id: string }
  | { art: "geordnet" }
  | { art: "details"; id: string }
  | { art: "schwenk"; dx: number; dy: number }
  | { art: "rollen"; schluessel: string; dy: number }
  | { art: "zwei"; vorher: [Punkt, Punkt]; nachher: [Punkt, Punkt] };

export const RUHE: Geste = { art: "ruhe" };

/**
 * `rollt`: ob die Kacheln über den Rand hinausgehen. Dann rollt ein Zug nach
 * oben oder unten sie; ein Zug zur Mitte bleibt ein Draht.
 */
export function geste(
  zustand: Geste,
  e: Ereignis,
  rollt = false,
): [Geste, Wirkung?] {
  if (e.art === "lang") {
    return [zustand.art === "gedrueckt" ? { ...zustand, lang: true } : zustand];
  }
  if (e.art === "ab") {
    if (zustand.art === "ruhe") {
      return [
        {
          art: "gedrueckt",
          finger: e.finger,
          start: e.bild,
          ziel: e.ziel,
        },
      ];
    }
    if (zustand.art === "zwei" || zustand.art === "verbraucht") {
      return [zustand];
    }
    // Der zweite Finger bricht ab, was der erste vorhatte: Zoomen und Schieben.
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
        const [dx, dy] = [e.bild.x - start.x, e.bild.y - start.y];
        const bild = e.bild;
        if (ziel.art === "kachel") {
          const { schluessel } = ziel;
          if (zustand.lang) {
            return [{ art: "ordnen", finger, schluessel, start, bild }];
          }
          if (rollt && Math.abs(dy) > 1.5 * Math.abs(dx)) {
            return [{ art: "rollen", finger, schluessel, bild }];
          }
          return [{ art: "draht", finger, von: schluessel, bild }];
        }
        if (ziel.art === "pin") {
          return [{ art: "draht", finger, von: ziel.schluessel, bild }];
        }
        if (ziel.art === "teil") {
          return [{ art: "teil", finger, id: ziel.id, start, bild }];
        }
        return [
          { art: "schwenk", finger, bild },
          { art: "schwenk", dx, dy },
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
      case "rollen":
        return [
          { ...zustand, bild: e.bild },
          {
            art: "rollen",
            schluessel: zustand.schluessel,
            dy: e.bild.y - zustand.bild.y,
          },
        ];
      case "verbraucht":
        return [zustand];
      default:
        return [{ ...zustand, bild: e.bild }];
    }
  }

  switch (zustand.art) {
    case "gedrueckt": {
      const { ziel } = zustand;
      if (zustand.lang && ziel.art === "teil") {
        return [RUHE, { art: "details", id: ziel.id }];
      }
      // Wer eine Kachel hält und nicht zieht, hat es sich anders überlegt.
      if (zustand.lang && ziel.art === "kachel") return [RUHE];
      return [RUHE, { art: "tipp", ziel, bild: e.bild }];
    }
    case "draht":
      return [RUHE, { art: "draht-los", von: zustand.von, bild: e.bild }];
    case "teil":
      return [RUHE, { art: "teil-los", id: zustand.id }];
    case "ordnen":
      return [RUHE, { art: "geordnet" }];
    default:
      return [RUHE];
  }
}
