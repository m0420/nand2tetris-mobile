// Was die Liste in „Lernen“ braucht. Karten und Fragen lädt erst die Einheit:
// Das Einstiegsbündel hat ein Budget (qualitaet.md 8, L2).
import type { MessageDescriptor } from "@lingui/core";
import { msg } from "@lingui/core/macro";

export interface Einheit {
  /** Zum Beispiel `1.1`; unter ihr steht der Fortschritt. */
  nummer: string;
  kapitel: number;
  titel: MessageDescriptor;
}

/** Alle Einheiten in Kursreihenfolge. */
export const EINHEITEN: readonly Einheit[] = [
  { nummer: "1.1", kapitel: 1, titel: msg`Only 0 and 1` },
  { nummer: "1.2", kapitel: 1, titel: msg`Not, And, Or` },
  { nummer: "1.3", kapitel: 1, titel: msg`Your first chip` },
];
