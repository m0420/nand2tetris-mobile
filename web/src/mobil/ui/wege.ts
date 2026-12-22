// Wie Leitungen laufen: nur waagerecht und senkrecht, mit runden Ecken, um
// Bausteine herum. Leitungen verschiedener Netze halten Spuren Abstand, die
// eines Netzes teilen sich einen Stamm. Reine Rechnung im Bild; gespeichert
// wird nichts: Dieselben Lagen geben immer dieselben Wege.
import type { Kasten, Punkt } from "./leitung";

/** Eine Leitung von einem Ausgang (nach rechts) zu einem Eingang. */
export interface Strecke {
  id: string;
  /** Strecken eines Netzes dürfen aufeinander liegen. */
  netz: number;
  a: Punkt;
  b: Punkt;
  /** Bausteine an ihren Enden; die Kacheln am Rand sind keine. */
  von?: string;
  nach?: string;
  /** Platz für die Beschriftung am Ziel, direkt vor dem Pin. */
  schild?: number;
}

export interface Weg {
  /** Der Pfad für `<path d>`. */
  d: string;
  punkte: Punkt[];
}

interface Stueck {
  waagerecht: boolean;
  /** Die Lage quer zur Richtung. */
  bei: number;
  ab: number;
  bis: number;
}

const stuecke = (punkte: readonly Punkt[]): Stueck[] =>
  punkte.slice(1).map((q, i) => {
    const p = punkte[i];
    const waagerecht = p.y === q.y;
    const [u, v] = waagerecht ? [p.x, q.x] : [p.y, q.y];
    return {
      waagerecht,
      bei: waagerecht ? p.y : p.x,
      ab: Math.min(u, v),
      bis: Math.max(u, v),
    };
  });

/** Ohne doppelte Punkte und ohne solche, an denen es geradeaus geht. */
function schlank(punkte: readonly Punkt[]): Punkt[] {
  const aus: Punkt[] = [];
  for (const p of punkte) {
    const [vor, letzter] = [aus.at(-2), aus.at(-1)];
    if (letzter && letzter.x === p.x && letzter.y === p.y) continue;
    if (
      vor &&
      letzter &&
      ((vor.x === letzter.x && letzter.x === p.x) ||
        (vor.y === letzter.y && letzter.y === p.y))
    ) {
      aus.pop();
    }
    aus.push(p);
  }
  return aus;
}

const zahl = (n: number) => Math.round(n * 10) / 10;

/** Ein Streckenzug mit runden Ecken. */
export function pfad(punkte: readonly Punkt[], radius: number): string {
  const teile = [`M${zahl(punkte[0].x)} ${zahl(punkte[0].y)}`];
  for (let i = 1; i < punkte.length; i++) {
    const [p, q, n] = [punkte[i - 1], punkte[i], punkte[i + 1]];
    if (!n) {
      teile.push(`L${zahl(q.x)} ${zahl(q.y)}`);
      break;
    }
    const hin = Math.hypot(q.x - p.x, q.y - p.y);
    const weg = Math.hypot(n.x - q.x, n.y - q.y);
    const r = Math.min(radius, hin / 2, weg / 2);
    const vor = {
      x: q.x - ((q.x - p.x) / hin) * r,
      y: q.y - ((q.y - p.y) / hin) * r,
    };
    const nach = {
      x: q.x + ((n.x - q.x) / weg) * r,
      y: q.y + ((n.y - q.y) / weg) * r,
    };
    teile.push(
      `L${zahl(vor.x)} ${zahl(vor.y)}Q${zahl(q.x)} ${zahl(q.y)} ${zahl(nach.x)} ${zahl(nach.y)}`,
    );
  }
  return teile.join("");
}

/** Was ein Weg kostet, in pt Umweg. */
const KOSTEN = {
  baustein: 5000,
  /** Aufeinander liegen heißt: nicht zu unterscheiden. */
  verdeckt: 400,
  kreuzung: 14,
  knick: 10,
};

/** Was schon liegt, nach `bei` geordnet: Gefragt wird nur nach einem Streifen. */
class Gelegt {
  readonly stuecke: (Stueck & { netz: number })[] = [];

  /** Der erste Index mit `bei >= wert`. */
  ab(wert: number): number {
    let [lo, hi] = [0, this.stuecke.length];
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (this.stuecke[m].bei < wert) lo = m + 1;
      else hi = m;
    }
    return lo;
  }

  lege(t: Stueck, netz: number) {
    this.stuecke.splice(this.ab(t.bei), 0, { ...t, netz });
  }
}

/**
 * Führt alle Strecken, eine nach der anderen in fester Reihenfolge; jede weicht
 * denen aus, die schon liegen. `getragen` ist der Baustein am Finger: Seine
 * Leitungen kommen zuletzt, und die übrigen kennen ihn nicht. So bewegt sich
 * beim Ziehen nur, was an ihm hängt.
 */
