/**
 * Die Lage eines Blatts ist die Rollstellung seines Rollers: 0 heißt
 * hinausgeschoben, `ruhe` heißt offen, darüber rollt der Inhalt. Hier steht,
 * wohin es nach dem Loslassen geht.
 */
import { WISCH_TEMPO } from "./geste";

/** Unter diesem Anteil der Ruhelage geht es ohne Schwung zu. */
export const ZU_ANTEIL = 0.6;
// Nur die letzten Millisekunden zählen: Wer anhält und loslässt, wischt nicht.
const TEMPO_FENSTER = 100;

export interface Spurpunkt {
  lage: number;
  zeit: number;
}

/** Rolltempo in pt/ms zur Zeit `jetzt`, nach unten gezogen negativ. */
export function tempo(spur: readonly Spurpunkt[], jetzt: number): number {
  const frisch = spur.filter((p) => jetzt - p.zeit <= TEMPO_FENSTER);
  const von = frisch[0];
  const bis = frisch.at(-1);
  // Bis zum letzten Bild, nicht bis `jetzt`: Das Loslassen wird später gemeldet.
  if (!von || !bis || bis.zeit <= von.zeit) return 0;
  return (bis.lage - von.lage) / (bis.zeit - von.zeit);
}

/** Hält die Spur kurz: Älteres zählt nicht mehr. */
export const mitPunkt = (
  spur: readonly Spurpunkt[],
  neu: Spurpunkt,
): Spurpunkt[] => [
  ...spur.filter((p) => neu.zeit - p.zeit <= TEMPO_FENSTER),
  neu,
];

/** Wohin ein losgelassenes Blatt geht; `innen` heißt, der Inhalt rollt weiter. */
export function nachLoslassen(
  lage: number,
  ruhe: number,
  schwung: number,
): "innen" | "auf" | "zu" {
  if (lage >= ruhe - 1) return "innen";
  if (Math.abs(schwung) >= WISCH_TEMPO) return schwung < 0 ? "zu" : "auf";
  return lage < ruhe * ZU_ANTEIL ? "zu" : "auf";
}
