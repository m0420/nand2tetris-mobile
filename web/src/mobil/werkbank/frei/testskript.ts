// „Anderes Testskript …“: Skript und Vergleichsdatei kommen aus der Dateien-App
// in den Ordner des Chips, denn das Skript sucht seine Vergleichsdatei dort.
import type { FileSystem } from "@davidsouther/jiffies/fs.ts";
import type { Zuteilung } from "./importieren";

export const SKRIPT_AKZEPTIERT = [".tst", ".cmp"];

const NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]*\.(tst|cmp)$/;

export interface Skripte {
  zuteilungen: Zuteilung[];
  /** Die Namen der Testskripte unter den Dateien, ohne Endung. */
  tests: string[];
  /** Dateien, die weder Skript noch Vergleichsdatei sind. */
  uebergangen: number;
}

export async function planeSkripte(
  fs: FileSystem,
  ordner: string,
  dateien: File[],
): Promise<Skripte> {
  const zuteilungen: Zuteilung[] = [];
  let uebergangen = 0;
  for (const datei of dateien) {
    if (!NAME.test(datei.name)) {
      uebergangen++;
      continue;
    }
    const pfad = `${ordner}/${datei.name}`;
    const content = await datei.text();
    const alt = await fs.readFile(pfad).catch(() => undefined);
    zuteilungen.push({
      pfad,
      content,
      ersetzt: alt !== undefined && alt !== content,
    });
  }
  return {
    zuteilungen,
    tests: zuteilungen
      .filter(({ pfad }) => pfad.endsWith(".tst"))
      .map(({ pfad }) => pfad.slice(ordner.length + 1, -".tst".length)),
    uebergangen,
  };
}
