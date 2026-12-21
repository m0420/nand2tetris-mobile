// Leitungsführung des Schaltplans (Plan h-hardware-simulator.md, Abschnitt 3):
// Schichtung der Bausteine, Führung der Leitungen auf dem 16-pt-Raster,
// Kennfarben und Marken. Die Regeln gelten durch den Aufbau: Alles liegt auf
// dem Raster, jede Rasterkante gehört höchstens einem Netz, Stummel und Platz
// für Beschriftungen sind vor dem Führen belegt.
import { touch } from "../../theme/touch";
import {
  type Bild,
  type BildAnschluss,
  type BildBaustein,
  type BildPin,
  type Kasten,
  RASTER,
  type Schild,
  type Segment,
} from "./geometrie";
import { behalte, dsatur } from "./kennfarben";
import {
  type Baustein,
  kombinatorischeSchleife,
  type Lagen,
  type Netzliste,
  type Pin,
  type Punkt,
} from "./netzliste";

export const KENNFARBEN = 5;

const PIN_ABSTAND = touch["pin-pitch"];
const TEIL_BREITE = touch["part-width"];
const TEIL_ABSTAND = touch["part-gap"];
const aufRaster = (v: number) => Math.round(v / RASTER) * RASTER;
const rasterHoch = (v: number) => Math.ceil(v / RASTER) * RASTER;
// Blase (io-size) mit ihrem Mittelpunkt io-stub vor dem Anschlusspunkt.
const IO_BREITE = rasterHoch(touch["io-stub"] + touch["io-size"] / 2);
const IO_HOEHE = rasterHoch(touch["io-size"]);
// Auch bei kleinstem Zoom bleiben zwei Taster 44 pt auseinander.
const IO_ABSTAND = rasterHoch(touch["target-min"] / touch["zoom-min"]);

/** Geschätzte Breite in Fußnotenschrift (13 pt). */
const textBreite = (text: string) => 7 * text.length + 4;
const SCHRIFT_HOEHE = 14;
/**
 * Platz neben einer Bausteinseite für Stummel und Beschriftungen. Fest, damit
 * der Platzbedarf nicht an den Verbindungen hängt: Sonst würde ein neues Netz
 * mit langem Namen Bausteine verschieben (Regel 8).
 */
const ZONE = 4 * RASTER;
/** Breite eines Schilds; längere Namen kürzt die Anzeige mit „…“. */
const schildBreite = (text: string) => Math.min(textBreite(text), ZONE - 4);

// ---------------------------------------------------------------- Formen

/** Netzindex je Pin; `null` = offen. */
interface Belegung {
  ein: (number | null)[];
  aus: (number | null)[];
  teile: { ein: (number | null)[]; aus: (number | null)[] }[];
}

/** Ein Baustein mit seinem Platzbedarf, noch ohne Lage. */
interface Form {
  breite: number;
  hoehe: number;
  /** Platz für Stummel und Beschriftungen links und rechts. */
  links: number;
  rechts: number;
}

function belege(netzliste: Netzliste): Belegung {
  const offen = (pins: Pin[]) => pins.map((): number | null => null);
  const teile = netzliste.bausteine.map((b) => ({
    ein: offen(b.eingaenge),
    aus: offen(b.ausgaenge),
  }));
  const ein = offen(netzliste.eingaenge);
  const aus = offen(netzliste.ausgaenge);
  const index = new Map(netzliste.bausteine.map((b, i) => [b.id, i]));
  const teil = (id: string) => teile[index.get(id) as number];
  netzliste.netze.forEach((netz, n) => {
    const t = netz.treiber;
    if (t) (t.baustein === null ? ein : teil(t.baustein).aus)[t.pin] = n;
    for (const s of netz.senken) {
      (s.baustein === null ? aus : teil(s.baustein).ein)[s.pin] = n;
    }
  });
  return { ein, aus, teile };
}

/** `schrift`: Faktor der Beschriftungen bei großer Systemschrift. */
function formen(netzliste: Netzliste, schrift: number): Form[] {
  const laengste = (pins: Pin[]) =>
    Math.max(0, ...pins.map((p) => textBreite(p.name) * schrift));
  return netzliste.bausteine.map((b: Baustein, i) => ({
    breite: rasterHoch(
      Math.max(
        TEIL_BREITE,
        textBreite(b.name) * 1.4 * schrift + 2 * RASTER,
        laengste(b.eingaenge) + laengste(b.ausgaenge) + 3 * RASTER,
      ),
    ),
    hoehe:
      RASTER +
      PIN_ABSTAND * Math.max(1, b.eingaenge.length, b.ausgaenge.length),
    links: b.eingaenge.length > 0 ? ZONE : RASTER,
    rechts: b.ausgaenge.length > 0 ? ZONE : RASTER,
  }));
}

const pinHoehe = (i: number) => 2 * RASTER + i * PIN_ABSTAND;

/** Halten die Platzbedarfe zweier Bausteine einen Rasterpunkt Abstand? */
function frei(f: Form, p: Punkt, g: Form, q: Punkt): boolean {
  return (
    p.x - f.links >= q.x + g.breite + g.rechts + RASTER ||
    q.x - g.links >= p.x + f.breite + f.rechts + RASTER ||
    p.y >= q.y + g.hoehe + RASTER ||
    q.y >= p.y + f.hoehe + RASTER
  );
}

/** Nächster freier Rasterplatz zu `ziel`. */
function freierPlatz(
  form: Form,
  ziel: Punkt,
  belegt: { form: Form; lage: Punkt }[],
): Punkt {
  const start = { x: aufRaster(ziel.x), y: aufRaster(ziel.y) };
  for (let r = 0; ; r++) {
    for (let dx = -r; dx <= r; dx++) {
      const rest = r - Math.abs(dx);
      for (const dy of rest === 0 ? [0] : [rest, -rest]) {
        const p = { x: start.x + dx * RASTER, y: start.y + dy * RASTER };
        if (belegt.every((b) => frei(form, p, b.form, b.lage))) return p;
      }
    }
  }
}

/**
 * Erster freier Rasterplatz nahe `ziel`, dessen Platzbedarf ganz in `bereich`
 * liegt; `undefined`, wenn dort keiner frei ist.
 */
function freierPlatzIn(
  form: Form,
  ziel: Punkt,
  belegt: { form: Form; lage: Punkt }[],
  bereich: Bereich,
): Punkt | undefined {
  const links = bereich.x + form.links;
  const rechts = bereich.x + bereich.breite - form.breite - form.rechts;
  const unten = bereich.y + bereich.hoehe - form.hoehe;
  if (rechts < links || unten < bereich.y) return undefined;
  const innen = (p: Punkt) =>
    p.x >= links && p.x <= rechts && p.y >= bereich.y && p.y <= unten;
  const start = {
    x: aufRaster(Math.min(rechts, Math.max(links, ziel.x))),
    y: aufRaster(Math.min(unten, Math.max(bereich.y, ziel.y))),
  };
  const grenze = Math.ceil((bereich.breite + bereich.hoehe) / RASTER);
  for (let r = 0; r <= grenze; r++) {
    for (let dx = -r; dx <= r; dx++) {
      const rest = r - Math.abs(dx);
      for (const dy of rest === 0 ? [0] : [rest, -rest]) {
        const p = { x: start.x + dx * RASTER, y: start.y + dy * RASTER };
        if (innen(p) && belegt.every((b) => frei(form, p, b.form, b.lage))) {
          return p;
        }
      }
    }
  }
  return undefined;
}

/** Platzbedarf eines Rahmenpins: sein Kasten, davor Stummel und Schild. */
const rahmenForm = (art: BildAnschluss["art"]): Form => ({
  breite: IO_BREITE,
  hoehe: IO_HOEHE,
  links: art === "eingang" ? 0 : ZONE,
  rechts: art === "eingang" ? ZONE : 0,
});

/** Schlüssel eines Rahmenpins in `Bild.rahmen`. */
export const rahmenSchluessel = (art: BildAnschluss["art"], name: string) =>
  `${art === "eingang" ? "ein" : "aus"}:${name}`;

/**
 * Platz, auf den ein gezogener Baustein einrastet (Regel 7): frei von den
 * anderen Bausteinen und den Rahmenpins.
 */
