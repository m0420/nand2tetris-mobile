// Der Testlauf der Werkbank als Automat mit Generationszähler
// (docs/architektur/framework.md 8.1) und die Auswertung seiner Ausgabe.

import { isErr, Ok } from "@davidsouther/jiffies/result.ts";
import { cellMatches } from "@nand2tetris/components/compare.js";
import type { TestStep } from "@nand2tetris/components/stores/chip.store.js";
import { CMP } from "@nand2tetris/simulator/languages/cmp.js";
import { dauer } from "../theme/bewegung";
import { anzahl } from "../theme/tokens.gen";
import type { Format } from "../ui/zahlenblock";
import { istAktuell } from "../zustand/generation";
import { formatiere } from "./zahlen";

export interface Tabelle {
  /** Spaltennamen aus der Kopfzeile der Vergleichsdatei. */
  spalten: string[];
  soll: string[][];
  ist: string[][];
}

export interface Ergebnis extends Tabelle {
  /** Die Ausgabe des Skripts, wie sie ist. */
  ausgabe: string;
  /** Nummern der abweichenden Zeilen, ab 0. */
  abweichend: number[];
  bestanden: boolean;
}

export interface Fehlermeldung {
  /** Die Meldung, wie der Kern sie liefert. */
  text: string;
  zeile?: number;
}

export type Testlauf =
  | { art: "bereit" }
  | {
      art: "laeuft";
      generation: number;
      /** So viele Einträge der Spur sind gezeigt. */
      stand: number;
      /** Angehalten: Es geht erst auf Druck weiter. */
      pause: boolean;
      /** Das Skript ist noch nicht durch; die Spur wächst. */
      rechnet: boolean;
      spur: readonly TestStep[];
      /** Fehlt, solange noch nichts gerechnet ist. */
      ergebnis?: Ergebnis;
    }
  | {
      art: "fertig";
      generation: number;
      spur: readonly TestStep[];
      ergebnis: Ergebnis;
    }
  | { art: "abgebrochen"; generation: number }
  | { art: "fehler"; generation: number; meldung: Fehlermeldung };

type Laeuft = Extract<Testlauf, { art: "laeuft" }>;

export type TestlaufEreignis =
  | { art: "start"; generation: number; schritt?: boolean }
  | {
      art: "gerechnet";
      generation: number;
      ergebnis: Ergebnis;
      spur: readonly TestStep[];
      /** Sonst kommt noch mehr. */
      fertig: boolean;
    }
  /** Die Uhr: der nächste Schritt eines laufenden Tests. */
  | { art: "weiter"; generation: number }
  /** „Schritt“: einen weiter und anhalten. */
  | { art: "schritt"; generation: number }
  | { art: "pause" }
  | { art: "fortsetzen" }
  | { art: "gescheitert"; generation: number; meldung: Fehlermeldung }
  | { art: "abbrechen" }
  /** Der Text hat sich geändert, oder „Von vorn“. */
  | { art: "verwerfen" };

export const BEREIT: Testlauf = { art: "bereit" };

/** Mit dem letzten Eintrag eines durchgerechneten Skripts ist der Lauf fertig. */
const pruefeEnde = (lauf: Laeuft): Testlauf =>
  !lauf.rechnet && lauf.ergebnis && lauf.stand >= lauf.spur.length
    ? {
        art: "fertig",
        generation: lauf.generation,
        spur: lauf.spur,
        ergebnis: lauf.ergebnis,
      }
    : lauf;

/** Einen Eintrag weiter; der erste führt gleich bis zur ersten Zeile. */
function vor(lauf: Laeuft): Laeuft {
  if (lauf.stand >= lauf.spur.length) return lauf;
  let stand = lauf.stand + 1;
  if (lauf.stand === 0) {
    const erste = lauf.spur.findIndex((s) => s.rows > 0 || s.halt);
    stand = erste < 0 ? lauf.spur.length : erste + 1;
  }
  return { ...lauf, stand };
}

export function testlaufReducer(
  lauf: Testlauf,
  ereignis: TestlaufEreignis,
): Testlauf {
  if (ereignis.art === "start") {
    const { generation, schritt = false } = ereignis;
    return {
      art: "laeuft",
      generation,
      stand: 0,
      pause: schritt,
      rechnet: true,
      spur: [],
    };
  }
  if (ereignis.art === "verwerfen") return BEREIT;
  if (lauf.art !== "laeuft") return lauf;
  switch (ereignis.art) {
    case "abbrechen":
      return { art: "abgebrochen", generation: lauf.generation };
    case "pause":
      return { ...lauf, pause: true };
    case "fortsetzen":
      // Ein Haltepunkt im letzten Eintrag: Weiter heißt fertig.
      return pruefeEnde({ ...lauf, pause: false });
  }
  // Ein überholter Lauf zeigt nie sein Ergebnis.
  if (!istAktuell(lauf, ereignis)) return lauf;
  switch (ereignis.art) {
    case "gerechnet": {
      const neu: Laeuft = {
        ...lauf,
        ergebnis: ereignis.ergebnis,
        spur: ereignis.spur,
        rechnet: !ereignis.fertig,
      };
      // Der erste „Schritt“ zeigt gleich etwas.
      return pruefeEnde(neu.pause && neu.stand === 0 ? vor(neu) : neu);
    }
    case "weiter": {
      if (lauf.pause) return lauf;
      const neu = vor(lauf);
      if (neu === lauf) return lauf;
      // Ein Haltepunkt hält die Wiedergabe an.
      return neu.spur[neu.stand - 1]?.halt
        ? { ...neu, pause: true }
        : pruefeEnde(neu);
    }
    case "schritt":
      return pruefeEnde({ ...vor(lauf), pause: true });
    case "gescheitert":
      return {
        art: "fehler",
        generation: lauf.generation,
        meldung: ereignis.meldung,
      };
  }
}