export function fuehre(
  strecken: readonly Strecke[],
  kaesten: ReadonlyMap<string, Kasten>,
  massstab = 1,
  getragen?: string,
): Map<string, Weg> {
  const m = Math.min(1, massstab);
  /** So weit läuft eine Leitung gerade aus ihrem Pin heraus. */
  const stummel = Math.max(7, 14 * m);
  const spur = Math.max(4.5, 9 * m);
  const luft = Math.max(3, 7 * m);
  const radius = Math.max(4, 8 * m);
  const [waagerechte, senkrechte] = [new Gelegt(), new Gelegt()];
  /** Die Stücke jedes Netzes, die schon liegen, in ihrer Reihenfolge. */
  const stamm = new Map<number, Stueck[]>();
  const wege = new Map<string, Weg>();
  const haengt = (s: Strecke) =>
    getragen !== undefined && (s.von === getragen || s.nach === getragen);
  const folge = [
    ...strecken.filter((s) => !haengt(s)),
    ...strecken.filter(haengt),
  ];

  /** Die Kästen mit der Luft, die Leitungen zu ihnen halten. */
  const alle = [...kaesten].map(([id, k]) => ({
    id,
    k,
    links: k.x - luft + 0.5,
    rechts: k.x + k.breite + luft - 0.5,
    oben: k.y - luft + 0.5,
    unten: k.y + k.hoehe + luft - 0.5,
  }));
  const ohneGetragen = alle.filter(({ id }) => id !== getragen);

  for (const s of folge) {
    const { a, b } = s;
    const hindernisse = haengt(s) ? alle : ohneGetragen;
    const geschwister = stamm.get(s.netz) ?? [];
    let beste: Punkt[] = [a, b];
    let preis = Number.POSITIVE_INFINITY;
    const kosten = (punkte: readonly Punkt[]): number => {
      const zug = stuecke(schlank(punkte));
      let summe = (zug.length - 1) * KOSTEN.knick;
      for (const t of zug) summe += t.bis - t.ab;
      /** So viel kann ein gemeinsamer Stamm höchstens noch sparen. */
      const nachlass = geschwister.length > 0 ? summe * 0.6 : 0;
      for (let i = 0; i < zug.length; i++) {
        const t = zug[i];
        if (summe - nachlass > preis) return summe;
        for (const h of hindernisse) {
          // Am eigenen Baustein beginnt und endet die Leitung.
          if (i === 0 && h.id === s.von) continue;
          if (i === zug.length - 1 && h.id === s.nach) continue;
          if (
            t.waagerecht
              ? t.bei > h.oben &&
                t.bei < h.unten &&
                t.bis > h.links &&
                t.ab < h.rechts
              : t.bei > h.links &&
                t.bei < h.rechts &&
                t.bis > h.oben &&
                t.ab < h.unten
          ) {
            summe += KOSTEN.baustein;
          }
        }
        const laengs = t.waagerecht ? waagerechte : senkrechte;
        const quer = t.waagerecht ? senkrechte : waagerechte;
        const neben = laengs.stuecke;
        for (let n = laengs.ab(t.bei - spur * 0.7); n < neben.length; n++) {
          const l = neben[n];
          if (l.bei > t.bei + spur * 0.7) break;
          const gemeinsam = Math.min(l.bis, t.bis) - Math.max(l.ab, t.ab);
          if (l.netz === s.netz) {
            if (l.bei === t.bei && gemeinsam > 0) summe -= gemeinsam * 0.6;
          } else if (
            gemeinsam > -spur / 2 &&
            Math.abs(l.bei - t.bei) < spur * 0.7
          ) {
            summe += KOSTEN.verdeckt + gemeinsam;
          }
        }
        // Ab hier wird dieses Stück nur noch teurer.
        if (summe - nachlass > preis) return summe;
        const kreuzend = quer.stuecke;
        for (let n = quer.ab(t.ab); n < kreuzend.length; n++) {
          const l = kreuzend[n];
          if (l.bei >= t.bis) break;
          if (
            l.netz !== s.netz &&
            l.bei > t.ab &&
            t.bei > l.ab &&
            t.bei < l.bis
          ) {
            summe += KOSTEN.kreuzung;
          }
        }
      }
      return summe;
    };
    const versuche = (punkte: Punkt[], zuschlag = 0) => {
      const k = kosten(punkte) + zuschlag;
      if (k >= preis - 0.01) return false;
      preis = k;
      beste = punkte;
      return true;
    };
    const vorn = a.x + stummel;
    const hinten = Math.max(
      b.x - stummel - (s.schild ?? 0) * m,
      Math.min(b.x - stummel, vorn),
    );

    if (b.x > a.x && Math.abs(a.y - b.y) < 0.75) {
      versuche([a, { x: b.x, y: a.y }]);
    }
    // Ein Knick hin, einer zurück: `─┐└─`. Lieber nah am Ziel, dort beginnt
    // der Pin, zu dem die Leitung gehört.
    const knick = (x: number) =>
      versuche(
        [a, { x, y: a.y }, { x, y: b.y }, b],
        Math.abs(x - hinten) * 0.04,
      );
    if (hinten >= vorn) {
      const xs = [
        ...geschwister.flatMap((l) => (l.waagerecht ? [] : [l.bei])),
        ...hindernisse.flatMap(({ k }) => [k.x - luft, k.x + k.breite + luft]),
      ];
      for (let k = 0; k < 7; k++) xs.push(hinten - k * spur, vorn + k * spur);
      for (const x of new Set(xs)) if (x >= vorn && x <= hinten) knick(x);
    } else if (b.x - a.x > 8) {
      knick((a.x + b.x) / 2);
    }
    // Kein Weg frei oder es geht zurück: außen herum, `─┐` `└──┐` `└─`.
    if (preis >= KOSTEN.baustein) {
      const ys = [(a.y + b.y) / 2];
      for (const l of geschwister) if (l.waagerecht) ys.push(l.bei);
      for (const { k } of hindernisse) {
        for (let n = 0; n < 4; n++) {
          ys.push(k.y - luft - n * spur, k.y + k.hoehe + luft + n * spur);
        }
      }
      let bogen = { x1: vorn, y: ys[0], x2: hinten };
      const umweg = (neu: Partial<typeof bogen>) => {
        const v = { ...bogen, ...neu };
        const punkte = [
          a,
          { x: v.x1, y: a.y },
          { x: v.x1, y: v.y },
          { x: v.x2, y: v.y },
          { x: v.x2, y: b.y },
          b,
        ];
        if (versuche(punkte)) bogen = v;
      };
      const hoehen = new Set(ys);
      for (let runde = 0; runde < 2; runde++) {
        const { x1, x2 } = bogen;
        for (const y of hoehen) umweg({ y });
        for (let k = 0; k < 6; k++) umweg({ x1: vorn + k * spur });
        for (let k = 0; k < 6; k++) umweg({ x2: hinten - k * spur });
        // Mit denselben Seiten käme in der nächsten Runde dasselbe heraus.
        if (bogen.x1 === x1 && bogen.x2 === x2) break;
      }
    }
    const punkte = schlank(beste);
    wege.set(s.id, { d: pfad(punkte, radius), punkte });
    const gelegt = stuecke(punkte);
    for (const t of gelegt) {
      (t.waagerecht ? waagerechte : senkrechte).lege(t, s.netz);
    }
    stamm.set(s.netz, [...geschwister, ...gelegt]);
  }
  return wege;
}

