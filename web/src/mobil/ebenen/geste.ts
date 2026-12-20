/**
 * Gesten als reiner Reducer (docs/architektur/framework.md 8.3): Zeigerereignisse
 * mit Zeit und Ort hinein, die erkannte Geste in `ausgang` heraus.
 */
import { beruehrung } from "../theme/tokens.gen";

/** Weg in pt, ab dem ein Druck zum Ziehen wird (framework.md 8.3). */
export const ZIEH_SCHWELLE = 10;
/** Tempo in pt/ms, ab dem das Loslassen ein Wischen ist. */
export const WISCH_TEMPO = 0.5;
// Nur die letzten Millisekunden zählen: Wer anhält und loslässt, wischt nicht.
const TEMPO_FENSTER = 100;

export interface Punkt {
  x: number;
  y: number;
  zeit: number;
}

export type Richtung = "links" | "rechts" | "hoch" | "runter";

export type GestenAusgang =
  | { art: "tippen" }
  | { art: "langerDruck" }
  | { art: "ziehen"; dx: number; dy: number }
  | {
      art: "wischen";
      richtung: Richtung;
      tempo: number;
      dx: number;
      dy: number;
    }
  | { art: "loslassen"; dx: number; dy: number }
  | { art: "abbruch" };

export type GestenEreignis =
  | ({ art: "down" | "move" | "up" } & Punkt)
  /** Vom Zeitgeber des langen Drucks. */
  | { art: "zeit"; zeit: number }
  | { art: "cancel" };

export type GestenZustand = { ausgang: GestenAusgang | null } & (
  | { art: "ruhend" }
  | { art: "gedrueckt"; start: Punkt }
  | { art: "ziehend"; start: Punkt; spur: readonly Punkt[] }
  | { art: "entschieden" }
);

export const RUHEND: GestenZustand = { art: "ruhend", ausgang: null };

const lang = (start: Punkt, zeit: number) =>
  zeit - start.zeit >= beruehrung["long-press"];

const weit = (start: Punkt, p: Punkt) =>
  Math.hypot(p.x - start.x, p.y - start.y) >= ZIEH_SCHWELLE;

const ziehend = (
  start: Punkt,
  spur: readonly Punkt[],
  p: Punkt,
): GestenZustand => ({
  art: "ziehend",
  start,
  spur: [...spur.filter((s) => p.zeit - s.zeit <= TEMPO_FENSTER), p],
  ausgang: { art: "ziehen", dx: p.x - start.x, dy: p.y - start.y },
});

function losgelassen(
  start: Punkt,
  spur: readonly Punkt[],
  p: Punkt,
): GestenZustand {
  const dx = p.x - start.x;
  const dy = p.y - start.y;
  const von = spur.find((s) => p.zeit - s.zeit <= TEMPO_FENSTER);
  const wx = von ? p.x - von.x : 0;
  const wy = von ? p.y - von.y : 0;
  const tempo =
    von && p.zeit > von.zeit ? Math.hypot(wx, wy) / (p.zeit - von.zeit) : 0;
  if (tempo < WISCH_TEMPO) {
    return { art: "ruhend", ausgang: { art: "loslassen", dx, dy } };
  }
  const waagrecht = Math.abs(wx) >= Math.abs(wy);
  const richtung = waagrecht
    ? wx > 0
      ? "rechts"
      : "links"
    : wy > 0
      ? "runter"
      : "hoch";
  return {
    art: "ruhend",
    ausgang: { art: "wischen", richtung, tempo, dx, dy },
  };
}

const still = (zustand: GestenZustand): GestenZustand =>
  zustand.ausgang ? { ...zustand, ausgang: null } : zustand;

export function gesteReducer(
  zustand: GestenZustand,
  ereignis: GestenEreignis,
): GestenZustand {
  if (ereignis.art === "cancel") {
    return zustand.art === "ruhend"
      ? still(zustand)
      : { art: "ruhend", ausgang: { art: "abbruch" } };
  }
  switch (zustand.art) {
    case "ruhend":
      return ereignis.art === "down"
        ? { art: "gedrueckt", start: ereignis, ausgang: null }
        : still(zustand);
    case "gedrueckt": {
      // Ein zweiter Finger ändert nichts.
      if (ereignis.art === "down") return still(zustand);
      const { start } = zustand;
      if (lang(start, ereignis.zeit)) {
        const ausgang = { art: "langerDruck" } as const;
        return ereignis.art === "up"
          ? { art: "ruhend", ausgang }
          : { art: "entschieden", ausgang };
      }
      if (ereignis.art === "zeit") return still(zustand);
      if (weit(start, ereignis)) {
        return ereignis.art === "move"
          ? ziehend(start, [start], ereignis)
          : losgelassen(start, [start], ereignis);
      }
      return ereignis.art === "up"
        ? { art: "ruhend", ausgang: { art: "tippen" } }
        : still(zustand);
    }
    case "ziehend":
      if (ereignis.art === "move") {
        return ziehend(zustand.start, zustand.spur, ereignis);
      }
      return ereignis.art === "up"
        ? losgelassen(zustand.start, zustand.spur, ereignis)
        : still(zustand);
    case "entschieden":
      return ereignis.art === "up" ? RUHEND : still(zustand);
  }
}
