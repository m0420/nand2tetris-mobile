// Treibt den Automaten aus testlauf.ts: rechnen, Schritt für Schritt zeigen, die
// erste Abweichung spürbar machen und erst am Ende melden.
import type { TestStep } from "@nand2tetris/components/stores/chip.store.js";
import type { Run } from "@nand2tetris/components/stores/progress.store.js";
import { useEffect, useRef } from "react";
import { signal } from "../../shell/feedback";
import { useAutomat } from "../zustand/automat";
import { neueGeneration } from "../zustand/generation";
import {
  BEREIT,
  type Ergebnis,
  gezeigt,
  istLang,
  staffelAbstand,
  TEMPO,
  testlaufReducer,
} from "./testlauf";

export interface Gerechnet {
  ergebnis: Ergebnis;
  spur: readonly TestStep[];
  run: Run;
}

export function useTestlauf({
  rechne,
  stoppe,
  melde,
  tempo,
}: {
  /**
   * Lässt das Testskript laufen und reicht Zwischenstände an `zwischen`; wirft,
   * wenn das nicht geht.
   */
  rechne: (zwischen: (stand: Gerechnet) => void) => Promise<Gerechnet>;
  /** Beendet ein Skript, das noch rechnet. */
  stoppe: () => void;
  melde: (bestanden: boolean, run: Run) => void;
  /** Stufe 0 bis 4; gilt nur für lange Läufe. */
  tempo: number;
}) {
  const [lauf, sende] = useAutomat(testlaufReducer, BEREIT);
  const offen = useRef<{ generation: number; run: Run }>(undefined);
  const gespuert = useRef<number>(undefined);
  const beende = useRef(stoppe);
  beende.current = stoppe;
  useEffect(() => () => beende.current(), []);

  const teste = async (schritt = false) => {
    const generation = neueGeneration();
    sende({ art: "start", generation, schritt });
    const gerechnet = ({ ergebnis, spur, run }: Gerechnet, fertig: boolean) => {
      if (generation >= (offen.current?.generation ?? 0)) {
        offen.current = { generation, run };
      }
      sende({ art: "gerechnet", generation, ergebnis, spur, fertig });
    };
    try {
      gerechnet(await rechne((stand) => gerechnet(stand, false)), true);
    } catch (fehler) {
      sende({
        art: "gescheitert",
        generation,
        meldung: { text: (fehler as Error).message },
      });
    }
  };

  useEffect(() => {
    if (lauf.art !== "laeuft" || lauf.pause || !lauf.ergebnis) return;
    if (lauf.stand >= lauf.spur.length) return;
    const { generation, ergebnis, spur } = lauf;
    const abstand = istLang(ergebnis.soll.length)
      ? 1000 / (TEMPO[tempo] ?? TEMPO[4])
      : staffelAbstand(spur.length);
    const uhr = setTimeout(() => sende({ art: "weiter", generation }), abstand);
    return () => clearTimeout(uhr);
  }, [lauf, tempo]);

  useEffect(() => {
    if (lauf.art !== "laeuft" && lauf.art !== "fertig") return;
    const erste = lauf.ergebnis?.abweichend[0];
    if (erste === undefined || erste >= gezeigt(lauf)) return;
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

  const angehalten = lauf.art === "laeuft" && lauf.pause;
  return {
    lauf,
    teste,
    /** ▶/⏸: anhalten, weiterlaufen oder neu anfangen. */
    spiele: () => {
      if (lauf.art !== "laeuft") void teste();
      else sende({ art: angehalten ? "fortsetzen" : "pause" });
    },
    /** „Schritt“: der nächste eines Laufs, sonst ein neuer Lauf. */
    schritt: () =>
      lauf.art === "laeuft"
        ? sende({ art: "schritt", generation: lauf.generation })
        : void teste(true),
    abbrechen: () => {
      stoppe();
      sende({ art: "abbrechen" });
    },
    verwerfen: () => {
      stoppe();
      sende({ art: "verwerfen" });
    },
  };
}