/** Wo sich ein Netz verzweigt: die Punkte, an denen Wege auseinandergehen. */
export function abzweige(wege: readonly Weg[]): Punkt[] {
  const aus = new Map<string, Punkt>();
  wege.forEach((w, i) => {
    for (const v of wege.slice(0, i)) {
      let k = 0;
      while (
        k < Math.min(w.punkte.length, v.punkte.length) &&
        w.punkte[k].x === v.punkte[k].x &&
        w.punkte[k].y === v.punkte[k].y
      ) {
        k++;
      }
      const [p, q, r] = [w.punkte[k - 1], w.punkte[k], v.punkte[k]];
      if (!p || !q || !r) continue;
      const weit = (z: Punkt) => Math.abs(z.x - p.x) + Math.abs(z.y - p.y);
      const richtung = (z: Punkt) =>
        `${Math.sign(z.x - p.x)},${Math.sign(z.y - p.y)}`;
      // Gleiche Richtung: Der kürzere knickt ab, der längere läuft weiter.
      const punkt = richtung(q) !== richtung(r) ? p : weit(q) < weit(r) ? q : r;
      // Am Pin selbst steht schon ein Punkt.
      if (punkt === w.punkte[0]) continue;
      aus.set(`${punkt.x},${punkt.y}`, punkt);
    }
  });
  return [...aus.values()];
}

/** Abstand eines Punkts zu einer Leitung. */
export function abstandZu({ punkte }: Pick<Weg, "punkte">, p: Punkt) {
  let beste = Number.POSITIVE_INFINITY;
  for (let i = 1; i < punkte.length; i++) {
    const von = punkte[i - 1];
    const dx = punkte[i].x - von.x;
    const dy = punkte[i].y - von.y;
    const l = dx * dx + dy * dy;
    const t =
      l === 0
        ? 0
        : Math.max(
            0,
            Math.min(1, ((p.x - von.x) * dx + (p.y - von.y) * dy) / l),
          );
    beste = Math.min(
      beste,
      Math.hypot(p.x - von.x - t * dx, p.y - von.y - t * dy),
    );
  }
  return beste;
}
