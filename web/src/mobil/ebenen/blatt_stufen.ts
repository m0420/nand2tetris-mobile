/**
 * Stufen des dauerhaften Blatts (docs/architektur/framework.md 5.4). Die Höhen
 * stehen als Tokens im CSS; hier steht, welche Stufe zu einer Lage gehört.
 */
import { WISCH_TEMPO } from "./geste";

export const STUFEN = ["klein", "mittel", "gross"] as const;
export type Stufe = (typeof STUFEN)[number];

/** Die Rollstellung jeder Stufe; hinter „gross“ rollt der Inhalt. */
export type Lagen = Record<Stufe, number>;

// Auf den letzten Punkten rollt WebKit lange aus: Die Stufe steht schon fest.
const NAH = 4;

/**
 * Die Stufe an der Rollstellung `lage`; `undefined`, solange das Blatt zwischen
 * zweien unterwegs ist. Fallen Stufen bei großer Schrift zusammen, bleibt `jetzt`.
 */
export function stufeBei(
  lage: number,
  lagen: Lagen,
  jetzt: Stufe,
): Stufe | undefined {
  return [jetzt, ...STUFEN].find(
    (s) =>
      Math.abs(lage - lagen[s]) < NAH || (s === "gross" && lage > lagen.gross),
  );
}

/** Wohin ein losgelassenes Blatt geht: mit Schwung weiter, sonst ins Nähere. */
export function zielStufe(lage: number, lagen: Lagen, schwung: number): Stufe {
  const naeher = (a: Stufe, b: Stufe) =>
    Math.abs(lagen[b] - lage) < Math.abs(lagen[a] - lage) ? b : a;
  const voraus = STUFEN.filter((s) => (lagen[s] - lage) * schwung > 0);
  return Math.abs(schwung) >= WISCH_TEMPO && voraus.length > 0
    ? voraus.reduce(naeher)
    : STUFEN.reduce(naeher);
}

/** Kurz antippen des Griffs: eine Stufe höher, von oben zurück nach unten. */
export function naechsteStufe(von: Stufe): Stufe {
  return STUFEN[(STUFEN.indexOf(von) + 1) % STUFEN.length];
}