export function raste(
  netzliste: Netzliste,
  lagen: Lagen,
  id: string,
  ziel: Punkt,
  schrift = 1,
  rahmen: readonly BildAnschluss[] = [],
): Punkt {
  const alle = formen(netzliste, schrift);
  const i = netzliste.bausteine.findIndex((b) => b.id === id);
  const belegt = [
    ...netzliste.bausteine.flatMap((b, j) =>
      j !== i && lagen[b.id] ? [{ form: alle[j], lage: lagen[b.id] }] : [],
    ),
    ...rahmen.map((a) => ({
      form: rahmenForm(a.art),
      lage: { x: a.x, y: a.y },
    })),
  ];
  return freierPlatz(alle[i], ziel, belegt);
}

/** Ecke des Kastens eines Rahmenpins, dessen Pin bei `p` liegt. */
const rahmenEcke = (art: BildAnschluss["art"], p: Punkt): Punkt => ({
  x: art === "eingang" ? p.x - IO_BREITE : p.x,
  y: p.y - IO_HOEHE / 2,
});

/** Was einem Rahmenpin im Weg stehen kann: Bausteine und andere Rahmenpins. */
interface Umgebung {
  belegt: { form: Form; lage: Punkt }[];
  /** Pins derselben Spalte; ihnen hält er `IO_ABSTAND` Abstand. */
  nachbarn: Punkt[];
}

/**
 * Nächste freie Höhe eines Rahmenpins in seiner Spalte (F1), auf dem Raster.
 * Er bewegt sich nur entlang des Rands, nie quer.
 */
function freieHoehe(
  art: BildAnschluss["art"],
  x: number,
  wunsch: number,
  { belegt, nachbarn }: Umgebung,
): number {
  const form = rahmenForm(art);
  const y0 = aufRaster(wunsch);
  const passt = (y: number) =>
    nachbarn.every((q) => Math.abs(q.y - y) >= IO_ABSTAND) &&
    belegt.every((b) => frei(form, rahmenEcke(art, { x, y }), b.form, b.lage));
  for (let r = 0; r < 400; r++) {
    for (const y of r === 0 ? [y0] : [y0 + r * RASTER, y0 - r * RASTER]) {
      if (passt(y)) return y;
    }
  }
  return y0;
}

const rahmenUmgebung = (
  netzliste: Netzliste,
  lagen: Lagen,
  schrift: number,
  anschluesse: readonly BildAnschluss[],
  ohne: string,
  art: BildAnschluss["art"],
): Umgebung => {
  const alle = formen(netzliste, schrift);
  return {
    belegt: netzliste.bausteine.flatMap((b, j) =>
      lagen[b.id] ? [{ form: alle[j], lage: lagen[b.id] }] : [],
    ),
    nachbarn: anschluesse
      .filter(
        (a) => a.art === art && rahmenSchluessel(a.art, a.pin.name) !== ohne,
      )
      .map((a) => a.pin),
  };
};

/**
 * Wohin ein gezogener Rahmenpin einrastet (F1): auf die freie Höhe nahe
 * `wunsch`, in seiner Spalte. `lagen` sind die Bausteine, `anschluesse` die
 * Rahmenpins, wie sie gerade liegen. Gibt den Punkt des Pins zurück.
 */
export function rasteRahmen(
  netzliste: Netzliste,
  lagen: Lagen,
  schluessel: string,
  wunsch: number,
  schrift: number,
  anschluesse: readonly BildAnschluss[],
): Punkt | undefined {
  const a = anschluesse.find(
    (b) => rahmenSchluessel(b.art, b.pin.name) === schluessel,
  );
  if (!a) return undefined;
  const umgebung = rahmenUmgebung(
    netzliste,
    lagen,
    schrift,
    anschluesse,
    schluessel,
    a.art,
  );
  return { x: a.pin.x, y: freieHoehe(a.art, a.pin.x, wunsch, umgebung) };
}

/**
 * Rahmenpins, die einem Baustein an seiner Lage im Weg stehen, rücken entlang
 * ihres Rands auf die nächste freie Höhe (F1). Die anderen bleiben, und kein
 * Baustein bewegt sich. Gibt nur die verschobenen Pins zurück, Schlüssel wie
 * `Bild.rahmen`.
 */
export function weiche(
  netzliste: Netzliste,
  lagen: Lagen,
  schrift: number,
  anschluesse: readonly BildAnschluss[],
): Lagen {
  const verschoben: Lagen = {};
  let jetzt = anschluesse.map((a) => ({ ...a, pin: { ...a.pin } }));
  for (const a of anschluesse) {
    const schluessel = rahmenSchluessel(a.art, a.pin.name);
    const umgebung = rahmenUmgebung(
      netzliste,
      lagen,
      schrift,
      jetzt,
      schluessel,
      a.art,
    );
    const form = rahmenForm(a.art);
    const ecke = rahmenEcke(a.art, a.pin);
    // Im Weg ist ein Teil erst, wenn es in Kasten, Stummel oder Schild ragt;
    // der Abstand, den `frei` verlangt, gilt nur für den neuen Platz.
    const imWeg = umgebung.belegt.some(
      ({ form: f, lage }) =>
        lage.x < ecke.x + form.breite + form.rechts &&
        ecke.x - form.links < lage.x + f.breite &&
        lage.y < ecke.y + form.hoehe &&
        ecke.y < lage.y + f.hoehe,
    );
    if (!imWeg) continue;
    const y = freieHoehe(a.art, a.pin.x, a.pin.y, umgebung);
    if (y === a.pin.y) continue;
    verschoben[schluessel] = { x: a.pin.x, y };
    jetzt = jetzt.map((b) =>
      b.pin.name === a.pin.name && b.art === a.art
        ? { ...b, pin: { ...b.pin, y } }
        : b,
    );
  }
  return verschoben;
}

// ------------------------------------------------------------- Schichtung

interface Knoten {
  /** Index des Bausteins oder Rahmenpins; -1 bei Platzhaltern langer Netze. */
  index: number;
  art: "teil" | "platzhalter" | "ein" | "aus";
  schicht: number;
  hoehe: number;
  y: number;
  /** Platz in der Spalte, während die Reihenfolge entsteht. */
  rang: number;
  /** Kanten in die Nachbarschicht; `von`/`zu` = Höhe des Pins im Knoten. */
  vor: Kante[];
  nach: Kante[];
}

interface Kante {
  a: Knoten;
  b: Knoten;
  von: number;
  zu: number;
}

/** Schicht je Baustein: längster Weg, Kreise an getakteten Teilen getrennt. */
function schichten(netzliste: Netzliste): number[] {
  const index = new Map(netzliste.bausteine.map((b, i) => [b.id, i]));
  const nach = netzliste.bausteine.map(() => new Set<number>());
  const getaktet: [number, number][] = [];
  for (const netz of netzliste.netze) {
    const von = netz.treiber?.baustein;
    if (!von) continue;
    for (const s of netz.senken) {
      if (s.baustein === null) continue;
      const a = index.get(von) as number;
      const b = index.get(s.baustein) as number;
      if (netzliste.bausteine[a].getaktet) getaktet.push([a, b]);
      else nach[a].add(b);
    }
  }
  const erreicht = (von: number, ziel: number) => {
    const offen = [von];
    const gesehen = new Set(offen);
    while (offen.length > 0) {
      const n = offen.pop() as number;
      if (n === ziel) return true;
      for (const m of nach[n]) {
        if (!gesehen.has(m)) {
          gesehen.add(m);
          offen.push(m);
        }
      }
    }
    return false;
  };
  for (const [a, b] of getaktet) if (!erreicht(b, a)) nach[a].add(b);

  const vor = netzliste.bausteine.map((): number[] => []);
  nach.forEach((ziele, a) => {
    for (const b of ziele) vor[b].push(a);
  });
  const schicht: number[] = netzliste.bausteine.map(() => 0);
  const bestimme = (i: number): number => {
    if (schicht[i] === 0) {
      schicht[i] = 1 + Math.max(0, ...vor[i].map(bestimme));
    }
    return schicht[i];
  };
  netzliste.bausteine.forEach((_, i) => {
    bestimme(i);
  });
  return schicht;
}

/** Kreuzungen zwischen den Kanten von `u` (oben) und `v` (unten). */
function kreuzen(u: Knoten, v: Knoten): number {
  let zahl = 0;
  for (const e of u.vor) {
    const p = ortQuelle(e);
    for (const f of v.vor) {
      if (p > ortQuelle(f)) zahl++;
    }
  }
  for (const e of u.nach) {
    const p = ortZiel(e);
    for (const f of v.nach) {
      if (p > ortZiel(f)) zahl++;
    }
  }
  return zahl;
}

