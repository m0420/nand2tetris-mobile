// Das fertige Bild des Schaltplans und die Prüfung seiner Regeln (Plan
// h-hardware-simulator.md, Abschnitt 3). `pruefeGeometrie` misst nur am Bild,
// nicht an der Führung, und nimmt deshalb auch nicht gerasterte Bilder.
import type { Lagen, Punkt } from "./netzliste";

/** Punktraster der Fläche in pt (kapitel-1.md 2.4). */
export const RASTER = 16;

/** Mindestmaße aus den Regeln 1, 4, 5 und 7, in pt. */
export const MASSE = {
  stummel: 8,
  kreuzungsAbstand: 12,
  abstand: 16,
} as const;

export interface Kasten {
  x: number;
  y: number;
  breite: number;
  hoehe: number;
}

export interface Segment {
  netz: number;
  von: Punkt;
  bis: Punkt;
}

export interface BildPin extends Punkt {
  /** Kante, an der der Pin sitzt; die Leitung kommt von dieser Seite. */
  seite: "links" | "rechts";
  name: string;
  breite: number;
  /** Index in `Netzliste.netze`; `null`, wenn der Pin offen ist. */
  netz: number | null;
}

export interface BildBaustein extends Kasten {
  id: string;
  name: string;
  pins: BildPin[];
}

/** Blase eines Chip-Eingangs oder -Ausgangs am Rahmen. */
export interface BildAnschluss extends Kasten {
  art: "eingang" | "ausgang";
  pin: BildPin;
}

/** Beschriftung an einem Pin: Namensschild, Fahne oder Konstantenmarke. */
export interface Schild {
  netz: number;
  pin: Punkt;
  text: string;
  kasten: Kasten;
}

export interface Marke {
  text: string;
  kasten: Kasten;
}

export interface Bild {
  bausteine: BildBaustein[];
  anschluesse: BildAnschluss[];
  segmente: Segment[];
  /** Abzweige (T) mit Punkt. */
  punkte: (Punkt & { netz: number })[];
  kreuzungen: (Punkt & { netze: [number, number] })[];
  /** Kennfarbe 1 bis 5 je Netz, `null` für ungefärbt. */
  farben: (number | null)[];
  schilder: Schild[];
  fahnen: Schild[];
  konstanten: Schild[];
  /** Busteile am Pin. */
  marken: Marke[];
  /** Lagen aller Bausteine; K4 speichert sie. */
  lagen: Lagen;
  /** Lagen der Rahmenpins, Schlüssel `ein:a` oder `aus:out`; gespeichert wie `lagen`. */
  rahmen: Lagen;
}

export type Regel =
  | "schraeg"
  | "im-baustein"
  | "durch-beschriftung"
  | "pin-anfahrt"
  | "ueberschiessen"
  | "ueberlappung"
  | "beruehrung"
  | "kreuzung-zu-nah"
  | "gleiche-farbe"
  | "kreuzung-ohne-schild"
  | "zu-eng"
  | "vierer-knoten"
  | "abzweig-ohne-punkt"
  | "punkt-auf-kreuzung"
  | "bausteine-ueberlappen"
  | "beschriftung-ueberlappt"
  | "offener-pin"
  | "getrennt"
  | "punkt-ohne-abzweig";

export interface Verstoss {
  regel: Regel;
  ort: string;
}

const EPS = 0.001;
const gleich = (a: number, b: number) => Math.abs(a - b) < EPS;
const selberPunkt = (a: Punkt, b: Punkt) =>
  gleich(a.x, b.x) && gleich(a.y, b.y);
const ort = (p: Punkt) => `${p.x},${p.y}`;

interface Lauf {
  netz: number;
  waagrecht: boolean;
  /** y bei waagrechten, x bei senkrechten Segmenten. */
  linie: number;
  a: number;
  b: number;
  von: Punkt;
  bis: Punkt;
}

/** Liegt `p` auf dem Segment (Enden eingeschlossen)? */
function auf(l: Lauf, p: Punkt): boolean {
  const [quer, laengs] = l.waagrecht ? [p.y, p.x] : [p.x, p.y];
  return gleich(quer, l.linie) && laengs >= l.a - EPS && laengs <= l.b + EPS;
}

