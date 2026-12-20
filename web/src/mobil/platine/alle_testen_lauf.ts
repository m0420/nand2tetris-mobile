// „Alle Chips testen“ (docs/aufgaben/h-hardware-simulator.md, H6, Entscheidung 5):
// Jeder Lauf zählt wie ein einzelner Testlauf, gezeigt wird am Ende nur eine
// Übersicht. Kein Abschluss-Moment: weder Karte noch Haptik.
import type { Run } from "@nand2tetris/components/stores/progress.store.js";
import { withoutCelebration } from "../../shell/feedback";

export type Zeile =
  | { chip: string; art: "gruen" }
  /** `zeile`: die erste abweichende Zeile der Tabelle, ab 1. */
  | { chip: string; art: "rot"; zeile: number }
  | { chip: string; art: "fehler"; text: string }
  | { chip: string; art: "ohneTest" };

export interface Gerechnet {
  bestanden: boolean;
  /** Nummern der abweichenden Zeilen, ab 0. */
  abweichend: readonly number[];
  run: Run;
}

export interface Auftrag {
  chips: readonly string[];
  /** `undefined`, wenn der Chip keinen Test hat; wirft, wenn er nicht läuft. */
  rechne: (chip: string) => Promise<Gerechnet | undefined>;
  /** Meldet den Lauf dem Fortschritts-Store, wie ein einzelner Testlauf. */
  melde: (chip: string, bestanden: boolean, run: Run) => Promise<void>;
  /** Eine Zeile der Übersicht steht fest. */
  onZeile?: (zeile: Zeile) => void;
  signal?: AbortSignal;
}

/** Testet die Chips nacheinander; ein Fehler bei einem hält die anderen nicht auf. */
export function testeAlle({
  chips,
  rechne,
  melde,
  onZeile,
  signal,
}: Auftrag): Promise<Zeile[]> {
  return withoutCelebration(async () => {
    const zeilen: Zeile[] = [];
    for (const chip of chips) {
      if (signal?.aborted) break;
      const zeile = await eine(chip, rechne, melde, signal);
      if (!zeile) break;
      zeilen.push(zeile);
      onZeile?.(zeile);
    }
    return zeilen;
  });
}

async function eine(
  chip: string,
  rechne: Auftrag["rechne"],
  melde: Auftrag["melde"],
  signal: AbortSignal | undefined,
): Promise<Zeile | undefined> {
  try {
    const gerechnet = await rechne(chip);
    // Ein abgebrochener Lauf zählt nicht.
    if (signal?.aborted) return undefined;
    if (!gerechnet) return { chip, art: "ohneTest" };
    await melde(chip, gerechnet.bestanden, gerechnet.run);
    return gerechnet.bestanden
      ? { chip, art: "gruen" }
      : { chip, art: "rot", zeile: (gerechnet.abweichend[0] ?? 0) + 1 };
  } catch (fehler) {
    return {
      chip,
      art: "fehler",
      text: fehler instanceof Error ? fehler.message : String(fehler),
    };
  }
}