/** Lage eines Kantenendes in seiner Spalte: Rang plus Höhe des Pins. */
const ortQuelle = (e: Kante) => e.a.rang + e.von / (e.a.hoehe + 1);
const ortZiel = (e: Kante) => e.b.rang + e.zu / (e.b.hoehe + 1);

const nummeriere = (spalte: Knoten[]) =>
  spalte.forEach((k, i) => {
    k.rang = i;
  });

function alleKreuzungen(spalten: Knoten[][]): number {
  spalten.forEach(nummeriere);
  let zahl = 0;
  for (const spalte of spalten) {
    const lagen = spalte
      .flatMap((k) => k.nach)
      .map((e) => [ortQuelle(e), ortZiel(e)]);
    for (let i = 0; i < lagen.length; i++) {
      for (let j = i + 1; j < lagen.length; j++) {
        if ((lagen[i][0] - lagen[j][0]) * (lagen[i][1] - lagen[j][1]) < 0) {
          zahl++;
        }
      }
    }
  }
  return zahl;
}

/** Reihenfolge je Spalte: Schwerpunkt, 8 Durchgänge, dann Nachbartausch. */
function ordne(spalten: Knoten[][]) {
  let beste = spalten.map((s) => [...s]);
  let wenigste = alleKreuzungen(spalten);
  for (let durchgang = 0; durchgang < 8 && wenigste > 0; durchgang++) {
    const vorwaerts = durchgang % 2 === 0;
    for (let n = 1; n < spalten.length - 1; n++) {
      const k = vorwaerts ? n : spalten.length - 1 - n;
      const schwerpunkt = new Map(
        spalten[k].map((knoten, i) => {
          const orte = vorwaerts
            ? knoten.vor.map(ortQuelle)
            : knoten.nach.map(ortZiel);
          const summe = orte.reduce((x, y) => x + y, 0);
          return [knoten, orte.length > 0 ? summe / orte.length : i];
        }),
      );
      spalten[k].sort(
        (a, b) =>
          (schwerpunkt.get(a) as number) - (schwerpunkt.get(b) as number),
      );
      nummeriere(spalten[k]);
    }
    for (let runde = 0, getauscht = true; getauscht && runde < 4; runde++) {
      getauscht = false;
      for (let k = 1; k < spalten.length - 1; k++) {
        const spalte = spalten[k];
        for (let i = 0; i + 1 < spalte.length; i++) {
          const [u, v] = [spalte[i], spalte[i + 1]];
          if (kreuzen(v, u) < kreuzen(u, v)) {
            [spalte[i], spalte[i + 1]] = [v, u];
            u.rang = i + 1;
            v.rang = i;
            getauscht = true;
          }
        }
      }
    }
    const zahl = alleKreuzungen(spalten);
    if (zahl < wenigste) {
      wenigste = zahl;
      beste = spalten.map((s) => [...s]);
    }
  }
  beste.forEach((s, k) => {
    spalten[k] = s;
  });
}

/**
 * Höhen mit fester Reihenfolge und Mindestabstand, möglichst nah an den
 * Wünschen (isotone Regression, pool adjacent violators).
 */
function stapele(
  wunsch: number[],
  hoehen: number[],
  abstand: (i: number) => number,
): number[] {
  const versatz: number[] = [];
  let summe = 0;
  hoehen.forEach((h, i) => {
    versatz.push(summe);
    summe += h + (i + 1 < hoehen.length ? abstand(i) : 0);
  });
  const bloecke: { summe: number; zahl: number }[] = [];
  wunsch.forEach((w, i) => {
    let block = { summe: w - versatz[i], zahl: 1 };
    let davor = bloecke[bloecke.length - 1];
    while (davor && davor.summe / davor.zahl >= block.summe / block.zahl) {
      bloecke.pop();
      block = {
        summe: davor.summe + block.summe,
        zahl: davor.zahl + block.zahl,
      };
      davor = bloecke[bloecke.length - 1];
    }
    bloecke.push(block);
  });
  return bloecke
    .flatMap((b) => Array<number>(b.zahl).fill(aufRaster(b.summe / b.zahl)))
    .map((basis, i) => basis + versatz[i]);
}

const abstandIn = (spalte: Knoten[]) => (i: number) => {
  const teile = [spalte[i], spalte[i + 1]].filter((k) => k.art === "teil");
  return teile.length === 2
    ? TEIL_ABSTAND
    : teile.length === 1
      ? 2 * RASTER
      : RASTER;
};

/** Lagen der Sugiyama-Schichtung für alle Bausteine. */
function schichte(
  netzliste: Netzliste,
  belegung: Belegung,
  alle: Form[],
): Punkt[] {
  if (netzliste.bausteine.length === 0) return [];
  const schicht = schichten(netzliste);
  const letzte = Math.max(...schicht) + 1;
  const spalten: Knoten[][] = Array.from({ length: letzte + 1 }, () => []);
  const knoten = (
    art: Knoten["art"],
    index: number,
    s: number,
    hoehe: number,
  ): Knoten => ({
    art,
    index,
    schicht: s,
    hoehe,
    y: 0,
    rang: 0,
    vor: [],
    nach: [],
  });
  const teile = netzliste.bausteine.map((_, i) =>
    knoten("teil", i, schicht[i], alle[i].hoehe),
  );
  const ein = netzliste.eingaenge.map((_, i) => knoten("ein", i, 0, IO_HOEHE));
  const aus = netzliste.ausgaenge.map((_, i) =>
    knoten("aus", i, letzte, IO_HOEHE),
  );
  const index = new Map(netzliste.bausteine.map((b, i) => [b.id, i]));
  const platzhalter: Knoten[] = [];
  // Netze je Kanal zwischen Spalte k und k+1, für dessen Breite.
  const bedarf = Array.from({ length: letzte }, () => new Set<number>());

  netzliste.netze.forEach((netz, n) => {
    const t = netz.treiber;
    if (!t) return;
    const quelle =
      t.baustein === null ? ein[t.pin] : teile[index.get(t.baustein) as number];
    const von = t.baustein === null ? IO_HOEHE / 2 : pinHoehe(t.pin);
    const kette: Knoten[] = [quelle];
    for (const s of netz.senken) {
      const ziel =
        s.baustein === null
          ? aus[s.pin]
          : teile[index.get(s.baustein) as number];
      const zu = s.baustein === null ? IO_HOEHE / 2 : pinHoehe(s.pin);
      if (ziel.schicht <= quelle.schicht) {
        // Rückwärtskante: braucht Spuren neben Quelle und Ziel.
        for (const k of [quelle.schicht, ziel.schicht - 1]) {
          if (k >= 0 && k < letzte) bedarf[k].add(n);
        }
        continue;
      }
      let davor = quelle;
      let hoehe = von;
      for (let k = quelle.schicht + 1; k <= ziel.schicht; k++) {
        let naechster = ziel;
        if (k < ziel.schicht) {
          const i = k - quelle.schicht;
          if (!kette[i]) {
            kette[i] = knoten("platzhalter", -1, k, 0);
            platzhalter.push(kette[i]);
          } else if (davor.nach.some((e) => e.b === kette[i])) {
            davor = kette[i];
            hoehe = 0;
            continue;
          }
          naechster = kette[i];
        }
        const kante = {
          a: davor,
          b: naechster,
          von: hoehe,
          zu: naechster === ziel ? zu : 0,
        };
        davor.nach.push(kante);
        naechster.vor.push(kante);
        bedarf[k - 1].add(n);
        davor = naechster;
        hoehe = 0;
      }
    }
  });

  // Erste Reihenfolge: Tiefensuche von den Ausgängen in Pinreihenfolge. Für
  // Bäume und geordnete Netze liegt damit schon alles kreuzungsfrei.
  spalten[0] = [...ein];
  spalten[letzte] = [...aus];
  const gesehen = new Set<Knoten>([...ein, ...aus]);
  const besuche = (k: Knoten) => {
    for (const e of [...k.vor].sort((a, b) => a.zu - b.zu)) {
      if (gesehen.has(e.a)) continue;
      gesehen.add(e.a);
      besuche(e.a);
      spalten[e.a.schicht].push(e.a);
    }
  };
  for (const a of aus) besuche(a);
  for (const k of [...teile, ...platzhalter].sort(
    (a, b) => b.schicht - a.schicht,
  )) {
    if (gesehen.has(k)) continue;
    gesehen.add(k);
    besuche(k);
    spalten[k.schicht].push(k);
  }
  ordne(spalten);

  // Höhen: stapeln, dann Pins an die der Nachbarn ziehen.
  const innen = spalten.slice(1, letzte);
  for (const spalte of innen) {
    const hoehen = spalte.map((k) => k.hoehe);
    let y = 0;
    stapele(
      hoehen.map(() => 0),
      hoehen,
      abstandIn(spalte),
    ).forEach((oben, i) => {
      if (i === 0) y = -oben;
      spalte[i].y = oben + y;
    });
  }
  for (const vorwaerts of [true, false, true]) {
    for (const spalte of vorwaerts ? innen : [...innen].reverse()) {
      const wunsch = spalte.map((k) => {
        const orte = (vorwaerts ? k.vor : k.nach)
          .filter((e) => {
            const n = vorwaerts ? e.a : e.b;
            return n.art === "teil" || n.art === "platzhalter";
          })
          .map((e) => (vorwaerts ? e.a.y + e.von - e.zu : e.b.y + e.zu - e.von))
          .sort((a, b) => a - b);
        return orte.length > 0 ? orte[(orte.length - 1) >> 1] : k.y;
      });
      stapele(
        wunsch,
        spalte.map((k) => k.hoehe),
        abstandIn(spalte),
      ).forEach((y, i) => {
        spalte[i].y = y;
      });
    }
  }

  // Spalten nebeneinander, jeder Kanal so breit wie seine Netze brauchen.
  const x: number[] = [];
  let links = 0;
  for (let k = 1; k < letzte; k++) {
    x[k] = links;
    const hier = spalten[k].filter((n) => n.art === "teil");
    const dort = spalten[k + 1].filter((n) => n.art === "teil");
    const breite = Math.max(RASTER, ...hier.map((n) => alle[n.index].breite));
    const kanal = Math.max(
      TEIL_ABSTAND,
      Math.max(RASTER, ...hier.map((n) => alle[n.index].rechts)) +
        Math.max(RASTER, ...dort.map((n) => alle[n.index].links)) +
        RASTER * (bedarf[k].size + 1),
    );
    links += breite + kanal;
  }
  return teile.map((t) => ({ x: x[t.schicht], y: t.y }));
}

