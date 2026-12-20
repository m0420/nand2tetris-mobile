/**
 * Stufen eines Blatts (docs/architektur/framework.md 8.2) als reiner Reducer.
 * Die Höhen selbst stehen als Tokens im CSS; wer die Stufen ansteuert, misst sie.
 */
import type { GestenAusgang } from "./geste";

export const STUFEN = ["klein", "mittel", "gross"] as const;
export type Stufe = (typeof STUFEN)[number];

export type BlattZustand =
  | { art: Stufe }
  /** `dy` nach unten positiv, wie in Zeigerkoordinaten. */
  | { art: "ziehend"; von: Stufe; dy: number };

export type BlattEreignis =
  | { art: "ziehen"; dy: number }
  /** Ohne Schwung losgelassen: die Stufe mit der nächsten Höhe. */
  | { art: "loslassen"; dy: number; hoehen: Record<Stufe, number> }
  /** Mit Schwung: eine Stufe in Wischrichtung. */
  | { art: "wischen"; richtung: "hoch" | "runter" }
  | { art: "abbruch" }
  | { art: "setzen"; stufe: Stufe };

const stufeDanach = (von: Stufe, schritte: number): Stufe =>
  STUFEN[
    Math.min(STUFEN.length - 1, Math.max(0, STUFEN.indexOf(von) + schritte))
  ];

export function blattReducer(
  zustand: BlattZustand,
  ereignis: BlattEreignis,
): BlattZustand {
  const von = zustand.art === "ziehend" ? zustand.von : zustand.art;
  switch (ereignis.art) {
    case "ziehen":
      return { art: "ziehend", von, dy: ereignis.dy };
    case "loslassen": {
      const { hoehen } = ereignis;
      const ziel = hoehen[von] - ereignis.dy;
      const abstand = (s: Stufe) => Math.abs(hoehen[s] - ziel);
      return {
        art: STUFEN.reduce((a, b) => (abstand(b) < abstand(a) ? b : a), von),
      };
    }
    case "wischen":
      return { art: stufeDanach(von, ereignis.richtung === "hoch" ? 1 : -1) };
    case "abbruch":
      return { art: von };
    case "setzen":
      return { art: ereignis.stufe };
  }
}

/** Ob ein modales Blatt nach dem Ziehen am Kopf zugeht. */
export function schliesstBlatt(ausgang: GestenAusgang, hoehe: number): boolean {
  if (ausgang.art === "wischen") return ausgang.richtung === "runter";
  return ausgang.art === "loslassen" && ausgang.dy > hoehe / 2;
}

/** Kurz antippen des Griffs: eine Stufe höher, von oben zurück nach unten. */
export function naechsteStufe(von: Stufe): Stufe {
  return STUFEN[(STUFEN.indexOf(von) + 1) % STUFEN.length];
}
