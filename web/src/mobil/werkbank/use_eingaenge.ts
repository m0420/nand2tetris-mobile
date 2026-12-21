// Die Eingänge eines Chips im Bildschirm: das Modell aus eingaenge.ts und das
// Feld `fest` in der Layout-Datei.
import type { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { type ContextType, useEffect, useRef, useState } from "react";
import { signal } from "../../shell/feedback";
import type { Format } from "../ui/zahlenblock";
import {
  ausZeile,
  type Fest,
  layoutPfad,
  liesFest,
  liesFormat,
  schreibeFest,
  schreibeFormat,
  setze,
} from "./eingaenge";
import { aendereLayout } from "./schaltplan/layout";

type FileSystem = ContextType<typeof BaseContext>["fs"];

export function useEingaenge(
  fs: FileSystem,
  kapitel: string,
  chip: string,
  /** Das Format, solange der Mensch keins gewählt hat. */
  vorgabe: Format,
) {
  const pfad = layoutPfad(kapitel, chip);
  const [fest, setFest] = useState<Fest>({});
  const [gewaehlt, setFormat] = useState<Format>();
  const aktuell = useRef(fest);
  const zeige = (neu: Fest) => {
    aktuell.current = neu;
    setFest(neu);
  };

  // Dieselbe Datei trägt die Lagen des Schaltplans; alle schreiben nacheinander.
  const speichere = (schreibe: (alt: string) => string) =>
    void aendereLayout(fs, pfad, schreibe);

  const aendere = (schritt: (alt: Fest) => Fest) => {
    const neu = schritt(aktuell.current);
    speichere((text) => schreibeFest(text, neu));
    signal({ type: "key" });
    zeige(neu);
  };

  useEffect(() => {
    let gilt = true;
    fs.readFile(pfad).then(
      (text) => {
        if (!gilt) return;
        zeige(liesFest(text));
        setFormat(liesFormat(text));
      },
      // Noch nichts gestellt.
      () => undefined,
    );
    return () => {
      gilt = false;
    };
  }, [fs, pfad]);

  return {
    fest,
    wert: (pin: string) => fest[pin] ?? 0,
    /** Legt einen Schalter um: aus 0 wird 1, aus 1 wird 0. */
    kippe: (pin: string) => aendere((f) => setze(f, pin, f[pin] ? 0 : 1)),
    kippeBit: (pin: string, bit: number) =>
      aendere((f) => setze(f, pin, (f[pin] ?? 0) ^ (1 << bit))),
    /** Stellt einen Bus auf einen Wert. */
    setze: (pin: string, wert: number) => aendere((f) => setze(f, pin, wert)),
    /** Das Zahlenformat gilt für den ganzen Chip. */
    format: gewaehlt ?? vorgabe,
    waehleFormat: (neu: Format) => {
      setFormat(neu);
      speichere((text) => schreibeFormat(text, neu));
    },
    stelleZeile: (werte: Fest) => aendere(() => ausZeile(werte)),
    alleAufNull: () => aendere(() => ({})),
  };
}