// ----------------------------------------------------------------- Führung

const OST = 0;
const SUED = 1;
const WEST = 2;
const NORD = 3;

const SCHRITT = 100;
const KNICK = 60;
const KREUZUNG = 200;
/** Größter gemeinsamer Teiler der Kosten: Breite eines Eimers. */
const STUFE = 20;
/** Rasterfelder um einen versperrten Pin, deren Netze neu geführt werden. */
const NAEHE = 3;
/**
 * Zustände, nach denen eine Suche aufgibt: Ein versperrter Pin ließe sie sonst
 * das ganze Raster ablaufen. Beim Neuführen für eine Kennfarbe genügt weniger.
 */
const GRENZE = 80_000;
const GRENZE_FARBE = 20_000;
/**
 * Suchzustände je Bild, danach sucht jedes Netz nur noch MINDEST Zustände weit.
 * So bleiben auch 64 Bausteine unter 50 ms; gezählt statt gestoppt, damit das
 * Bild nicht vom Rechner abhängt (Regel 8). Kleine Chips erreichen das nie.
 */
const BUDGET = 450_000;
const MINDEST = 4_000;

/** Ein Pin auf dem Raster; `spalte`/`zeile` sind Rasterkoordinaten. */
interface Anschlusspin {
  pin: BildPin;
  spalte: number;
  zeile: number;
}

/**
 * Belegung des Rasters. Eine Kante gehört höchstens einem Netz (Wert = Netz+1),
 * an einem Knoten treffen sich zwei Netze nur als gerade Kreuzung.
 */
class Gitter {
  readonly kanteW: Int32Array;
  readonly kanteS: Int32Array;
  readonly knotenW: Int32Array;
  readonly knotenS: Int32Array;
  readonly gesperrt: Uint8Array;
  readonly pin: Uint8Array;
  readonly reserviert: Int32Array;
  readonly gesperrtS: Uint8Array;
  private readonly kosten: Int32Array;
  private readonly stand: Uint32Array;
  private readonly fertig: Uint32Array;
  private readonly herkunft: Int32Array;
  private suche = 0;
  private unterste = 0;
  private oberste = -1;
  private boden = 0;
  /** Gelegte Kanten je Netz als Knotenpaare. */
  private readonly wege: number[][] = [];

  constructor(
    readonly breite: number,
    readonly hoehe: number,
  ) {
    const n = breite * hoehe;
    this.kanteW = new Int32Array(n);
    this.kanteS = new Int32Array(n);
    this.knotenW = new Int32Array(n);
    this.knotenS = new Int32Array(n);
    this.gesperrt = new Uint8Array(n);
    this.gesperrtS = new Uint8Array(n);
    this.pin = new Uint8Array(n);
    this.reserviert = new Int32Array(n);
    this.kosten = new Int32Array(2 * n);
    this.stand = new Uint32Array(2 * n);
    this.fertig = new Uint32Array(2 * n);
    this.herkunft = new Int32Array(2 * n);
    // Gesperrter Rand, damit die Suche keine Grenzen prüfen muss.
    this.gesperrt.fill(1, 0, breite);
    this.gesperrt.fill(1, n - breite);
    for (let i = 0; i < n; i += breite) {
      this.gesperrt[i] = 1;
      this.gesperrt[i + breite - 1] = 1;
    }
  }

  /** Arme des Netzes `k` am Knoten. */
  grad(n: number, k: number): number {
    return (
      (this.kanteW[n] === k ? 1 : 0) +
      (this.kanteW[n - 1] === k ? 1 : 0) +
      (this.kanteS[n] === k ? 1 : 0) +
      (this.kanteS[n - this.breite] === k ? 1 : 0)
    );
  }

  /** Legt eine Kante zwischen zwei Nachbarknoten für Netz `k`. */
  lege(n: number, m: number, k: number) {
    const a = Math.min(n, m);
    const waagrecht = Math.abs(n - m) === 1;
    (waagrecht ? this.kanteW : this.kanteS)[a] = k;
    const knoten = waagrecht ? this.knotenW : this.knotenS;
    knoten[n] = k;
    knoten[m] = k;
    let liste = this.wege[k];
    if (!liste) {
      liste = [];
      this.wege[k] = liste;
    }
    liste.push(n, m);
  }

  /** Nimmt alle Leitungen des Netzes `k` weg und gibt sie zurück. */
  entferne(k: number): number[] {
    const liste = this.wege[k] ?? [];
    for (let i = 0; i < liste.length; i += 2) {
      const [n, m] = [liste[i], liste[i + 1]];
      const waagrecht = Math.abs(n - m) === 1;
      (waagrecht ? this.kanteW : this.kanteS)[Math.min(n, m)] = 0;
      const knoten = waagrecht ? this.knotenW : this.knotenS;
      knoten[n] = 0;
      knoten[m] = 0;
    }
    this.wege[k] = [];
    return liste;
  }

  /** Netze, die Netz `k` kreuzt oder von denen es gekreuzt wird. */
  gekreuzte(k: number): Set<number> {
    const funde = new Set<number>();
    for (const n of this.wege[k] ?? []) {
      const w = this.knotenW[n];
      const s = this.knotenS[n];
      if (w !== 0 && s !== 0 && w !== s) funde.add(w === k ? s : w);
    }
    return funde;
  }

  /** Zielpin und Netz der laufenden Suche. */
  private ziel = 0;
  private zx = 0;
  private zy = 0;
  private k = 0;
  /** Netze, die die laufende Suche nicht kreuzen darf, und ihr Aufwand. */
  meide: Uint8Array | null = null;
  grenze = GRENZE;
  private aufwand = 0;
  /** Eimer je Kostenstufe; der zuletzt gelegte Eintrag kommt zuerst. */
  private readonly eimer: number[][] = [];

