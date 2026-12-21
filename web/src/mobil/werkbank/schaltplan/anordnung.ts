// Wo Bausteine von selbst hinkommen: alle auf einmal beim ersten Öffnen und auf
// „Aufräumen“, einzelne auf den nächsten freien Platz. Der Signalfluss geht von
// links nach rechts. Reine Rechnung in Weltkoordinaten.
import { touch } from "../../theme/touch";
import type { Kasten, Punkt } from "../../ui/leitung";

export interface Knoten {
  id: string;
  breite: number;
  hoehe: number;
  /** Was links vor seinen Pins steht: Schilder und Bit-Angaben. */
  davor?: number;
  /** Merkt sich seinen Wert: Von hier läuft eine Rückkopplung zurück. */
  getaktet?: boolean;
}

/** Eine Leitung: `von` und `nach` sind Bausteine oder der Rand des Chips. */
export interface Kante {
  von: string | null;
  nach: string | null;
  /** Höhe der Pins über der Mitte ihres Bausteins oder ihres Rands. */
  vonY: number;
  nachY: number;
}

/** Senkrecht genügt weniger Luft als waagerecht, wo die Leitungen laufen. */
const LUFT = touch["part-gap"] / 2;
/** So viel Platz braucht eine Leitung, die an Bausteinen vorbeiläuft. */
const SPUR = 10;
/**
 * Alle Pins liegen in ihrem Baustein auf geraden Zahlen: Auf diesem Raster
 * bleibt eine gerade Leitung gerade.
 */
const RASTER = 2;
const aufRaster = (n: number) => Math.round(n / RASTER) * RASTER;

/** Spalte je Baustein: eine hinter dem spätesten, von dem er etwas bekommt. */
function spalten(knoten: readonly Knoten[], kanten: readonly Kante[]) {
  const vor = new Map(knoten.map((k) => [k.id, [] as string[]]));
  const speist = (von: string, ziel: string, war = new Set<string>()) => {
    if (von === ziel) return true;
    if (war.has(von)) return false;
    war.add(von);
    return kanten.some(
      (e): boolean => e.von === von && !!e.nach && speist(e.nach, ziel, war),
    );
  };
  const getaktet = new Set(knoten.filter((k) => k.getaktet).map((k) => k.id));
  for (const { von, nach } of kanten) {
    if (!von || !nach || von === nach) continue;
    // Eine Schleife beginnt hinter dem Baustein, der sich den Wert merkt.
    if (getaktet.has(von) && speist(nach, von)) continue;
    vor.get(nach)?.push(von);
  }
  const spalte = new Map<string, number>();
  const offen = new Set<string>();
  const besuche = (id: string): number => {
    const fertig = spalte.get(id);
    if (fertig !== undefined) return fertig;
    offen.add(id);
    // Wer schon auf dem Weg liegt, schließt eine Schleife über einen Takt.
    const davor = (vor.get(id) ?? []).filter((v) => !offen.has(v)).map(besuche);
    offen.delete(id);
    const n = 1 + Math.max(-1, ...davor);
    spalte.set(id, n);
    return n;
  };
  for (const k of knoten) besuche(k.id);
  return spalte;
}

/** Was in einer Spalte steht: ein Baustein oder der Durchlass einer Leitung. */
interface Platz {
  id: string;
  hoehe: number;
  breite: number;
  leitung: boolean;
  davor?: number;
}

/** Ein Stück zwischen zwei Nachbarspalten; `null` ist der Rand des Chips. */
interface Glied {
  von: Platz | null;
  nach: Platz | null;
  vonY: number;
  nachY: number;
  netz: string;
}

const median = (werte: readonly number[]) =>
  [...werte].sort((a, b) => a - b)[(werte.length - 1) >> 1];

/**
 * Stellt eine Spalte so nah wie möglich an ihre Wünsche, ohne die Folge zu
 * ändern und ohne dass sich etwas berührt. Der Median trifft einen Wunsch
 * genau: Dort wird eine Leitung gerade.
 */
