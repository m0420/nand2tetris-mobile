// Was die Platine zeigt, als reine Funktionen über Fortschritt und Manifest.
import {
  fileStatus,
  PROJECT_FILES,
} from "@nand2tetris/components/stores/progress.badges.js";
import {
  type Day,
  type ProgressData,
  streak,
} from "@nand2tetris/components/stores/progress.store.js";
import { KAPITEL_MANIFESTE } from "../kapitel";
import type { ChipName, KapitelManifest } from "../kapitel/typen";
import type { BausteinZustand } from "../ui/baustein";

/** Zweistellig, wie die Projektordner. */
export const projektVon = (nummer: number) => String(nummer).padStart(2, "0");

export const manifestVon = (
  projekt: string | undefined,
): KapitelManifest | undefined =>
  KAPITEL_MANIFESTE.find((k) => projektVon(k.nummer) === projekt);

export const chipsVon = (manifest: KapitelManifest): ChipName[] =>
  manifest.gruppen.flatMap((gruppe) => gruppe.chips);

/**
 * Womit es weitergeht: die zuletzt geöffnete Datei des Kapitels, wenn sie nicht
 * grün ist, sonst die erste, die es nicht ist. `undefined`, wenn alle grün sind.
 */
export function weiter(
  progress: ProgressData,
  projekt: string,
  chips: readonly ChipName[],
): ChipName | undefined {
  const offen = (chip: ChipName) =>
    fileStatus(progress, projekt, chip) !== "green";
  const { last } = progress;
  if (last?.project === projekt && chips.includes(last.file)) {
    if (offen(last.file)) return last.file;
  }
  return chips.find(offen);
}

export function chipZustand(
  progress: ProgressData,
  projekt: string,
  chip: ChipName,
  naechster: ChipName | undefined,
): BausteinZustand {
  const status = fileStatus(progress, projekt, chip);
  if (status === "green") return "gruen";
  if (status === "red") return "rot";
  return chip === naechster ? "naechster" : "offen";
}

/** Grüne und alle Dateien eines Kapitels. Ohne feste Dateien fehlt `alle`. */
export function stand(progress: ProgressData, projekt: string) {
  const dateien = PROJECT_FILES[projekt];
  const gruen = dateien
    ? dateien.filter(
        (datei) => fileStatus(progress, projekt, datei) === "green",
      ).length
    : Object.entries(progress.files).filter(
        ([schluessel, { passed }]) =>
          passed && schluessel.startsWith(`${projekt}/`),
      ).length;
  return { gruen, alle: dateien?.length };
}

/** Wer schon einmal eine Serie hatte und gerade keine hat. */
export function willkommen(progress: ProgressData, heute: Day): boolean {
  const { current, best } = streak(progress, heute);
  return current === 0 && best > 0;
}

/** Noch kein einziger Testlauf. */
export const erstesMal = ({ files, days }: ProgressData): boolean =>
  Object.keys(files).length === 0 && Object.keys(days).length === 0;