  /**
   * Schritt auf den Nachbarknoten `m` = (`x`, `y`) in Richtung `r`, falls die
   * Regeln ihn erlauben. Der Rand ist gesperrt, kein Schritt verlässt das Raster.
   */
  private gehe(
    m: number,
    x: number,
    y: number,
    r: number,
    bisher: number,
    von: number,
  ) {
    const { knotenW, knotenS, k } = this;
    // Pins sind nur Enden: hinein nur in den gesuchten, und zwar von links.
    if (this.pin[m] !== 0) {
      if (m !== this.ziel || r !== OST) return;
    } else if (this.gesperrt[m] !== 0) return;
    if (this.reserviert[m] !== 0 && this.reserviert[m] !== k) return;
    const w = knotenW[m];
    const s = knotenS[m];
    if (w === k || s === k) return;
    let g = bisher + SCHRITT;
    if ((r & 1) === 0) {
      const kante = r === OST ? m - 1 : m;
      if (this.kanteW[kante] !== 0 || w !== 0) return;
      if (s !== 0) {
        if (this.meide?.[s - 1]) return;
        g += KREUZUNG;
      }
    } else {
      const kante = r === SUED ? m - this.breite : m;
      if (this.kanteS[kante] !== 0 || this.gesperrtS[kante] !== 0) return;
      if (s !== 0) return;
      if (w !== 0) {
        if (this.meide?.[w - 1]) return;
        g += KREUZUNG;
      }
    }
    const z = m * 2 + (r & 1);
    if (this.stand[z] === this.suche && this.kosten[z] <= g) return;
    this.stand[z] = this.suche;
    this.kosten[z] = g;
    this.herkunft[z] = von;

    // Untere Schranke: Strecke plus die Knicke, die mindestens noch fehlen.
    const dx = this.zx - x;
    const dy = this.zy - y;
    const knicke =
      (r & 1) === 0 ? (dy === 0 && dx >= 0 ? 0 : 2) : dx > 0 ? 1 : 2;
    const f = g + SCHRITT * (Math.abs(dx) + Math.abs(dy)) + KNICK * knicke;
    // Nie unter den laufenden Eimer, sonst ginge der Eintrag verloren.
    const stufe = Math.max(this.boden, f / STUFE);
    const { eimer } = this;
    // Lückenlos füllen: Ein dünn besetztes Array wäre um ein Vielfaches langsamer.
    while (eimer.length <= stufe) eimer.push([]);
    eimer[stufe].push(m * 4 + r);
    if (stufe < this.unterste) this.unterste = stufe;
    if (stufe > this.oberste) this.oberste = stufe;
  }

  /**
   * A* vom schon gelegten Baum des Netzes `k` zum Senkenpin. Gibt die Knoten
   * des Wegs zurück (vom Baum zum Pin) oder `null`. Ein Zustand ist Knoten und
   * Ausrichtung. Bei gleichen Kosten läuft der Weg erst geradeaus und biegt
   * nahe der Senke ab: So bekommt das obere von zwei fallenden Netzen die
   * rechte Spur, und geordnete Netze bleiben kreuzungsfrei.
   */
  weg(senke: Anschlusspin, k: number): number[] | null {
    const { breite, knotenW, knotenS, eimer, fertig } = this;
    const suche = ++this.suche;
    this.zx = senke.spalte;
    this.zy = senke.zeile;
    const ziel = this.zy * breite + this.zx;
    this.ziel = ziel;
    this.k = k;
    for (let i = this.unterste; i <= this.oberste; i++) eimer[i].length = 0;
    this.unterste = Number.MAX_SAFE_INTEGER;
    this.oberste = -1;
    this.boden = 0;

    // Abzweigen darf der Weg von jedem Baumknoten ohne fremde Leitung.
    for (const n of this.wege[k] ?? []) {
      if (this.pin[n] !== 0 || this.grad(n, k) > 2) continue;
      if (knotenW[n] !== 0 && knotenW[n] !== k) continue;
      if (knotenS[n] !== 0 && knotenS[n] !== k) continue;
      const x = n % breite;
      const y = (n - x) / breite;
      this.gehe(n + 1, x + 1, y, OST, 0, -1 - n);
      this.gehe(n + breite, x, y + 1, SUED, 0, -1 - n);
      this.gehe(n - 1, x - 1, y, WEST, 0, -1 - n);
      this.gehe(n - breite, x, y - 1, NORD, 0, -1 - n);
    }

    const rest = Math.max(MINDEST, BUDGET - this.aufwand);
    const ende = this.aufwand + Math.min(this.grenze, rest);
    for (let stufe = this.unterste; stufe <= this.oberste; stufe++) {
      const liste = eimer[stufe];
      this.boden = stufe;
      while (liste.length > 0) {
        const eintrag = liste.pop() as number;
        const n = eintrag >> 2;
        const r = eintrag & 3;
        const zustand = n * 2 + (r & 1);
        if (fertig[zustand] === suche) continue;
        if (this.aufwand >= ende) return null;
        this.aufwand++;
        fertig[zustand] = suche;
        if (n === ziel) return this.zurueck(zustand);
        const g = this.kosten[zustand];
        const x = n % breite;
        const y = (n - x) / breite;
        // Quer abbiegen nur auf freiem Knoten.
        if (knotenW[n] === 0 && knotenS[n] === 0) {
          const h = g + KNICK;
          if ((r & 1) === 0) {
            this.gehe(n + breite, x, y + 1, SUED, h, zustand);
            this.gehe(n - breite, x, y - 1, NORD, h, zustand);
          } else {
            this.gehe(n - 1, x - 1, y, WEST, h, zustand);
            this.gehe(n + 1, x + 1, y, OST, h, zustand);
          }
        }
        // Zuletzt geradeaus, damit es als Erstes weitergeht.
        if (r === OST) this.gehe(n + 1, x + 1, y, r, g, zustand);
        else if (r === WEST) this.gehe(n - 1, x - 1, y, r, g, zustand);
        else if (r === SUED) this.gehe(n + breite, x, y + 1, r, g, zustand);
        else this.gehe(n - breite, x, y - 1, r, g, zustand);
      }
    }
    return null;
  }

  private zurueck(zustand: number): number[] | null {
    const weg = [zustand >> 1];
    let z = zustand;
    while (this.herkunft[z] >= 0) {
      z = this.herkunft[z];
      weg.push(z >> 1);
    }
    weg.push(-1 - this.herkunft[z]);
    weg.reverse();
    // Ein Weg, der sich selbst trifft, wäre ein Kreuz im eigenen Netz.
    return new Set(weg).size === weg.length ? weg : null;
  }
}

/** Führt ein Netz; `false`, wenn eine Senke nicht erreichbar ist. */
function fuehreNetz(
  gitter: Gitter,
  k: number,
  treiber: Anschlusspin,
  senken: Anschlusspin[],
): boolean {
  const { breite } = gitter;
  const pin = treiber.zeile * breite + treiber.spalte;
  if (gitter.kanteW[pin] !== 0) return false;
  gitter.lege(pin, pin + 1, k);
  const abstand = (s: Anschlusspin) =>
    Math.abs(s.spalte - treiber.spalte) + Math.abs(s.zeile - treiber.zeile);
  for (const senke of [...senken].sort((a, b) => abstand(a) - abstand(b))) {
    const weg = gitter.weg(senke, k);
    if (!weg) {
      gitter.entferne(k);
      return false;
    }
    for (let i = 1; i < weg.length; i++) gitter.lege(weg[i - 1], weg[i], k);
  }
  return true;
}

// ------------------------------------------------------------------- Bild

const beschriftung = (pin: BildPin, text: string, unten = false): Kasten => {
  const breite = schildBreite(text);
  return {
    x: pin.seite === "rechts" ? pin.x + 2 : pin.x - 2 - breite,
    y: unten ? pin.y + 1 : pin.y - SCHRIFT_HOEHE - 1,
    breite,
    hoehe: SCHRIFT_HOEHE,
  };
};

/** Was vom Bild davor bleibt (Plan n-nachbesserung.md, N1). */
export interface Fortsetzung {
  /** Gespeicherte Lagen der Rahmenpins, Schlüssel wie `Bild.rahmen`. */
  rahmen?: Lagen;
  /**
   * Das Bild davor. Seine Leitungen bleiben Punkt für Punkt, solange ihre Pins
   * gleich liegen und nichts Neues sie schneidet; mit ihnen bleiben die
   * Kennfarben. Neu geführt wird nur der Rest.
   */
  vorher?: Bild | null;
  /**
   * Wohin ein Baustein ohne Lage kommt, den die Person eben hinzugefügt hat:
   * auf den ersten freien Platz nahe `nahe`, ganz in `bereich` (dem sichtbaren
   * Ausschnitt). Ist dort keiner frei, auf den nächsten freien Platz.
   */
  neu?: { nahe: Punkt; bereich: Bereich };
}

