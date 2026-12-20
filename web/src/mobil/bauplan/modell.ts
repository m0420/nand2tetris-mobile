// Die Schichten des Bauplans, als reine Funktion über Fortschritt und Manifest.
import type { ProgressData } from "@nand2tetris/components/stores/progress.store.js";
import { KAPITEL_MANIFESTE } from "../kapitel";
import type { KapitelManifest } from "../kapitel/typen";
import { projektVon, stand } from "../platine/modell";

export interface Schicht {
  /** 0 ist der Grundstein. */
  nummer: number;
  /** Fehlt beim Grundstein. */
  manifest?: KapitelManifest;
  /** Fehlt, wo ein Kapitel keine feste Zahl von Dateien hat. */
  alle?: number;
  gruen: number;
}

/** Oben der Grundstein (00), darunter die Kapitel in Kursreihenfolge. */
export function bauplanSchichten(progress: ProgressData): Schicht[] {
  return [
    { nummer: 0, gruen: 0 },
    ...KAPITEL_MANIFESTE.map((manifest) => ({
      nummer: manifest.nummer,
      manifest,
      ...stand(progress, projektVon(manifest.nummer)),
    })),
  ];
}

/** Das Kapitel, das den Grundstein der Schicht 00 nennt. */
export const GRUNDSTEIN_KAPITEL = KAPITEL_MANIFESTE[0];
export const GRUNDSTEIN = GRUNDSTEIN_KAPITEL.grundstein;
