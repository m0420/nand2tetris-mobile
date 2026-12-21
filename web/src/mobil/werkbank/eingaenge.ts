// Die Eingänge der Werkbank als reines Modell (docs/design/kapitel-1.md 2.5):
// Jeder Eingang ist ein Schalter. Er steht auf 0 oder 1, ein Bus auf einer Zahl,
// und bleibt dort, bis ihn jemand umlegt.
import type { Format } from "../ui/zahlenblock";
import { FORMATE } from "./zahlen";

/** Eingänge, die nicht auf 0 stehen: Name → Wert, bei Bussen die Bits als Zahl. */
export type Fest = Readonly<Record<string, number>>;

export function setze(fest: Fest, pin: string, wert: number): Fest {
  const { [pin]: _, ...rest } = fest;
  return wert === 0 ? rest : { ...rest, [pin]: wert };
}

/** Die Eingänge einer Testzeile; was dort 0 ist, steht auf 0. */
export const ausZeile = (werte: Fest): Fest =>
  Object.fromEntries(Object.entries(werte).filter(([, w]) => w !== 0));

// --- Die Felder `fest` und `format` in /layouts/<Kapitel>/<Chip>.json ---------------------------

export const layoutPfad = (kapitel: string, chip: string) =>
  `/layouts/${kapitel}/${chip}.json`;

/** Unlesbares gilt als leer; andere Felder gehören der Schaltplan-Ansicht. */
function dokument(text: string): Record<string, unknown> {
  try {
    const inhalt: unknown = JSON.parse(text);
    return typeof inhalt === "object" && inhalt !== null
      ? (inhalt as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function liesFest(text: string): Fest {
  const { fest } = dokument(text);
  if (typeof fest !== "object" || fest === null) return {};
  return Object.fromEntries(
    Object.entries(fest as Record<string, unknown>).filter(
      (eintrag): eintrag is [string, number] =>
        Number.isInteger(eintrag[1]) && eintrag[1] !== 0,
    ),
  );
}

export const schreibeFest = (text: string, fest: Fest): string =>
  JSON.stringify({ ...dokument(text), fest });

/** Fehlt oder ist unbekannt, hat der Mensch noch nicht gewählt. */
export const liesFormat = (text: string): Format | undefined => {
  const { format } = dokument(text);
  return FORMATE.find((f) => f === format);
};

const SCHREIBWEISE: Record<string, Format> = { B: "bin", D: "dez", X: "hex" };

/**
 * Das Format, solange der Mensch keins gewählt hat: die Schreibweise, in der die
 * Testdatei den ersten Bus ihrer `output-list` ausgibt (`%B` binär, `%D`
 * dezimal, `%X` hexadezimal). Ohne Bus oder ohne Angabe ist es dezimal.
 */
export function vorgabeFormat(
  skript: string,
  breiten: Readonly<Record<string, number>>,
): Format {
  const liste = /\boutput-list\b([^;]*);/.exec(skript)?.[1] ?? "";
  for (const spalte of liste.split(/\s+/)) {
    const [name, schreibweise] = spalte.split("%");
    if (!name || (breiten[name] ?? 1) < 2) continue;
    const format = SCHREIBWEISE[schreibweise?.[0] ?? ""];
    if (format) return format;
  }
  return "dez";
}

export const schreibeFormat = (text: string, format: Format): string =>
  JSON.stringify({ ...dokument(text), format });
