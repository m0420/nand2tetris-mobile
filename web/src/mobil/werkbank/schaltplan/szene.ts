// Aus Modell, Signalen und Eingängen wird, was die Zeichnung zeigt. Reine
// Rechnung: Hier steht kein Ort, nur was es gibt und welchen Wert es führt.
import { touch } from "../../theme/touch";
import {
  bitsBreite,
  type Kachel,
  masse,
  type PinBild,
  pinHoehe,
  schildBreite,
  type TeilBild,
} from "../../ui/leitung";
import type { LeitungBild } from "../../ui/schaltbild";
import type { Kante, Knoten } from "./anordnung";
import {
  bereichAus,
  type PinZeile,
  schluesselVon,
  stelleVon,
  type Verbindung,
  type Verdrahtung,
} from "./modell";

/** Ein Signal aus der laufenden Simulation. */
export interface Signal {
  wert: number;
  breite: number;
}
export type Signale = ReadonlyMap<string, Signal>;

/** Eindeutiger Name einer Leitung: der Draht im Text, der sie beschreibt. */
export const leitungsId = (v: Pick<Verbindung, "teil" | "draht">) =>
  `${v.teil}/${v.draht}`;

export function teileVon({ teile, verbindungen }: Verdrahtung): TeilBild[] {
  const belegt = new Set(verbindungen.flatMap((v) => [v.von, v.nach]));
  const pin = (z: PinZeile): PinBild => ({
    schluessel: z.schluessel,
    text: z.text,
    belegt:
      belegt.has(z.schluessel) ||
      z.konstante !== undefined ||
      z.ohneQuelle !== undefined,
    schild: z.konstante === undefined ? z.ohneQuelle : String(z.konstante),
    lose: z.ohneQuelle !== undefined,
  });
  return teile.map((t) => ({
    id: t.id,
    name: t.name,
    ein: t.ein.map(pin),
    aus: t.aus.map(pin),
  }));
}

/** Wie viele Bausteine ein Netz hinter den Eingängen liegt; ein Takt zählt 0. */
export function tiefen({ teile, netze, verbindungen }: Verdrahtung): number[] {
  const getaktet = new Set(teile.filter((t) => t.getaktet).map((t) => t.id));
  const quelle = new Map(
    verbindungen.map((v) => [v.netz, stelleVon(v.von).teil]),
  );
  const fertig = new Map<number, number>();
  const tiefe = (n: number): number => {
    const schon = fertig.get(n);
    if (schon !== undefined) return schon;
    fertig.set(n, 0);
    const teil = quelle.get(n);
    const ergebnis =
      !teil || getaktet.has(teil)
        ? 0
        : 1 +
          Math.max(
            0,
            ...verbindungen
              .filter((v) => stelleVon(v.nach).teil === teil)
              .map((v) => tiefe(v.netz)),
          );
    fertig.set(n, ergebnis);
    return ergebnis;
  };
  return netze.map((_, n) => tiefe(n));
}

/** Wert einer Leitung: das Signal, bei `[a..b]` nur diese Bits. */
export function signalAuf(
  { netze }: Verdrahtung,
  v: Verbindung,
  signale: Signale | undefined,
): Signal | undefined {
  const s = signale?.get(netze[v.netz].name);
  if (!s) return undefined;
  const b = bereichAus(v.busteil);
  if (!b) return s;
  const breite = b.bis - b.von + 1;
  return { breite, wert: (s.wert >>> b.von) & (2 ** breite - 1) };
}

export function leitungenVon(
  v: Verdrahtung,
  signale: Signale | undefined,
): LeitungBild[] {
  const tiefe = tiefen(v);
  return v.verbindungen.map((verbindung) => {
    const s = signalAuf(v, verbindung, signale);
    const b = bereichAus(verbindung.busteil);
    const breite = b ? b.bis - b.von + 1 : v.netze[verbindung.netz].breite;
    return {
      id: leitungsId(verbindung),
      netz: verbindung.netz,
      von: verbindung.von,
      nach: verbindung.nach,
      wert: breite > 1 || !s ? undefined : s.wert ? 1 : 0,
      bus: breite > 1,
      tiefe: tiefe[verbindung.netz],
      text: verbindung.busteil || undefined,
    };
  });
}

/** Wie viel links vor einem Baustein steht: Schilder und Bit-Angaben. */
export function davorVon(v: Verdrahtung, teil: TeilBild): number {
  return Math.max(
    0,
    ...teil.ein.flatMap((p) =>
      p.schild === undefined ? [] : [schildBreite(p.schild) + 12],
    ),
    ...v.verbindungen.flatMap((k) =>
      k.busteil && stelleVon(k.nach).teil === teil.id
        ? [bitsBreite(k.busteil)]
        : [],
    ),
  );
}

/** Für die Anordnung: wie groß alles ist und was woran zieht. */
export function graph(
  v: Verdrahtung,
  teile: readonly TeilBild[],
  kacheln: { ein: readonly Kachel[]; aus: readonly Kachel[] },
  faktor: number,
  /** Abstand der Kacheln in der Welt; er wächst, wenn man herauszoomt. */
  schritt: number = touch["io-pitch"],
): { knoten: Knoten[]; kanten: Kante[] } {
  const hoehe = new Map<string, number>();
  const knoten = teile.map((t) => {
    const m = masse(t, faktor);
    for (const seite of [t.ein, t.aus]) {
      seite.forEach((p, i) => {
        hoehe.set(p.schluessel, pinHoehe(t, i, seite.length) - m.hoehe / 2);
      });
    }
    return {
      id: t.id,
      ...m,
      davor: davorVon(v, t),
      getaktet: v.teile.find((x) => x.id === t.id)?.getaktet,
    };
  });
  for (const seite of [kacheln.ein, kacheln.aus]) {
    seite.forEach((k, i) => {
      hoehe.set(k.schluessel, (i - (seite.length - 1) / 2) * schritt);
    });
  }
  const kanten = v.verbindungen.map((k) => ({
    von: stelleVon(k.von).teil,
    nach: stelleVon(k.nach).teil,
    vonY: hoehe.get(k.von) ?? 0,
    nachY: hoehe.get(k.nach) ?? 0,
  }));
  return { knoten, kanten };
}

export const kachelSchluessel = (name: string) =>
  schluesselVon({ teil: null, pin: name });
