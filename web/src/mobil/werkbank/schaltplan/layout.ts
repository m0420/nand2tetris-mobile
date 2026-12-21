// Die Layout-Datei eines Chips (`/layouts/<kapitel>/<Chip>.json`): Lagen der
// Bausteine und Reihenfolge der Kacheln neben den Eingängen (`fest`,
// eingaenge.ts). Neue Lagen rechnet anordnung.ts; hier wird nur gelesen und
// geschrieben.
import type { FileSystem } from "@davidsouther/jiffies/fs.ts";
import type { Punkt } from "../../ui/leitung";
import type { Teil } from "./modell";

/** Lage (linke obere Ecke) je `Teil.id`. */
export type Lagen = Record<string, Punkt>;

const reihen = new Map<string, Promise<unknown>>();

/**
 * Ändert ein Feld der Datei und lässt die anderen stehen. Alle Schreiber einer
 * Datei kommen nacheinander dran, damit keiner den anderen überschreibt.
 */
export function aendereLayout(
  fs: Pick<FileSystem, "readFile" | "writeFile">,
  pfad: string,
  schreibe: (alt: string) => string,
): Promise<void> {
  const reihe = (reihen.get(pfad) ?? Promise.resolve())
    .then(async () => {
      const alt = await fs.readFile(pfad).catch(() => "");
      await fs.writeFile(pfad, schreibe(alt));
    })
    .catch((fehler) => console.error("Layout nicht gesichert", fehler));
  reihen.set(pfad, reihe);
  return reihe;
}