const istEnde = (l: Lauf, p: Punkt) =>
  selberPunkt(l.von, p) || selberPunkt(l.bis, p);

/** Schneidet das Segment das offene Innere des Kastens? */
function durch(l: Lauf, k: Kasten): boolean {
  const [qa, qb, la, lb] = l.waagrecht
    ? [k.y, k.y + k.hoehe, k.x, k.x + k.breite]
    : [k.x, k.x + k.breite, k.y, k.y + k.hoehe];
  return (
    l.linie > qa + EPS &&
    l.linie < qb - EPS &&
    Math.min(l.b, lb) - Math.max(l.a, la) > EPS
  );
}

const drin = (k: Kasten, p: Punkt) =>
  p.x >= k.x - EPS &&
  p.x <= k.x + k.breite + EPS &&
  p.y >= k.y - EPS &&
  p.y <= k.y + k.hoehe + EPS;

/**
 * Ragt das Segment in einen Baustein, läuft es an seiner Kante entlang oder
 * endet es dort anderswo als an einem Pin?
 */
function beruehrtBaustein(
  l: Lauf,
  k: Kasten & { pins?: BildPin[]; pin?: BildPin },
): boolean {
  const [qa, qb, la, lb] = l.waagrecht
    ? [k.y, k.y + k.hoehe, k.x, k.x + k.breite]
    : [k.x, k.x + k.breite, k.y, k.y + k.hoehe];
  const entlang =
    l.linie >= qa - EPS &&
    l.linie <= qb + EPS &&
    Math.min(l.b, lb) - Math.max(l.a, la) > EPS;
  const pins = k.pins ?? (k.pin ? [k.pin] : []);
  return (
    entlang ||
    [l.von, l.bis].some(
      (p) => drin(k, p) && !pins.some((q) => selberPunkt(q, p)),
    )
  );
}

/** Abstand zweier Kästen: größerer der beiden Achsenabstände. */
const abstand = (a: Kasten, b: Kasten) =>
  Math.max(
    a.x - (b.x + b.breite),
    b.x - (a.x + a.breite),
    a.y - (b.y + b.hoehe),
    b.y - (a.y + a.hoehe),
  );

