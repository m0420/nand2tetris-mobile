// Werte einer Leitung schreiben und lesen, je Breite (1 bis 16 Bit) und Format.
// Ein Wert ist immer das Bitmuster ohne Vorzeichen.
import type { Format, Gelesen } from "../ui/zahlenblock";

export const FORMATE: readonly Format[] = ["dez", "hex", "bin"];

/** Nur 16-Bit-Werte liest man im Dezimalen mit Vorzeichen. */
const mitVorzeichen = (breite: number, format: Format) =>
  format === "dez" && breite === 16;

export function formatiere(
  wert: number,
  breite: number,
  format: Format,
): string {
  const bits = wert & (2 ** breite - 1);
  switch (format) {
    case "dez":
      return String(
        mitVorzeichen(breite, format) && bits > 0x7fff ? bits - 0x10000 : bits,
      );
    case "hex":
      return `0x${bits
        .toString(16)
        .toUpperCase()
        .padStart(Math.ceil(breite / 4), "0")}`;
    case "bin":
      return bits.toString(2).padStart(breite, "0");
  }
}

const MUSTER: Record<Format, RegExp> = {
  dez: /^-?\d+$/,
  hex: /^(0x)?[0-9a-f]+$/i,
  bin: /^[01]+$/,
};

const BASIS: Record<Format, number> = { dez: 10, hex: 16, bin: 2 };

export function lies(text: string, breite: number, format: Format): Gelesen {
  if (text === "" || text === "-") return { art: "leer" };
  if (!MUSTER[format].test(text)) return { art: "ungueltig" };
  const zahl = Number.parseInt(
    format === "hex" ? text.replace(/^0x/i, "") : text,
    BASIS[format],
  );
  const alle = 2 ** breite - 1;
  const max = mitVorzeichen(breite, format) ? 0x7fff : alle;
  const min = mitVorzeichen(breite, format) ? -0x8000 : 0;
  if (zahl > max) {
    return { art: "zu-gross", grenze: formatiere(max, breite, format) };
  }
  if (zahl < min) return { art: "zu-klein", grenze: String(min) };
  return { art: "wert", wert: zahl & alle };
}
