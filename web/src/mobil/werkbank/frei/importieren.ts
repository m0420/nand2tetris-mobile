// „Importieren“ im freien Simulator: Dateien aus der Dateien-App kommen in den
// Ordner, den ihr Name oder ihr ZIP-Pfad nennt, sonst nach `eigene`.
import type { FileSystem } from "@davidsouther/jiffies/fs.ts";
import {
  type ImportPlan,
  planImport,
  writeImport,
} from "../../../shell/project_files";
import { EIGENE } from "./chip_anlegen";

/** Was die Dateien-App anbietet: Chips, Testskripte, Vergleiche und ZIPs. */
export const FREI_AKZEPTIERT = [".hdl", ".tst", ".cmp", ".zip"];

export interface Zuteilung {
  pfad: string;
  content: string;
  /** Die Datei gibt es schon und wird ersetzt. */
  ersetzt: boolean;
}

export interface Einlesen {
  zuteilungen: Zuteilung[];
  /** Dateien, die keine Projektdateien sind. */
  uebergangen: number;
}

/** Wohin jede Datei kommt; ohne Hinweis in den Ordner `eigene`. */
export async function planeEinlesen(
  fs: FileSystem,
  dateien: File[],
): Promise<Einlesen> {
  const plan: ImportPlan = await planImport(fs, dateien);
  return {
    uebergangen: plan.ignored,
    zuteilungen: plan.items.map((item) => {
      const pfad =
        item.target ??
        `/projects/${EIGENE}/${item.name.split("/").at(-1) ?? item.name}`;
      return { pfad, content: item.content, ersetzt: plan.existing.has(pfad) };
    }),
  };
}

/** Schreibt die Dateien und gibt die Pfade zurück, die nicht gingen. */
export const schreibeEin = (
  fs: FileSystem,
  zuteilungen: readonly Zuteilung[],
): Promise<string[]> =>
  writeImport(
    fs,
    zuteilungen.map(({ pfad, content }) => ({ path: pfad, content })),
  );