/** Ein Rechteck in Weltkoordinaten. */
export interface Bereich extends Punkt {
  breite: number;
  hoehe: number;
}

/** Wo ein neuer Baustein rechts neben `k` hinkommt, mit Platz für die Drähte. */
export const rechtsNeben = (k: Bereich): Punkt => ({
  x: k.x + k.breite + 2 * ZONE + RASTER,
  y: k.y,
});

/** Schlüssel eines Pins, unabhängig von seiner Lage. */
type PinSchluessel = string;

/** Je Netz: Schlüssel des Treibers und Lage aller Pins. */
function endpunkte(
  bild: Pick<Bild, "bausteine" | "anschluesse">,
): Map<number, { treiber?: PinSchluessel; signatur: string }> {
  const teile = new Map<number, string[]>();
  const treiber = new Map<number, PinSchluessel>();
  const trage = (pin: BildPin, schluessel: PinSchluessel) => {
    if (pin.netz === null) return;
    if (pin.seite === "rechts") treiber.set(pin.netz, schluessel);
    const liste = teile.get(pin.netz) ?? [];
    liste.push(`${schluessel}@${pin.x},${pin.y}`);
    teile.set(pin.netz, liste);
  };
  for (const b of bild.bausteine) {
    b.pins.forEach((pin, j) => {
      trage(pin, `${b.id}/${j}`);
    });
  }
  for (const a of bild.anschluesse) {
    trage(a.pin, rahmenSchluessel(a.art, a.pin.name));
  }
  return new Map(
    [...teile].map(([netz, liste]) => [
      netz,
      { treiber: treiber.get(netz), signatur: liste.sort().join(" ") },
    ]),
  );
}

/**
 * Berechnet das Bild aus Netzliste und gespeicherten Lagen. Bausteine ohne Lage
 * setzt beim ersten Bild die Schichtung, danach kommen sie neben ihren
 * Vorgänger im Text; kein Baustein mit freier Lage wird bewegt. `null` bei
 * einer Schleife ohne getaktetes Teil (Regel 9).
 */