/** Unlesbares gilt als leer. */
function dokument(text: string): Record<string, unknown> {
  try {
    const inhalt: unknown = JSON.parse(text);
    return typeof inhalt === "object" && inhalt !== null
      ? (inhalt as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/** Die gespeicherte Lage eines Bausteins und woran er wiederzuerkennen ist. */
export interface Platz {
  /** Bleibt ein Leben lang gleich, auch wenn sich seine Drähte ändern. */
  nr: number;
  name: string;
  /** Seine Drähte beim letzten Speichern. */
  draehte: string[];
  x: number;
  y: number;
  /**
   * Der Baustein steht nicht mehr im Text; Rückgängig holt ihn her zurück. Je
   * höher die Zahl, desto später ging er.
   */
  weg?: number;
}

/** Die Nummer für einen neuen Platz. */
export const naechsteNr = (plaetze: readonly Platz[]) =>
  1 + Math.max(-1, ...plaetze.map((p) => p.nr));

/**
 * Die Texte, die der Schaltplan nacheinander sah, mit den Nummern ihrer Plätze
 * in der Reihenfolge des Textes. Der Text allein verrät unter gleichen
 * Bausteinen nicht, welchen eine Änderung traf; Rückgängig und Wiederholen
 * laufen diese Liste entlang und treffen so genau den, den die Änderung traf.
 */
export interface Verlauf {
  schritte: { text: string; nrs?: number[] }[];
  /** Der Schritt, bei dem der Text gerade steht. */
  pos: number;
  /**
   * Wer Rückgängig (-1) oder Wiederholen (1) drückt, sagt es hier an; gleiche
   * Texte vor und hinter `pos` lassen sich sonst nicht unterscheiden.
   */
  richtung?: -1 | 1;
}

export const neuerVerlauf = (): Verlauf => ({ schritte: [], pos: -1 });

/** So viele Schritte reichen, wie der Editor zurückgehen kann. */
const VERLAUF_GRENZE = 200;

/** Eine Änderung des Schaltplans: Was nach `pos` kam, gilt nicht mehr. */
export function trage(verlauf: Verlauf, text: string, nrs?: number[]) {
  const jetzt = verlauf.schritte[verlauf.pos];
  if (jetzt?.text === text) {
    jetzt.nrs = nrs ?? jetzt.nrs;
    return;
  }
  verlauf.schritte.splice(verlauf.pos + 1, Number.POSITIVE_INFINITY, {
    text,
    nrs,
  });
  verlauf.pos = verlauf.schritte.length - 1;
  if (verlauf.schritte.length > VERLAUF_GRENZE) {
    verlauf.schritte.shift();
    verlauf.pos--;
  }
}

/**
 * Der Text steht jetzt so da, durch den Schaltplan oder von woanders her. Ein
 * Text aus der Liste ist Rückgängig oder Wiederholen (der nächste gleiche),
 * jeder andere eine Änderung von Hand.
 */
export function sieh(verlauf: Verlauf, text: string): number[] | undefined {
  const { schritte } = verlauf;
  if (schritte[verlauf.pos]?.text !== text) {
    let nah = -1;
    const zuerst = verlauf.richtung ?? -1;
    for (let d = 1; d < schritte.length && nah < 0; d++) {
      for (const seite of [zuerst, -zuerst]) {
        if (nah < 0 && schritte[verlauf.pos + seite * d]?.text === text) {
          nah = verlauf.pos + seite * d;
        }
      }
    }
    if (nah < 0) trage(verlauf, text);
    else verlauf.pos = nah;
    verlauf.richtung = undefined;
  }
  return schritte[verlauf.pos].nrs;
}

/** Hält fest, wer im heutigen Text wer ist. */
export function merke(verlauf: Verlauf, nrs: number[] | undefined) {
  const jetzt = verlauf.schritte[verlauf.pos];
  if (jetzt && nrs) jetzt.nrs = nrs;
}

const naechstesWeg = (plaetze: readonly Platz[]) =>
  1 + Math.max(0, ...plaetze.map((p) => p.weg ?? 0));

/** Merkt den Platz eines Bausteins, den jemand entfernt. */
export function entfernt(
  plaetze: readonly Platz[],
  platz: Platz | undefined,
): Platz[] {
  const weg = naechstesWeg(plaetze);
  return plaetze.map((p) => (p === platz ? { ...p, weg } : p));
}

/** So viele entfernte Bausteine behält die Datei. */
const WEG_GRENZE = 32;

/**
 * Mit welchen Maßen die Lagen gespeichert sind. Bis Fassung 1 waren Bausteine
 * größer: Ihre Lagen rücken beim Lesen im selben Verhältnis zusammen.
 */
const FASSUNG = 2;
const VERHAELTNIS = 0.68;

export function liesPlaetze(text: string): Platz[] {
  const { lagen, fassung } = dokument(text);
  if (!Array.isArray(lagen)) return [];
  const mal = fassung === FASSUNG ? 1 : VERHAELTNIS;
  return (lagen as Platz[])
    .filter(
      (p) =>
        typeof p?.name === "string" &&
        Number.isFinite(p.nr) &&
        Array.isArray(p.draehte) &&
        Number.isFinite(p.x) &&
        Number.isFinite(p.y),
    )
    .map((p) => ({ ...p, x: Math.round(p.x * mal), y: Math.round(p.y * mal) }));
}

/** In welcher Folge die Kacheln stehen, von oben; Fehlendes kommt ans Ende. */
export interface Reihen {
  ein: string[];
  aus: string[];
}

export const KEINE_REIHEN: Reihen = { ein: [], aus: [] };

export function liesReihen(text: string): Reihen {
  const { reihen } = dokument(text);
  const namen = (seite: unknown) =>
    Array.isArray(seite)
      ? seite.filter((n): n is string => typeof n === "string")
      : [];
  const r = (reihen ?? {}) as Partial<Record<keyof Reihen, unknown>>;
  return { ein: namen(r.ein), aus: namen(r.aus) };
}

/** Sortiert `pins` nach `folge`; was sie nicht nennt, bleibt dahinter. */
export function inReihe<T extends { name: string }>(
  pins: readonly T[],
  folge: readonly string[],
): T[] {
  const rang = (p: T) => {
    const i = folge.indexOf(p.name);
    return i < 0 ? folge.length : i;
  };
  return [...pins].sort((a, b) => rang(a) - rang(b));
}

/** `rahmen` gehörte zu Fassung 1 und fällt weg. */
export const schreibeLayout = (
  text: string,
  lagen: Platz[],
  reihen: Reihen,
): string => {
  const { rahmen: _, ...rest } = dokument(text);
  return JSON.stringify({ ...rest, fassung: FASSUNG, lagen, reihen });
};

const draehteVon = (teil: Teil): string[] =>
  teil.draehte
    .filter((d) => d.wert !== null)
    .map((d) => `${d.pin}${d.teil}=${d.wert}${d.busteil}`)
    .sort();

/**
 * Welcher Platz zu welchem Baustein des Textes gehört. Die Liste steht in der
 * Reihenfolge des Textes, entfernte Plätze an ihrer alten Stelle. Verbinden und
 * Trennen ordnen nichts um, deshalb gilt zuerst die Reihenfolge: Ein Baustein
 * behält seinen Platz, wie immer er jetzt verdrahtet ist. Kommt einer dazu oder
 * geht einer, entscheiden unter den Reihenfolgen, die gleich viele zuordnen,
 * die gemeinsamen Drähte. Entfernte Plätze kehren nur zu genau denselben
 * Drähten zurück. Weiß der Verlauf (`bekannt`) schon, wer wer ist, gilt er.
 */
export function ordne(
  plaetze: readonly Platz[],
  teile: readonly Teil[],
  bekannt?: readonly number[],
): (Platz | undefined)[] {
  const gemerkt =
    bekannt?.length === teile.length
      ? bekannt.map((nr, i) =>
          plaetze.find((p) => p.nr === nr && p.name === teile[i].name),
        )
      : [];
  if (gemerkt.length > 0 && gemerkt.every((p) => p)) return gemerkt;

  const draehte = teile.map(draehteVon);
  const gemeinsam = (i: number, p: Platz) =>
    draehte[i].filter((d) => p.draehte.includes(d)).length;
  const gleich = (i: number, p: Platz) =>
    p.draehte.length === draehte[i].length &&
    gemeinsam(i, p) === draehte[i].length;
  // Belegte Plätze zählen vor entfernten, beide vor der Ähnlichkeit. Gleichen
  // sich zwei entfernte, kommt der zuletzt entfernte zuerst zurück.
  const wert = (i: number, p: Platz) => {
    if (p.name !== teile[i].name) return undefined;
    if (p.weg) return gleich(i, p) ? 1e4 + p.weg / 1000 : undefined;
    return 1e8 + 2 * gemeinsam(i, p) + (gleich(i, p) ? 1 : 0);
  };

  // Die beste Zuordnung, die die Reihenfolge wahrt (wie ein Textvergleich).
  const summe = Array.from({ length: teile.length + 1 }, () =>
    new Array<number>(plaetze.length + 1).fill(0),
  );
  const mit = (i: number, k: number) => {
    const w = wert(i, plaetze[k]);
    return w === undefined ? -1 : w + summe[i + 1][k + 1];
  };
  for (let i = teile.length - 1; i >= 0; i--) {
    for (let k = plaetze.length - 1; k >= 0; k--) {
      summe[i][k] = Math.max(summe[i + 1][k], summe[i][k + 1], mit(i, k));
    }
  }
  const ziel: (Platz | undefined)[] = teile.map(() => undefined);
  for (let i = 0, k = 0; i < teile.length && k < plaetze.length; ) {
    if (summe[i][k] === mit(i, k)) ziel[i++] = plaetze[k++];
    else if (summe[i][k] === summe[i + 1][k]) i++;
    else k++;
  }

  // Im Text umgestellte Zeilen fallen aus der Reihenfolge.
  const frei = new Set(plaetze.filter((p) => !p.weg && !ziel.includes(p)));
  for (const passt of [gleich, () => true]) {
    teile.forEach((teil, i) => {
      if (ziel[i]) return;
      const platz = [...frei].find((p) => p.name === teil.name && passt(i, p));
      if (platz) {
        ziel[i] = platz;
        frei.delete(platz);
      }
    });
  }
  return ziel;
}

/** Die Lagen der Bausteine dieses Textes, je `id`. */
export function lagenVon(
  plaetze: readonly Platz[],
  teile: readonly Teil[],
  bekannt?: readonly number[],
): Lagen {
  const zugeordnet = ordne(plaetze, teile, bekannt);
  return Object.fromEntries(
    teile.flatMap((t, i) => {
      const p = zugeordnet[i];
      return p ? [[t.id, { x: p.x, y: p.y }]] : [];
    }),
  );
}

/** Hält die Lagen samt den heutigen Drähten fest; der Rest gilt als entfernt. */
export function haltFest(
  plaetze: readonly Platz[],
  teile: readonly Teil[],
  lagen: Lagen,
  bekannt?: readonly number[],
): Platz[] {
  const ziel = ordne(plaetze, teile, bekannt);
  let frei = naechsteNr(plaetze);
  const neu = teile.map((teil, i): Platz | undefined => {
    const lage = lagen[teil.id];
    if (!lage) return undefined;
    return {
      nr: ziel[i]?.nr ?? frei++,
      name: teil.name,
      draehte: draehteVon(teil),
      ...lage,
    };
  });
  // Belegte Plätze werden ersetzt, die übrigen bleiben als entfernt stehen.
  const jetzt = naechstesWeg(plaetze);
  const liste = plaetze.map((p) => {
    const i = ziel.indexOf(p);
    return (i < 0 ? undefined : neu[i]) ?? { ...p, weg: p.weg ?? jetzt };
  });
  // Ein neuer Baustein steht hinter seinem Vorgänger im Text.
  let stelle = 0;
  neu.forEach((eintrag, i) => {
    if (!eintrag) return;
    if (ziel[i]) stelle = liste.indexOf(eintrag) + 1;
    else liste.splice(stelle++, 0, eintrag);
  });
  const alte = liste.flatMap((p) => p.weg ?? []).sort((a, b) => b - a);
  const grenze = alte[WEG_GRENZE] ?? 0;
  return liste.filter((p) => !p.weg || p.weg > grenze);
}

/** Die Nummern der Plätze dieses Textes in seiner Reihenfolge. */
export function nummern(
  plaetze: readonly Platz[],
  teile: readonly Teil[],
  bekannt?: readonly number[],
): number[] | undefined {
  const nrs = ordne(plaetze, teile, bekannt).map((p) => p?.nr);
  return nrs.every((nr) => nr !== undefined) ? (nrs as number[]) : undefined;
}