function stelle(
  spalte: readonly Platz[],
  wunsch: (p: Platz) => number,
  mitte: Map<Platz, number>,
) {
  let versatz = 0;
  const stapel: { plaetze: [Platz, number][]; werte: number[]; y: number }[] =
    [];
  spalte.forEach((p, i) => {
    const davor = spalte[i - 1];
    if (davor) {
      const luft = davor.leitung || p.leitung ? SPUR : LUFT;
      versatz += (davor.hoehe + p.hoehe) / 2 + luft;
    }
    // Ohne den Mindestabstand gerechnet, müssen die Werte nur noch steigen.
    const y = wunsch(p) - versatz;
    let block = { plaetze: [[p, versatz] as [Platz, number]], werte: [y], y };
    for (;;) {
      const oben = stapel.at(-1);
      if (!oben || oben.y <= block.y) break;
      stapel.pop();
      const werte = [...oben.werte, ...block.werte];
      block = {
        plaetze: [...oben.plaetze, ...block.plaetze],
        werte,
        y: median(werte),
      };
    }
    stapel.push(block);
  });
  for (const { plaetze, y } of stapel) {
    for (const [p, v] of plaetze) mitte.set(p, y + v);
  }
}

/**
 * Ordnet alle Bausteine: Spalten nach Signalfluss, wenige Kreuzungen, möglichst
 * viele gerade Leitungen. Lange Leitungen bekommen in jeder Spalte, an der sie
 * vorbeilaufen, einen eigenen Durchlass.
 */
