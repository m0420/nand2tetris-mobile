// „Neuer Chip“ im freien Simulator: der Name wird geprüft, die Datei angelegt
// (docs/aufgaben/h-hardware-simulator.md, H6).
import type { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { CHIP_PROJECTS } from "@nand2tetris/projects/base.js";
import { REGISTRY } from "@nand2tetris/simulator/chip/builtins/index.js";
import { KAPITEL_MANIFESTE } from "../../kapitel";
import { EIGENE } from "../../kapitel/werkzeuge";

export { EIGENE };

export const eigenerPfad = (name: string) => `/projects/${EIGENE}/${name}.hdl`;

/** Nur Rumpf, nie ein Bauteil: Der Lernende baut den Chip selbst. */
export const rumpf = (name: string) =>
  `CHIP ${name} {\n    IN ;\n    OUT ;\n\n    PARTS:\n}\n`;

export type NameFehler = "leer" | "ungueltig" | "vergeben";

const NAME = /^[A-Za-z][A-Za-z0-9]*$/;
const SCHLUESSELWOERTER = ["chip", "in", "out", "parts", "builtin", "clocked"];

/** Namen, die ein Kurs-Chip oder ein eingebauter Chip schon trägt. */
export function kursNamen(): Set<string> {
  return new Set([
    ...KAPITEL_MANIFESTE.flatMap(({ gruppen }) =>
      gruppen.flatMap(({ chips }) => chips),
    ),
    ...Object.values(CHIP_PROJECTS).flat(),
    ...REGISTRY.keys(),
  ]);
}

/**
 * Warum der Name nicht geht, sonst `undefined`. Groß- und Kleinschreibung
 * zählt nicht: Die Dateien-App unterscheidet sie auch nicht.
 */
export function pruefeName(
  name: string,
  vergeben: Iterable<string>,
): NameFehler | undefined {
  if (name === "") return "leer";
  const klein = name.toLowerCase();
  if (!NAME.test(name) || SCHLUESSELWOERTER.includes(klein)) return "ungueltig";
  for (const anderer of vergeben) {
    if (anderer.toLowerCase() === klein) return "vergeben";
  }
  return undefined;
}

/** Die Namen der Chips, die im Ordner `eigene` schon liegen. */
export async function eigeneChips(fs: FileSystem): Promise<string[]> {
  const eintraege = await fs.scandir(`/projects/${EIGENE}`).catch(() => []);
  return eintraege
    .filter((e) => e.isFile() && e.name.endsWith(".hdl"))
    .map((e) => e.name.slice(0, -".hdl".length))
    .sort((a, b) => a.localeCompare(b));
}

/** Legt `/projects/eigene/<Name>.hdl` an, wenn der Name geht. */
export async function legeAn(
  fs: FileSystem,
  name: string,
): Promise<{ pfad: string } | { fehler: NameFehler }> {
  const fehler = pruefeName(name, [...kursNamen(), ...(await eigeneChips(fs))]);
  if (fehler) return { fehler };
  await fs.mkdir(`/projects/${EIGENE}`).catch(() => undefined);
  const pfad = eigenerPfad(name);
  await fs.writeFile(pfad, rumpf(name));
  return { pfad };
}
