// Die Eingänge der Werkbank als reines Modell (docs/design/kapitel-1.md 2.5):
// Halten ist 1, ein kurzer Tipper ein Puls, Doppeltippen stellt fest.
import { beruehrung } from "../theme/tokens.gen";
import type { Format } from "../ui/zahlenblock";
import { FORMATE } from "./zahlen";

/** Festgestellte Eingänge: Name → Wert, bei Bussen die Bits als Zahl. */
export type Fest = Readonly<Record<string, number>>;

type Zeiten = Readonly<Record<string, number>>;

export interface Eingaenge {
  fest: Fest;
  /** Seit wann der Taster gedrückt ist. */
  gedrueckt: Zeiten;
  /** Bis wann der Puls läuft. */
  pulsBis: Zeiten;
  /** Wann zuletzt kurz getippt wurde, für das Doppeltippen. */
  getippt: Zeiten;
}

export const eingaenge = (fest: Fest = {}): Eingaenge => ({
  fest,
  gedrueckt: {},
  pulsBis: {},
  getippt: {},
});

const ohne = <T>(werte: Readonly<Record<string, T>>, pin: string) => {
  const { [pin]: _, ...rest } = werte;
  return rest;
};

/** Ein Wert 0 ist nicht festgestellt. */
export function setzeFest(
  zustand: Eingaenge,
  pin: string,
  wert: number,
): Eingaenge {
  return {
    ...zustand,
    fest:
      wert === 0 ? ohne(zustand.fest, pin) : { ...zustand.fest, [pin]: wert },
  };
}

export const druecke = (
  zustand: Eingaenge,
  pin: string,
  t: number,
): Eingaenge => ({
  ...zustand,
  gedrueckt: { ...zustand.gedrueckt, [pin]: t },
});

/** Der Finger ist weg, ohne dass es ein Tipper war (`pointercancel`). */
export const brichAb = (zustand: Eingaenge, pin: string): Eingaenge => ({
  ...zustand,
  gedrueckt: ohne(zustand.gedrueckt, pin),
});

export function lasseLos(
  zustand: Eingaenge,
  pin: string,
  t: number,
): Eingaenge {
  const seit = zustand.gedrueckt[pin];
  if (seit === undefined) return zustand;
  const los = brichAb(zustand, pin);
  // Wer länger drückt, hat gehalten.
  if (t - seit >= beruehrung["double-tap"]) return los;
  const davor = zustand.getippt[pin];
  if (davor !== undefined && t - davor <= beruehrung["double-tap"]) {
    return setzeFest(
      {
        ...los,
        pulsBis: ohne(los.pulsBis, pin),
        getippt: ohne(los.getippt, pin),
      },
      pin,
      zustand.fest[pin] ? 0 : 1,
    );
  }
  return {
    ...los,
    pulsBis: { ...los.pulsBis, [pin]: t + beruehrung.pulse },
    getippt: { ...los.getippt, [pin]: t },
  };
}

/** 1, solange festgestellt ODER gehalten ODER im Puls. */
export function wert(zustand: Eingaenge, pin: string, t: number): number {
  const fest = zustand.fest[pin];
  if (fest) return fest;
  return pin in zustand.gedrueckt || (zustand.pulsBis[pin] ?? 0) > t ? 1 : 0;
}

/** Wann der nächste Puls endet. */
export function naechsterAblauf(
  zustand: Eingaenge,
  t: number,
): number | undefined {
  const offen = Object.values(zustand.pulsBis).filter((bis) => bis > t);
  return offen.length > 0 ? Math.min(...offen) : undefined;
}

export const loeseAlle = (): Eingaenge => eingaenge();

/** Stellt genau die Eingänge fest, die in der Testzeile nicht 0 sind. */
export function stelleZeileFest(werte: Fest): Eingaenge {
  return eingaenge(
    Object.fromEntries(Object.entries(werte).filter(([, w]) => w !== 0)),
  );
}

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