export function ordneAn(
  knoten: readonly Knoten[],
  kanten: readonly Kante[],
): Record<string, Punkt> {
  if (knoten.length === 0) return {};
  const spalte = spalten(knoten, kanten);
  const s = (id: string) => spalte.get(id) ?? 0;
  // Wer mehr Bausteine speist, als ihn speisen, rückt an seine Abnehmer heran.
  for (const k of [...knoten].sort((a, b) => s(b.id) - s(a.id))) {
    const hin = kanten.filter(
      (e) => e.von === k.id && e.nach && s(e.nach) > s(k.id),
    );
    const her = kanten.filter((e) => e.nach === k.id && e.von);
    if (hin.length > her.length) {
      spalte.set(k.id, Math.min(...hin.map((e) => s(e.nach ?? ""))) - 1);
    }
  }
  // Wer nur am Rand hängt, steht bei denen, die auch zum Ausgang gehen.
  const letzte = Math.max(...knoten.map((k) => s(k.id)));
  for (const k of knoten) {
    const allein = !kanten.some(
      (e) => (e.von === k.id && e.nach) || (e.nach === k.id && e.von),
    );
    if (allein) spalte.set(k.id, letzte);
  }
  const anzahl = 1 + Math.max(...knoten.map((k) => s(k.id)));
  const reihen: Platz[][] = Array.from({ length: anzahl }, () => []);
  const platz = new Map<string, Platz>();
  for (const k of knoten) {
    const p = { ...k, leitung: false };
    platz.set(k.id, p);
    reihen[s(k.id)].push(p);
  }
  const glieder: Glied[] = [];
  const durchlass = new Map<string, Platz>();
  for (const e of kanten) {
    const ab = e.von === null ? -1 : s(e.von);
    const bis = e.nach === null ? anzahl : s(e.nach);
    // Rückkopplungen laufen außen herum und ordnen nichts.
    if (bis <= ab) continue;
    const netz = `${e.von}:${e.vonY}`;
    let von = e.von === null ? null : (platz.get(e.von) ?? null);
    let vonY = e.vonY;
    for (let n = ab + 1; n < bis; n++) {
      const schluessel = `${netz}@${n}`;
      let p = durchlass.get(schluessel);
      if (!p) {
        p = { id: schluessel, hoehe: 0, breite: 0, leitung: true };
        durchlass.set(schluessel, p);
        reihen[n].push(p);
      }
      glieder.push({ von, nach: p, vonY, nachY: 0, netz });
      von = p;
      vonY = 0;
    }
    const nach = e.nach === null ? null : (platz.get(e.nach) ?? null);
    glieder.push({ von, nach, vonY, nachY: e.nachY, netz });
  }

  let mitte = new Map<Platz, number>();
  for (const reihe of reihen) stelle(reihe, () => 0, mitte);
  const y = (p: Platz | null, pin: number) =>
    (p ? (mitte.get(p) ?? 0) : 0) + pin;
  const her = new Map<Platz, Glied[]>();
  const hin = new Map<Platz, Glied[]>();
  for (const g of glieder) {
    if (g.nach) her.set(g.nach, [...(her.get(g.nach) ?? []), g]);
    if (g.von) hin.set(g.von, [...(hin.get(g.von) ?? []), g]);
  }
  const wuensche = (p: Platz, seite: "her" | "hin" | "beide") => [
    ...(seite === "hin"
      ? []
      : (her.get(p) ?? []).map((g) => y(g.von, g.vonY) - g.nachY)),
    ...(seite === "her"
      ? []
      : (hin.get(p) ?? []).map((g) => y(g.nach, g.nachY) - g.vonY)),
  ];
  /** Kreuzungen zuerst, dann die Höhe, die Leitungen überwinden. */
  const guete = () => {
    let kreuzungen = 0;
    let hoehe = 0;
    const lagen = glieder.map((g) => ({
      n: g.nach
        ? g.nach.leitung
          ? Number(g.nach.id.split("@")[1])
          : s(g.nach.id)
        : anzahl,
      a: y(g.von, g.vonY),
      b: y(g.nach, g.nachY),
      netz: g.netz,
    }));
    lagen.forEach((g, i) => {
      hoehe += Math.abs(g.a - g.b);
      for (const h of lagen.slice(0, i)) {
        if (h.n === g.n && h.netz !== g.netz && (g.a - h.a) * (g.b - h.b) < 0) {
          kreuzungen++;
        }
      }
    });
    // Eine gerade Leitung ist mehr wert als zwei fast gerade.
    const schief = lagen.filter((g) => Math.abs(g.a - g.b) > 1).length;
    return kreuzungen * 60 + schief * 14 + hoehe;
  };
  const ruecke = (reihe: Platz[], seite: "her" | "hin" | "beide") => {
    const mittel = new Map(
      reihe.map((p) => {
        const w = wuensche(p, seite);
        return [
          p,
          w.length
            ? w.reduce((a, b) => a + b, 0) / w.length
            : (mitte.get(p) ?? 0),
        ];
      }),
    );
    reihe.sort((a, b) => (mittel.get(a) ?? 0) - (mittel.get(b) ?? 0));
    stelle(reihe, (p) => mittel.get(p) ?? 0, mitte);
  };
  let beste = { wert: Number.POSITIVE_INFINITY, mitte, reihen };
  const merke = () => {
    const wert = guete();
    if (wert < beste.wert) {
      beste = {
        wert,
        mitte: new Map(mitte),
        reihen: reihen.map((r) => [...r]),
      };
    }
  };
  for (let runde = 0; runde < 10; runde++) {
    for (const reihe of reihen) ruecke(reihe, "her");
    merke();
    for (const reihe of [...reihen].reverse()) ruecke(reihe, "hin");
    merke();
  }
  // Von der besten Lage aus feilen: Nachbarn tauschen und jeden Baustein auf
  // die Höhe setzen, auf der eine seiner Leitungen gerade wird. Es bleibt, was
  // das Bild besser macht.
  mitte = new Map(beste.mitte);
  let wert = beste.wert;
  const besser = () => {
    const neu = guete();
    if (neu >= wert - 0.5) return false;
    wert = neu;
    return true;
  };
  for (let runde = 0; runde < 6; runde++) {
    const vorher = wert;
    for (const reihe of beste.reihen) {
      for (const p of [...reihe]) {
        for (const ziel of new Set(wuensche(p, "beide"))) {
          const alt = new Map(mitte);
          stelle(reihe, (q) => (q === p ? ziel : (alt.get(q) ?? 0)), mitte);
          if (!besser()) mitte = alt;
        }
      }
      for (let i = 0; i + 1 < reihe.length; i++) {
        const alt = new Map(mitte);
        const [a, b] = [reihe[i], reihe[i + 1]];
        [reihe[i], reihe[i + 1]] = [b, a];
        const hoehe = new Map([
          [a, alt.get(b) ?? 0],
          [b, alt.get(a) ?? 0],
        ]);
        stelle(reihe, (q) => hoehe.get(q) ?? alt.get(q) ?? 0, mitte);
        if (!besser()) {
          [reihe[i], reihe[i + 1]] = [a, b];
          mitte = alt;
        }
      }
    }
    if (wert === vorher) break;
  }

  const lagen: Record<string, Punkt> = {};
  let x = 0;
  beste.reihen.forEach((reihe, n) => {
    const breite = Math.max(0, ...reihe.map((k) => k.breite));
    for (const k of reihe) {
      if (k.leitung) continue;
      lagen[k.id] = {
        x: aufRaster(x + (breite - k.breite) / 2),
        y: aufRaster((mitte.get(k) ?? 0) - k.hoehe / 2),
      };
    }
    // Jedes Netz, das hier die Höhe wechselt, braucht seine Spur.
    const spuren = new Set(
      glieder
        .filter(
          (g) =>
            g.von &&
            reihe.includes(g.von) &&
            Math.abs(y(g.von, g.vonY) - y(g.nach, g.nachY)) > 1,
        )
        .map((g) => g.netz),
    ).size;
    const davor = Math.max(
      0,
      ...(beste.reihen[n + 1] ?? []).map((p) => p.davor ?? 0),
    );
    x +=
      breite +
      davor +
      Math.max(touch["part-gap"], 30 + Math.max(0, spuren - 1) * SPUR);
  });
  return lagen;
}

