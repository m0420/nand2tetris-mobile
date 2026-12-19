import { Assignments } from "@nand2tetris/projects/full.js";

/** Ein Anschluss aus der Vorlage. `width` ist die Bitbreite (1, wenn keine Klammer steht). */
export interface Pin {
  name: string;
  width: number;
}

/** Spezifikation eines Chips: Beschreibung aus dem Kopfkommentar und die Schnittstelle. */
export interface ChipSpec {
  chip: string;
  description: string;
  inputs: Pin[];
  outputs: Pin[];
}

// Vorlagen aus dem Paket `projects`, Schlüssel z. B. "Mux16.hdl". Die Datei der
// Nutzerin bzw. des Nutzers wird hier nie gelesen. Einträge der VM-Projekte sind
// verschachtelt; nur Texte mit Endung ".hdl" zählen.
const TEMPLATES: Record<string, unknown> = Assignments;

/**
 * Liest Beschreibung und Schnittstelle aus dem Text einer HDL-Vorlage.
 * Nur der Kopfbereich zählt: alles ab `PARTS:` wird verworfen, damit nie
 * Teile einer Lösung in die Spezifikation gelangen.
 */
export function parseSpec(chip: string, hdl: string): ChipSpec {
  const chipAt = hdl.search(/\bCHIP\b/);
  const preamble = chipAt < 0 ? hdl : hdl.slice(0, chipAt);
  const afterChip = chipAt < 0 ? "" : hdl.slice(chipAt);
  const partsAt = afterChip.search(/\bPARTS\s*:/);
  const declarations = partsAt < 0 ? afterChip : afterChip.slice(0, partsAt);

  const doc = /\/\*\*([\s\S]*?)\*\//.exec(preamble);
  const description = (doc?.[1] ?? "")
    .split("\n")
    .map((line) => line.replace(/^\s*\* ?/, "").trimEnd())
    .join("\n")
    .trim();

  // Kommentare entfernen, damit „IN“ oder „OUT“ darin nicht als Anschluss zählt.
  const code = declarations
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

  return {
    chip,
    description,
    inputs: pinsOf(code, "IN"),
    outputs: pinsOf(code, "OUT"),
  };
}

function pinsOf(code: string, keyword: "IN" | "OUT"): Pin[] {
  const declarations = code.matchAll(
    new RegExp(`\\b${keyword}\\b([^;]*);`, "g"),
  );
  return [...declarations].flatMap(([, list]) =>
    list
      .split(",")
      .map((item) => /^\s*(\w+)(?:\[(\d+)\])?\s*$/.exec(item))
      .flatMap((match) =>
        match ? [{ name: match[1], width: Number(match[2] ?? 1) }] : [],
      ),
  );
}

/**
 * Spezifikation des Chips aus der Vorlage im Paket `projects`, z. B. `"Mux16"`.
 * Liefert `undefined`, wenn es für den Namen keine Vorlage gibt.
 */
export function chipSpec(chip: string): ChipSpec | undefined {
  const hdl = TEMPLATES[`${chip}.hdl`];
  return typeof hdl === "string" ? parseSpec(chip, hdl) : undefined;
}