/** Der Eintrag der Spur, bei dem die Wiedergabe steht. */
export const standVon = (lauf: Testlauf): TestStep | undefined =>
  lauf.art === "laeuft"
    ? lauf.spur[lauf.stand - 1]
    : lauf.art === "fertig"
      ? lauf.spur.at(-1)
      : undefined;

export const ergebnisVon = (lauf: Testlauf): Ergebnis | undefined =>
  lauf.art === "fertig" || lauf.art === "laeuft" ? lauf.ergebnis : undefined;

/** So viele Anweisungen des Skripts sind gezeigt. */
export const schritte = (lauf: Testlauf): number => standVon(lauf)?.count ?? 0;

/** So viele Zeilen sind geprüft und zu sehen. */
export const gezeigt = (lauf: Testlauf): number =>
  lauf.art === "fertig"
    ? lauf.ergebnis.soll.length
    : Math.min(standVon(lauf)?.rows ?? 0, ergebnisVon(lauf)?.soll.length ?? 0);

/** Die Ausgabe des Testskripts gegen die Vergleichsdatei, Zelle für Zelle. */
export function bewerte(cmp: string, out: string): Ergebnis | undefined {
  const soll = CMP.parse(cmp.trim());
  const ist = CMP.parse(out.trim());
  if (isErr(soll) || isErr(ist)) return undefined;
  const zellen = (zeilen: string[][]) =>
    zeilen.map((zeile) => zeile.map((zelle) => zelle.trim()));
  const [spalten = [], ...sollZeilen] = zellen(Ok(soll));
  const [, ...istZeilen] = zellen(Ok(ist));
  const abweichend = sollZeilen.flatMap((zeile, i) =>
    zeile.some((zelle, j) => !cellMatches(zelle, istZeilen[i]?.[j] ?? ""))
      ? [i]
      : [],
  );
  return {
    ausgabe: out,
    spalten,
    soll: sollZeilen,
    ist: istZeilen,
    abweichend,
    // Eine fehlende oder überzählige Zeile ist auch eine Abweichung.
    bestanden:
      abweichend.length === 0 && sollZeilen.length === istZeilen.length,
  };
}

/**
 * Eine Zelle der Vergleichsdatei im Zahlenformat des Chips. Nur Busse werden
 * umgeschrieben; einzelne Bits, die Zeit, Speicherzellen und Platzhalter
 * bleiben, wie die Datei sie schreibt.
 */
export function zellwert(zelle: string, breite = 1, format: Format): string {
  if (breite === 1 || !/^-?\d+$/.test(zelle)) return zelle;
  // So breit wie der Bus und nur 0 und 1 ist binär: Dezimal wäre zu groß.
  const binaer = zelle.length === breite && /^[01]+$/.test(zelle);
  return formatiere(Number.parseInt(zelle, binaer ? 2 : 10), breite, format);
}

/**
 * Spalten, die ein Gerät lesen: `DRegister[]`, `ARegister[]`, `PC[]`,
 * `RAM16K[2]`, `Screen[0]`. Das Gerät ist ein Wort breit; der Kopf der
 * Vergleichsdatei darf den Namen kürzen („DRegiste“).
 */
const GERAETESPALTE = /^(?:[AD]Regist|PC\[|RAM\d+K?\[|Screen\[|Keyboard)/;

/**
 * Die Breite des Pins zu einer Spalte. Die Vergleichsdatei kürzt lange Namen
 * im Kopf („addre“ für `addressM`).
 */
export const breiteVon = (
  spalte: string,
  breiten: Readonly<Record<string, number>>,
): number | undefined =>
  breiten[spalte] ??
  Object.entries(breiten).find(([pin]) => pin.startsWith(spalte))?.[1] ??
  (GERAETESPALTE.test(spalte) ? 16 : undefined);

/** Schritte je Sekunde der fünf Tempostufen; die letzte ist eine je Bild. */
export const TEMPO = [1, 2, 5, 15, 60] as const;

/**
 * Braucht der Lauf auch im schnellsten Tempo länger als eine Sekunde? Nur dann
 * lässt sich das Tempo wählen.
 */
export const istLang = (zeilen: number): boolean => zeilen > TEMPO[4];

/** Abstand der Staffelung in ms; der ganze Lauf bleibt unter `row-stagger-max`. */
export function staffelAbstand(zeilen: number): number {
  if (zeilen <= anzahl["row-stagger-threshold"]) {
    return dauer("row-stagger");
  }
  return Math.min(
    dauer("row-stagger-long"),
    dauer("row-stagger-max") / Math.max(1, zeilen),
  );
}