/**
 * Rückt einen losgelassenen Baustein um höchstens `spiel` in der Höhe, wenn
 * dadurch eine seiner Leitungen gerade wird. `versatz`: wie weit jeder
 * Anschluss von der Höhe seines Gegenübers entfernt ist.
 */
export function richteAus(versatz: readonly number[], spiel: number): number {
  const nah = versatz.filter((v) => Math.abs(v) <= spiel);
  return nah.reduce(
    (beste, v) => (Math.abs(v) < Math.abs(beste) ? v : beste),
    nah[0] ?? 0,
  );
}

const beruehrt = (a: Kasten, b: Kasten, luft: number) =>
  a.x < b.x + b.breite + luft &&
  b.x < a.x + a.breite + luft &&
  a.y < b.y + b.hoehe + luft &&
  b.y < a.y + a.hoehe + luft;

/**
 * Der freie Platz, der `wunsch` am nächsten liegt. Wer schon frei liegt, bleibt
 * fast, wo er ist: Er rückt nur aufs Raster.
 */
export function freierPlatz(
  kasten: Kasten,
  andere: readonly Kasten[],
  luft = touch["part-gap"] * 0.4,
): Punkt {
  const frei = (p: Punkt) =>
    !andere.some((k) => beruehrt({ ...kasten, ...p }, k, luft));
  const start = { x: aufRaster(kasten.x), y: aufRaster(kasten.y) };
  if (frei(start)) return start;
  // Der nächste freie Platz berührt immer den Rand eines Kastens.
  const xs = [start.x];
  const ys = [start.y];
  for (const k of andere) {
    xs.push(
      Math.floor((k.x - luft - kasten.breite) / RASTER) * RASTER,
      Math.ceil((k.x + k.breite + luft) / RASTER) * RASTER,
    );
    ys.push(
      Math.floor((k.y - luft - kasten.hoehe) / RASTER) * RASTER,
      Math.ceil((k.y + k.hoehe + luft) / RASTER) * RASTER,
    );
  }
  let beste = start;
  let weite = Number.POSITIVE_INFINITY;
  for (const x of xs) {
    for (const y of ys) {
      const d = Math.hypot(x - kasten.x, y - kasten.y);
      if (d < weite && frei({ x, y })) {
        beste = { x, y };
        weite = d;
      }
    }
  }
  return beste;
}