export function fuehre(
  netzliste: Netzliste,
  lagen: Lagen = {},
  schrift = 1,
  { rahmen: festeRahmen = {}, vorher = null, neu }: Fortsetzung = {},
): Bild | null {
  if (kombinatorischeSchleife(netzliste)) return null;
  const belegung = belege(netzliste);
  const alle = formen(netzliste, schrift);
  const { netze } = netzliste;

  // Gespeicherte Rahmenpins liegen fest; neue Bausteine weichen ihnen aus.
  // Gespeicherte Lagen gelten wie sie sind: `raste` hält sie schon frei.
  const rahmenArten = [
    ["eingang", netzliste.eingaenge],
    ["ausgang", netzliste.ausgaenge],
  ] as const;
  const festeKaesten: { form: Form; lage: Punkt }[] = [];
  for (const [art, pins] of rahmenArten) {
    for (const pin of pins) {
      const p = festeRahmen[rahmenSchluessel(art, pin.name)];
      if (!p) continue;
      festeKaesten.push({
        form: rahmenForm(art),
        lage: {
          x: art === "eingang" ? p.x - IO_BREITE : p.x,
          y: p.y - IO_HOEHE / 2,
        },
      });
    }
  }

  // Lagen: gespeicherte zuerst. Ohne jede Lage setzt die Schichtung alle,
  // sonst kommt ein neues Teil rechts neben seinen Vorgänger im Text.
  const orte: (Punkt | undefined)[] = netzliste.bausteine.map(() => undefined);
  const belegt: { form: Form; lage: Punkt }[] = [];
  const setze = (i: number, ziel: Punkt, neu = true) => {
    const lage = freierPlatz(
      alle[i],
      ziel,
      neu ? [...festeKaesten, ...belegt] : belegt,
    );
    orte[i] = lage;
    belegt.push({ form: alle[i], lage });
  };
  netzliste.bausteine.forEach((b, i) => {
    if (lagen[b.id]) setze(i, lagen[b.id], false);
  });
  if (!neu && orte.every((o) => o === undefined)) {
    const auto = schichte(netzliste, belegung, alle);
    netzliste.bausteine.forEach((_, i) => {
      setze(i, auto[i]);
    });
  } else {
    netzliste.bausteine.forEach((_, i) => {
      if (orte[i]) return;
      const sichtbar =
        neu &&
        freierPlatzIn(
          alle[i],
          neu.nahe,
          [...festeKaesten, ...belegt],
          neu.bereich,
        );
      if (neu) {
        setze(i, sichtbar || neu.nahe);
        return;
      }
      let j = i - 1;
      while (j >= 0 && !orte[j]) j--;
      if (j >= 0) {
        const v = orte[j] as Punkt;
        setze(i, {
          x: v.x + alle[j].breite + alle[j].rechts + RASTER + alle[i].links,
          y: v.y,
        });
        return;
      }
      // Am Anfang des Texts: links neben den ersten Nachfolger.
      j = orte.findIndex(Boolean);
      const n = orte[j] as Punkt;
      setze(i, {
        x: n.x - alle[j].links - RASTER - alle[i].rechts - alle[i].breite,
        y: n.y,
      });
    });
  }

  const bildPin = (
    p: Punkt,
    seite: BildPin["seite"],
    pin: Pin,
    netz: number | null,
  ): BildPin => ({
    x: p.x,
    y: p.y,
    seite,
    name: pin.name,
    breite: pin.breite,
    netz,
  });
  const bausteine: BildBaustein[] = netzliste.bausteine.map((b, i) => {
    const { x, y } = orte[i] as Punkt;
    const { breite, hoehe } = alle[i];
    const belegte = belegung.teile[i];
    return {
      id: b.id,
      name: b.name,
      x,
      y,
      breite,
      hoehe,
      pins: [
        ...b.eingaenge.map((pin, j) =>
          bildPin({ x, y: y + pinHoehe(j) }, "links", pin, belegte.ein[j]),
        ),
        ...b.ausgaenge.map((pin, j) =>
          bildPin(
            { x: x + breite, y: y + pinHoehe(j) },
            "rechts",
            pin,
            belegte.aus[j],
          ),
        ),
      ],
    };
  });

  // Rahmen: Eingänge links, Ausgänge rechts, Höhe nach den Nachbarn.
  const teilPins = bausteine.flatMap((b) => b.pins);
  // Vor den Teilen liegt schon ihre Zone; dazu kommt nur eine Spur je Netz.
  // Mehr passt auf 393 pt nicht in eine bedienbare Größe.
  const kanal = (zahl: number) => RASTER * (zahl + 1);
  const raender = bausteine.map(
    (b, i) => [b.x - alle[i].links, b.x + b.breite + alle[i].rechts] as const,
  );
  const einX =
    (raender.length > 0 ? Math.min(...raender.map((r) => r[0])) : 0) -
    kanal(netze.filter((n) => n.treiber?.baustein === null).length);
  const ausX =
    (raender.length > 0 ? Math.max(...raender.map((r) => r[1])) : einX + ZONE) +
    kanal(
      netze.filter((n) => n.senken.some((s) => s.baustein === null)).length,
    );
  const rahmen = (
    art: BildAnschluss["art"],
    pins: Pin[],
    belegte: (number | null)[],
    pinX: number,
  ): BildAnschluss[] => {
    const wunsch = pins.map((_, i) => {
      const n = belegte[i];
      const nachbarn =
        n === null
          ? []
          : teilPins.filter(
              (p) =>
                p.netz === n &&
                p.seite === (art === "eingang" ? "links" : "rechts"),
            );
      return nachbarn.length > 0
        ? nachbarn.reduce((s, p) => s + p.y, 0) / nachbarn.length - IO_HOEHE / 2
        : i * IO_ABSTAND;
    });
    const oben = stapele(
      wunsch,
      pins.map(() => IO_HOEHE),
      () => IO_ABSTAND - IO_HOEHE,
    );
    // Gespeicherte bleiben, wo sie sind. Ein neuer Pin neben gespeicherten
    // nimmt deren Spalte und rückt auf die nächste freie Höhe.
    const form = rahmenForm(art);
    const kasten = (p: Punkt): Punkt => ({
      x: art === "eingang" ? p.x - IO_BREITE : p.x,
      y: p.y - IO_HOEHE / 2,
    });
    const fest = pins.map(
      (pin) => festeRahmen[rahmenSchluessel(art, pin.name)],
    );
    const spalte = fest.find(Boolean)?.x;
    const gesetzt = fest.filter((p): p is Punkt => p !== undefined);
    const frei_ = (p: Punkt) =>
      gesetzt.every((q) => Math.abs(q.y - p.y) >= IO_ABSTAND) &&
      [...festeKaesten, ...belegt].every((b) =>
        frei(form, kasten(p), b.form, b.lage),
      );
    const stellen = pins.map((_, i): Punkt => {
      const gespeichert = fest[i];
      if (gespeichert) return gespeichert;
      // Die Pinhöhe liegt auf dem Raster.
      const y = aufRaster(oben[i] + IO_HOEHE / 2);
      if (spalte === undefined) return { x: pinX, y };
      let p = { x: spalte, y };
      for (let r = 1; !frei_(p); r++) {
        const d = (r >> 1) * RASTER;
        p = { x: spalte, y: r % 2 === 1 ? y + d + RASTER : y - d };
      }
      gesetzt.push(p);
      belegt.push({ form, lage: kasten(p) });
      return p;
    });
    return pins.map((pin, i) => ({
      art,
      ...kasten(stellen[i]),
      breite: IO_BREITE,
      hoehe: IO_HOEHE,
      pin: bildPin(
        stellen[i],
        art === "eingang" ? "rechts" : "links",
        pin,
        belegte[i],
      ),
    }));
  };
  const anschluesse = [
    ...rahmen("eingang", netzliste.eingaenge, belegung.ein, aufRaster(einX)),
    ...rahmen("ausgang", netzliste.ausgaenge, belegung.aus, aufRaster(ausX)),
  ];

  // Vom Bild davor: die Wege der Netze, deren Pins alle gleich liegen, und
  // die Farben nach dem Treiber.
  const alteWege = new Map<number, Segment[]>();
  const alteFarben = new Map<number, number>();
  /** Netze, die schon Fahne waren und deren Pins gleich liegen: Sie bleiben es. */
  const alteFahnen = new Set<number>();
  if (vorher) {
    const davor = endpunkte(vorher);
    const nachSignatur = new Map(
      [...davor].map(([m, e]) => [e.signatur, m] as const),
    );
    const nachTreiber = new Map(
      [...davor].flatMap(([m, e]) =>
        e.treiber === undefined ? [] : [[e.treiber, m] as const],
      ),
    );
    const fahnen = new Set(vorher.fahnen.map((f) => f.netz));
    const ohneWeg = new Set([
      ...fahnen,
      ...vorher.konstanten.map((f) => f.netz),
    ]);
    const segmenteVon = new Map<number, Segment[]>();
    for (const seg of vorher.segmente) {
      const liste = segmenteVon.get(seg.netz) ?? [];
      liste.push(seg);
      segmenteVon.set(seg.netz, liste);
    }
    for (const [n, e] of endpunkte({ bausteine, anschluesse })) {
      const t =
        e.treiber === undefined ? undefined : nachTreiber.get(e.treiber);
      const farbe = t === undefined ? null : vorher.farben[t];
      if (farbe != null) alteFarben.set(n, farbe);
      const m = nachSignatur.get(e.signatur);
      const wege = m === undefined ? undefined : segmenteVon.get(m);
      if (m !== undefined && wege && !ohneWeg.has(m)) alteWege.set(n, wege);
      if (m !== undefined && fahnen.has(m)) alteFahnen.add(n);
    }
  }

  // Raster mit Rand für die äußeren Spuren, auch um die alten Wege.
  const kaesten: Kasten[] = [...bausteine, ...anschluesse];
  const umfang: Kasten[] = [
    ...kaesten,
    ...[...alteWege.values()]
      .flat()
      .flatMap((seg) => [seg.von, seg.bis])
      .map((p) => ({ ...p, breite: 0, hoehe: 0 })),
  ];
  const rand = RASTER * (8 + Math.min(32, netze.length));
  const x0 =
    Math.floor(Math.min(0, ...umfang.map((k) => k.x)) / RASTER) * RASTER - rand;
  const y0 =
    Math.floor(Math.min(0, ...umfang.map((k) => k.y)) / RASTER) * RASTER - rand;
  const x1 = Math.max(0, ...umfang.map((k) => k.x + k.breite)) + rand;
  const y1 = Math.max(0, ...umfang.map((k) => k.y + k.hoehe)) + rand;
  const breite = Math.ceil((x1 - x0) / RASTER) + 1;
  const hoehe = Math.ceil((y1 - y0) / RASTER) + 1;

  const pins = [...teilPins, ...anschluesse.map((a) => a.pin)];
  const jeNetz: {
    treiber: Anschlusspin | null;
    senken: Anschlusspin[];
  }[] = netze.map(() => ({ treiber: null, senken: [] }));
  const rasterPins: Anschlusspin[] = [];
  for (const pin of pins) {
    if (pin.netz === null) continue;
    const p = {
      pin,
      spalte: (pin.x - x0) / RASTER,
      zeile: (pin.y - y0) / RASTER,
    };
    rasterPins.push(p);
    if (pin.seite === "rechts") jeNetz[pin.netz].treiber = p;
    else jeNetz[pin.netz].senken.push(p);
  }
  const teilText = new Map<BildPin, string>();
  bausteine.forEach((b, i) => {
    const q = netzliste.bausteine[i];
    [...q.eingaenge, ...q.ausgaenge].forEach((pin, j) => {
      if (pin.teil !== undefined) teilText.set(b.pins[j], pin.teil);
    });
  });
  [...netzliste.eingaenge, ...netzliste.ausgaenge].forEach((pin, i) => {
    if (pin.teil !== undefined) teilText.set(anschluesse[i].pin, pin.teil);
  });

  const leer = () => {
    const gitter = new Gitter(breite, hoehe);
    for (const k of kaesten) {
      const bis = Math.floor((k.x + k.breite - x0) / RASTER);
      const unten = Math.floor((k.y + k.hoehe - y0) / RASTER);
      for (let y = Math.ceil((k.y - y0) / RASTER); y <= unten; y++) {
        for (let x = Math.ceil((k.x - x0) / RASTER); x <= bis; x++) {
          gitter.gesperrt[y * breite + x] = 1;
        }
      }
    }
    for (const { pin, spalte, zeile } of rasterPins) {
      const netz = pin.netz as number;
      const n = zeile * breite + spalte;
      const nach = pin.seite === "rechts" ? 1 : -1;
      gitter.gesperrt[n] = 0;
      gitter.pin[n] = 1;
      gitter.reserviert[n] = netz + 1;
      gitter.reserviert[n + nach] = netz + 1;
      // Keine senkrechte Leitung durch die Beschriftung neben dem Pin.
      const teil = teilText.get(pin);
      const sperre = (text: string, zeileOben: number) => {
        for (let i = 1; i * RASTER <= schildBreite(text) + 3; i++) {
          gitter.gesperrtS[zeileOben * breite + spalte + nach * i] = 1;
        }
      };
      sperre(netze[netz].name, zeile - 1);
      if (teil !== undefined) sperre(teil, zeile);
    }
    return gitter;
  };

  // Reihenfolge: kurze Netze (über wenige Spalten) zuerst, das spart Kreuzungen.
  // Gleich lange: gerade, dann fallende von oben, steigende von unten.
  const fuehrbar = netze
    .map((_, n) => n)
    .filter((n) => jeNetz[n].treiber && jeNetz[n].senken.length > 0);
  const rang = (n: number) => {
    const { senken } = jeNetz[n];
    const treiber = jeNetz[n].treiber as Anschlusspin;
    const von = treiber.zeile;
    const weite = Math.max(
      ...senken.map((p) => Math.abs(p.spalte - treiber.spalte)),
    );
    const richtung = senken.reduce((s, p) => s + p.zeile - von, 0);
    return richtung === 0
      ? [weite, 0, von]
      : richtung > 0
        ? [weite, 1, von]
        : [weite, 2, -von];
  };
  fuehrbar.sort((a, b) => {
    const [p, q] = [rang(a), rang(b)];
    return p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || a - b;
  });
  const lege = (gitter: Gitter, n: number) =>
    fuehreNetz(
      gitter,
      n + 1,
      jeNetz[n].treiber as Anschlusspin,
      jeNetz[n].senken,
    );
  const gitter = leer();
  // Alte Wege bleiben, wenn jede ihrer Kanten noch frei ist: nicht im Kasten,
  // an keinem fremden Pin, nicht durch eine Beschriftung.
  const knoten = (p: Punkt) =>
    ((p.y - y0) / RASTER) * breite + (p.x - x0) / RASTER;
  const nutzbar = (n: number, k: number) =>
    (gitter.pin[n] !== 0 || gitter.gesperrt[n] === 0) &&
    (gitter.reserviert[n] === 0 || gitter.reserviert[n] === k);
  const passt = (a: number, b: number, k: number) => {
    if (!nutzbar(a, k) || !nutzbar(b, k)) return false;
    if (b - a === 1) {
      return (
        gitter.kanteW[a] === 0 &&
        [gitter.knotenW[a], gitter.knotenW[b]].every((w) => w === 0 || w === k)
      );
    }
    return (
      gitter.kanteS[a] === 0 &&
      gitter.gesperrtS[a] === 0 &&
      [gitter.knotenS[a], gitter.knotenS[b]].every((w) => w === 0 || w === k)
    );
  };
  const behalten = new Set<number>();
  for (const n of fuehrbar) {
    const wege = alteWege.get(n);
    if (!wege) continue;
    const kanten: number[] = [];
    for (const { von, bis } of wege) {
      const schritt = von.y === bis.y ? 1 : breite;
      const [a, b] = [knoten(von), knoten(bis)].sort((p, q) => p - q);
      for (let i = a; i < b; i += schritt) kanten.push(i, i + schritt);
    }
    let gut = true;
    for (let i = 0; gut && i < kanten.length; i += 2) {
      gut = passt(kanten[i], kanten[i + 1], n + 1);
    }
    if (!gut) continue;
    for (let i = 0; i < kanten.length; i += 2) {
      gitter.lege(kanten[i], kanten[i + 1], n + 1);
    }
    behalten.add(n);
  }
  const gescheitert = fuehrbar
    .filter((n) => !behalten.has(n) && !alteFahnen.has(n))
    .filter((n) => !lege(gitter, n))
    .filter((n) => {
      // Zweiter Anlauf: die Netze vor seinen Pins räumen, es zuerst führen und
      // die geräumten neu. Geht eines davon nicht, bleibt der alte Stand.
      const { treiber, senken } = jeNetz[n];
      const raeumen = new Set<number>();
      for (const p of [treiber as Anschlusspin, ...senken]) {
        const nach = p.pin.seite === "rechts" ? 1 : -1;
        for (let dy = -NAEHE; dy <= NAEHE; dy++) {
          for (let dx = 0; dx <= 2 * NAEHE; dx++) {
            const i = (p.zeile + dy) * breite + p.spalte + nach * dx;
            for (const k of [gitter.knotenW[i], gitter.knotenS[i]]) {
              if (k !== 0) raeumen.add(k - 1);
            }
          }
        }
      }
      const andere = [...raeumen];
      const alt = andere.map((m) => gitter.entferne(m + 1));
      if ([n, ...andere].every((m) => lege(gitter, m))) return false;
      for (const m of [n, ...andere]) gitter.entferne(m + 1);
      alt.forEach((kanten, i) => {
        for (let j = 0; j < kanten.length; j += 2) {
          gitter.lege(kanten[j], kanten[j + 1], andere[i] + 1);
        }
      });
      return true;
    });
  const alsFahne = new Set([...gescheitert, ...alteFahnen]);
  netze.forEach((netz, n) => {
    if (netz.konstante === undefined && !fuehrbar.includes(n)) alsFahne.add(n);
  });

  const kreuzungen = () => {
    const funde: { n: number; a: number; b: number }[] = [];
    for (let n = 0; n < breite * hoehe; n++) {
      const a = gitter.knotenW[n];
      const b = gitter.knotenS[n];
      if (a !== 0 && b !== 0 && a !== b) funde.push({ n, a: a - 1, b: b - 1 });
    }
    return funde;
  };

  // Kennfarben. Ein Netz ohne freie Farbe wird neu geführt, bekommt die
  // seltenste Farbe und darf deren Netze nicht kreuzen; sonst wird es zur Fahne.
  const paare = kreuzungen().map((f) => [f.a, f.b] as const);
  const farben = vorher
    ? behalte(netze.length, paare, KENNFARBEN, alteFarben, behalten)
    : dsatur(netze.length, paare, KENNFARBEN);
  const ohne = [...new Set(paare.flat())].filter((n) => farben[n] === null);
  for (const n of ohne) gitter.entferne(n + 1);
  gitter.grenze = GRENZE_FARBE;
  const meide = new Uint8Array(netze.length);
  gitter.meide = meide;
  for (const n of ohne) {
    const zahl = Array.from(
      { length: KENNFARBEN },
      (_, i) => farben.filter((g) => g === i + 1).length,
    );
    const farbe = zahl.indexOf(Math.min(...zahl)) + 1;
    farben.forEach((g, m) => {
      meide[m] = g === farbe ? 1 : 0;
    });
    if (!lege(gitter, n)) {
      alsFahne.add(n);
      continue;
    }
    farben[n] = farbe;
    // Bisher ungekreuzte Netze brauchen jetzt auch eine Farbe.
    for (const m of gitter.gekreuzte(n + 1)) {
      farben[m - 1] ??= (farbe % KENNFARBEN) + 1;
    }
  }
  const funde = kreuzungen();
  const gekreuzt = new Set(funde.flatMap((f) => [f.a, f.b]));
  farben.forEach((_, n) => {
    if (!gekreuzt.has(n)) farben[n] = null;
  });

  // Segmente und Abzweige aus den belegten Kanten.
  const welt = (n: number): Punkt => ({
    x: x0 + (n % breite) * RASTER,
    y: y0 + Math.floor(n / breite) * RASTER,
  });
  const segmente: Segment[] = [];
  const sammle = (kanten: Int32Array, schritt: number, linien: number) => {
    const laenge = (breite * hoehe) / linien;
    for (let linie = 0; linie < linien; linie++) {
      let anfang = -1;
      let netz = 0;
      for (let i = 0; i <= laenge; i++) {
        const n = schritt === 1 ? linie * breite + i : i * breite + linie;
        const hier = i < laenge ? kanten[n] : 0;
        if (hier === netz) continue;
        if (netz !== 0) {
          segmente.push({ netz: netz - 1, von: welt(anfang), bis: welt(n) });
        }
        anfang = n;
        netz = hier;
      }
    }
  };
  sammle(gitter.kanteW, 1, hoehe);
  sammle(gitter.kanteS, breite, breite);
  const punkte: Bild["punkte"] = [];
  for (let n = breite; n < breite * hoehe; n++) {
    // Abzweigen kann nur ein Netz, das den Knoten allein hat.
    const k = gitter.knotenW[n] || gitter.knotenS[n];
    if (k !== 0 && gitter.grad(n, k) >= 3) {
      punkte.push({ ...welt(n), netz: k - 1 });
    }
  }

  const schilder: Schild[] = [];
  const fahnen: Schild[] = [];
  const konstanten: Schild[] = [];
  const marken: Bild["marken"] = [];
  for (const { pin } of rasterPins) {
    const netz = pin.netz as number;
    const { name, konstante } = netze[netz];
    const marke = (text: string): Schild => ({
      netz,
      pin: { x: pin.x, y: pin.y },
      text,
      kasten: beschriftung(pin, text),
    });
    const stummel = () => {
      const fern = pin.x + (pin.seite === "rechts" ? RASTER : -RASTER);
      segmente.push({
        netz,
        von: { x: pin.x, y: pin.y },
        bis: { x: fern, y: pin.y },
      });
    };
    if (konstante !== undefined) {
      konstanten.push(marke(String(konstante)));
      stummel();
    } else if (alsFahne.has(netz)) {
      fahnen.push(marke(name));
      stummel();
    } else if (farben[netz] !== null) {
      schilder.push(marke(name));
    }
    const teil = teilText.get(pin);
    if (teil !== undefined) {
      marken.push({ text: teil, kasten: beschriftung(pin, teil, true) });
    }
  }

  return {
    bausteine,
    anschluesse,
    segmente,
    punkte,
    kreuzungen: funde.map((f) => ({ ...welt(f.n), netze: [f.a, f.b] })),
    farben,
    schilder,
    fahnen,
    konstanten,
    marken,
    lagen: Object.fromEntries(bausteine.map((b) => [b.id, { x: b.x, y: b.y }])),
    rahmen: Object.fromEntries(
      anschluesse.map((a) => [
        rahmenSchluessel(a.art, a.pin.name),
        { x: a.pin.x, y: a.pin.y },
      ]),
    ),
  };
}
