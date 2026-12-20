// Der Testlauf der Werkbank als Automat mit Generationszähler
// (docs/architektur/framework.md 8.1) und die Auswertung seiner Ausgabe.
import { isErr, Ok } from "@davidsouther/jiffies/result.ts";
import { cellMatches } from "@nand2tetris/components/compare.js";
import { CMP } from "@nand2tetris/simulator/languages/cmp.js";
import { dauer } from "../theme/bewegung";
import { anzahl } from "../theme/tokens.gen";
import { istAktuell } from "../zustand/generation";

export interface Tabelle {
  /** Spaltennamen aus der Kopfzeile der Vergleichsdatei. */
  spalten: string[];
  soll: string[][];
  ist: string[][];
}

export interface Ergebnis extends Tabelle {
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
      /** So viele Zeilen sind geprüft und zu sehen. */
      zeile: number;
      /** „Schritt“: Die nächste Zeile kommt erst auf Druck. */
      schritt: boolean;
      /** Fehlt, solange noch gerechnet wird. */
      ergebnis?: Ergebnis;
    }
  | { art: "fertig"; generation: number; ergebnis: Ergebnis }
  | { art: "abgebrochen"; generation: number }
  | { art: "fehler"; generation: number; meldung: Fehlermeldung };

export type TestlaufEreignis =
  | { art: "start"; generation: number; schritt?: boolean }
  | { art: "gerechnet"; generation: number; ergebnis: Ergebnis }
  | { art: "zeile"; generation: number }
  | { art: "gescheitert"; generation: number; meldung: Fehlermeldung }
  | { art: "abbrechen" }
  /** Der Text hat sich geändert, oder „Von vorn“. */
  | { art: "verwerfen" };

export const BEREIT: Testlauf = { art: "bereit" };

/** Zeigt `zeile` Zeilen; mit der letzten ist der Lauf fertig. */
const weiter = (
  lauf: Extract<Testlauf, { art: "laeuft" }> & { ergebnis: Ergebnis },
  zeile: number,
): Testlauf =>
  zeile >= lauf.ergebnis.soll.length
    ? { art: "fertig", generation: lauf.generation, ergebnis: lauf.ergebnis }
    : { ...lauf, zeile };

export function testlaufReducer(
  lauf: Testlauf,
  ereignis: TestlaufEreignis,
): Testlauf {
  if (ereignis.art === "start") {
    const { generation, schritt = false } = ereignis;
    return { art: "laeuft", generation, zeile: 0, schritt };
  }
  if (ereignis.art === "verwerfen") return BEREIT;
  if (lauf.art !== "laeuft") return lauf;
  if (ereignis.art === "abbrechen") {
    return { art: "abgebrochen", generation: lauf.generation };
  }
  // Ein überholter Lauf zeigt nie sein Ergebnis.
  if (!istAktuell(lauf, ereignis)) return lauf;
  switch (ereignis.art) {
    case "gerechnet": {
      const gerechnet = { ...lauf, ergebnis: ereignis.ergebnis };
      // Der erste „Schritt“ zeigt gleich eine Zeile.
      return lauf.schritt || ereignis.ergebnis.soll.length === 0
        ? weiter(gerechnet, 1)
        : gerechnet;
    }
    case "zeile":
      return lauf.ergebnis
        ? weiter({ ...lauf, ergebnis: lauf.ergebnis }, lauf.zeile + 1)
        : lauf;
    case "gescheitert":
      return {
        art: "fehler",
        generation: lauf.generation,
        meldung: ereignis.meldung,
      };
  }
}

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
    spalten,
    soll: sollZeilen,
    ist: istZeilen,
    abweichend,
    // Eine fehlende oder überzählige Zeile ist auch eine Abweichung.
    bestanden:
      abweichend.length === 0 && sollZeilen.length === istZeilen.length,
  };
}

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