export function pruefeGeometrie(bild: Bild): Verstoss[] {
  const verstoesse: Verstoss[] = [];
  const melde = (regel: Regel, wo: string) =>
    verstoesse.push({ regel, ort: wo });

  const laeufe: Lauf[] = [];
  for (const { netz, von, bis } of bild.segmente) {
    const waagrecht = gleich(von.y, bis.y);
    if (waagrecht === gleich(von.x, bis.x)) {
      melde("schraeg", `${ort(von)} → ${ort(bis)}`);
      continue;
    }
    const [p, q] = waagrecht ? [von.x, bis.x] : [von.y, bis.y];
    laeufe.push({
      netz,
      waagrecht,
      linie: waagrecht ? von.y : von.x,
      a: Math.min(p, q),
      b: Math.max(p, q),
      von,
      bis,
    });
  }

  const kaesten: Kasten[] = [...bild.bausteine, ...bild.anschluesse];
  const schriften = [
    ...bild.schilder,
    ...bild.fahnen,
    ...bild.konstanten,
    ...bild.marken,
  ].map((s) => s.kasten);
  const pins: BildPin[] = [
    ...bild.bausteine.flatMap((b) => b.pins),
    ...bild.anschluesse.map((a) => a.pin),
  ];
  const marken = [...bild.fahnen, ...bild.konstanten];

  // Regel 1: nichts ragt in Bausteine oder Beschriftungen.
  for (const l of laeufe) {
    for (const k of kaesten) {
      if (beruehrtBaustein(l, k)) {
        melde("im-baustein", `${ort(l.von)} → ${ort(l.bis)}`);
      }
    }
    for (const k of schriften) {
      if (durch(l, k)) {
        melde("durch-beschriftung", `${ort(l.von)} → ${ort(l.bis)}`);
      }
    }
  }

  // Regeln 1 und 2: Anfahrt, Ende und Vollständigkeit an den Pins.
  for (const pin of pins) {
    const marke = marken.some(
      (m) => m.netz === pin.netz && selberPunkt(m.pin, pin),
    );
    let angeschlossen = false;
    for (const l of laeufe) {
      if (!auf(l, pin)) continue;
      if (l.netz !== pin.netz) {
        melde("beruehrung", `fremde Leitung am Pin ${ort(pin)}`);
        continue;
      }
      if (!istEnde(l, pin)) {
        melde("ueberschiessen", `über den Pin ${ort(pin)}`);
        continue;
      }
      angeschlossen = true;
      const fern = selberPunkt(l.von, pin) ? l.bis : l.von;
      const nachAussen =
        pin.seite === "links"
          ? pin.x - fern.x >= MASSE.stummel - EPS
          : fern.x - pin.x >= MASSE.stummel - EPS;
      if (!l.waagrecht || !nachAussen) {
        melde("pin-anfahrt", `Pin ${ort(pin)}`);
      }
    }
    if (pin.netz !== null && !angeschlossen && !marke) {
      melde("offener-pin", `Pin ${ort(pin)}`);
    }
  }

  // Regel 2: jedes Segmentende ist Pin, Knick, Abzweig oder Stummel einer Marke.
  for (const l of laeufe) {
    for (const ende of [l.von, l.bis]) {
      if (pins.some((p) => selberPunkt(p, ende))) continue;
      if (laeufe.some((o) => o !== l && o.netz === l.netz && auf(o, ende))) {
        continue;
      }
      const anderes = ende === l.von ? l.bis : l.von;
      if (marken.some((m) => selberPunkt(m.pin, anderes))) continue;
      melde("ueberschiessen", `freies Ende ${ort(ende)}`);
    }
  }

  // Regeln 3, 4 und 5: je zwei Segmente verschiedener Netze.
  const kreuzungen: { p: Punkt; a: number; b: number }[] = [];
  for (let i = 0; i < laeufe.length; i++) {
    for (let j = i + 1; j < laeufe.length; j++) {
      const s = laeufe[i];
      const t = laeufe[j];
      if (s.netz === t.netz) continue;
      if (s.waagrecht === t.waagrecht) {
        const d = Math.abs(s.linie - t.linie);
        const gemeinsam = Math.min(s.b, t.b) - Math.max(s.a, t.a);
        if (d < EPS) {
          if (gemeinsam > EPS) melde("ueberlappung", ort(t.von));
          else if (gemeinsam > -EPS) melde("beruehrung", ort(t.von));
          else if (-gemeinsam < MASSE.abstand - EPS) {
            melde("zu-eng", ort(t.von));
          }
        } else if (d < MASSE.abstand - EPS && gemeinsam > -EPS) {
          melde("zu-eng", ort(t.von));
        }
        continue;
      }
      const [h, v] = s.waagrecht ? [s, t] : [t, s];
      const p = { x: v.linie, y: h.linie };
      if (!auf(h, p) || !auf(v, p)) continue;
      if (istEnde(h, p) || istEnde(v, p)) melde("beruehrung", ort(p));
      else kreuzungen.push({ p, a: h.netz, b: v.netz });
    }
  }

  const besondere = (netz: number): Punkt[] => [
    ...laeufe.filter((l) => l.netz === netz).flatMap((l) => [l.von, l.bis]),
    ...pins.filter((p) => p.netz === netz),
  ];
  for (const { p, a, b } of kreuzungen) {
    const nah = [...besondere(a), ...besondere(b)].some(
      (q) => Math.hypot(q.x - p.x, q.y - p.y) < MASSE.kreuzungsAbstand - EPS,
    );
    if (nah) melde("kreuzung-zu-nah", ort(p));
    const [fa, fb] = [bild.farben[a], bild.farben[b]];
    if (fa == null || fb == null || fa === fb) melde("gleiche-farbe", ort(p));
    for (const netz of [a, b]) {
      const ohne = pins.some(
        (pin) =>
          pin.netz === netz &&
          !bild.schilder.some(
            (s) => s.netz === netz && selberPunkt(s.pin, pin),
          ),
      );
      if (ohne) melde("kreuzung-ohne-schild", ort(p));
    }
    if (bild.punkte.some((q) => selberPunkt(q, p))) {
      melde("punkt-auf-kreuzung", ort(p));
    }
  }

  // Richtungen, in die ein Netz von `p` aus weiterläuft.
  const arme = (netz: number, p: Punkt): number => {
    const richtungen = new Set<string>();
    for (const o of laeufe) {
      if (o.netz !== netz || !auf(o, p)) continue;
      const laengs = o.waagrecht ? p.x : p.y;
      const achse = o.waagrecht ? "w" : "s";
      if (laengs > o.a + EPS) richtungen.add(`${achse}-`);
      if (laengs < o.b - EPS) richtungen.add(`${achse}+`);
    }
    return richtungen.size;
  };

  // Regel 6: Abzweige als T mit Punkt, nie vier Arme.
  for (const punkt of bild.punkte) {
    if (arme(punkt.netz, punkt) < 3) melde("punkt-ohne-abzweig", ort(punkt));
  }
  const gesehen = new Set<string>();
  for (const l of laeufe) {
    for (const p of [l.von, l.bis]) {
      const schluessel = `${l.netz}:${ort(p)}`;
      if (gesehen.has(schluessel)) continue;
      gesehen.add(schluessel);
      const zahl = arme(l.netz, p);
      if (zahl > 3) melde("vierer-knoten", ort(p));
      if (zahl === 3 && !bild.punkte.some((q) => selberPunkt(q, p))) {
        melde("abzweig-ohne-punkt", ort(p));
      }
    }
  }
  // Ein Kreuz innerhalb eines Netzes hat kein Segmentende am Knoten.
  for (const h of laeufe.filter((l) => l.waagrecht)) {
    for (const v of laeufe.filter((l) => !l.waagrecht && l.netz === h.netz)) {
      const p = { x: v.linie, y: h.linie };
      if (auf(h, p) && auf(v, p) && !istEnde(h, p) && !istEnde(v, p)) {
        melde("vierer-knoten", ort(p));
      }
    }
  }

  // Regel 2: Die Leitungen eines Netzes hängen an allen seinen Pins zusammen.
  const wurzel = laeufe.map((_, i) => i);
  const finde = (i: number): number => {
    if (wurzel[i] !== i) wurzel[i] = finde(wurzel[i]);
    return wurzel[i];
  };
  const trifft = (l: Lauf, o: Lauf) => {
    if (l.waagrecht === o.waagrecht) return auf(l, o.von) || auf(l, o.bis);
    const [h, v] = l.waagrecht ? [l, o] : [o, l];
    const p = { x: v.linie, y: h.linie };
    return auf(h, p) && auf(v, p);
  };
  for (let i = 0; i < laeufe.length; i++) {
    for (let j = i + 1; j < laeufe.length; j++) {
      const [s, t] = [laeufe[i], laeufe[j]];
      if (s.netz === t.netz && (trifft(s, t) || trifft(t, s))) {
        wurzel[finde(i)] = finde(j);
      }
    }
  }
  const stueck = new Map<number, number>();
  for (const pin of pins) {
    if (pin.netz === null) continue;
    if (marken.some((m) => m.netz === pin.netz && selberPunkt(m.pin, pin))) {
      continue;
    }
    const i = laeufe.findIndex((l) => l.netz === pin.netz && auf(l, pin));
    if (i < 0) continue;
    const bisher = stueck.get(pin.netz);
    if (bisher === undefined) stueck.set(pin.netz, finde(i));
    else if (bisher !== finde(i)) melde("getrennt", `Pin ${ort(pin)}`);
  }

  // Regel 7 und saubere Beschriftung.
  for (let i = 0; i < kaesten.length; i++) {
    for (let j = i + 1; j < kaesten.length; j++) {
      if (abstand(kaesten[i], kaesten[j]) < MASSE.abstand - EPS) {
        melde("bausteine-ueberlappen", ort(kaesten[j]));
      }
    }
  }
  for (let i = 0; i < schriften.length; i++) {
    const s = schriften[i];
    const liegtAuf = (k: Kasten) => abstand(s, k) < -EPS;
    if (kaesten.some(liegtAuf) || schriften.slice(i + 1).some(liegtAuf)) {
      melde("beschriftung-ueberlappt", ort(s));
    }
  }

  return verstoesse;
}
