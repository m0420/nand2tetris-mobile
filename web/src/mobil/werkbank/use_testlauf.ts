// Treibt den Automaten aus testlauf.ts: rechnen, Zeile für Zeile zeigen, die
// erste Abweichung spürbar machen und erst am Ende melden.
import type { Run } from "@nand2tetris/components/stores/progress.store.js";
import { useEffect, useRef } from "react";
import { signal } from "../../shell/feedback";
import { useAutomat } from "../zustand/automat";
import { neueGeneration } from "../zustand/generation";
import {
  BEREIT,
  type Ergebnis,
  staffelAbstand,
  testlaufReducer,
} from "./testlauf";

export function useTestlauf({
  rechne,
  melde,
}: {
  /** Lässt das Testskript laufen; wirft, wenn das nicht geht. */
  rechne: () => Promise<{ ergebnis: Ergebnis; run: Run }>;
  melde: (bestanden: boolean, run: Run) => void;
}) {
  const [lauf, sende] = useAutomat(testlaufReducer, BEREIT);
  const offen = useRef<{ generation: number; run: Run }>(undefined);
  const gespuert = useRef<number>(undefined);

  const teste = async (schritt = false) => {
    const generation = neueGeneration();
    sende({ art: "start", generation, schritt });
    try {
      const { ergebnis, run } = await rechne();
      if (generation > (offen.current?.generation ?? 0)) {
        offen.current = { generation, run };
      }
      sende({ art: "gerechnet", generation, ergebnis });
    } catch (fehler) {
      sende({
        art: "gescheitert",
        generation,
        meldung: { text: (fehler as Error).message },
      });
    }
  };

  useEffect(() => {
    if (lauf.art !== "laeuft" || !lauf.ergebnis || lauf.schritt) return;
    const { generation, ergebnis } = lauf;
    const uhr = setTimeout(
      () => sende({ art: "zeile", generation }),
      staffelAbstand(ergebnis.soll.length),
    );
    return () => clearTimeout(uhr);
  }, [lauf]);

  useEffect(() => {
    if (lauf.art !== "laeuft" && lauf.art !== "fertig") return;
    const erste = lauf.ergebnis?.abweichend[0];
    const gezeigt =
      lauf.art === "fertig" ? (lauf.ergebnis?.soll.length ?? 0) : lauf.zeile;
    if (erste === undefined || erste >= gezeigt) return;
    if (gespuert.current === lauf.generation) return;
    gespuert.current = lauf.generation;
    signal({ type: "testStep", diverged: true });
  }, [lauf]);

  useEffect(() => {
    if (lauf.art !== "fertig") return;
    if (offen.current?.generation !== lauf.generation) return;
    melde(lauf.ergebnis.bestanden, offen.current.run);
    offen.current = undefined;
  }, [lauf]);

  return {
    lauf,
    teste,
    /** „Schritt“: die nächste Zeile eines Laufs, sonst ein neuer Lauf. */
    schritt: () =>
      lauf.art === "laeuft" && lauf.schritt
        ? sende({ art: "zeile", generation: lauf.generation })
        : void teste(true),
    abbrechen: () => sende({ art: "abbrechen" }),
    verwerfen: () => sende({ art: "verwerfen" }),
  };
}
