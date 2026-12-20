// Die Eingänge eines Chips im Bildschirm: das Modell aus eingaenge.ts, die Uhr
// für den Puls und das Feld `fest` in der Layout-Datei.
import type { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import {
  type ContextType,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { signal } from "../../shell/feedback";
import type { Format } from "../ui/zahlenblock";
import {
  brichAb,
  druecke,
  type Eingaenge,
  eingaenge,
  type Fest,
  lasseLos,
  layoutPfad,
  liesFest,
  liesFormat,
  loeseAlle,
  naechsterAblauf,
  schreibeFest,
  schreibeFormat,
  setzeFest,
  stelleZeileFest,
  wert,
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
  const [zustand, setZustand] = useState(eingaenge);
  const [gewaehlt, setFormat] = useState<Format>();
  const aktuell = useRef(zustand);
  const [, pulsEndete] = useReducer((n: number) => n + 1, 0);
  const zeige = (neu: Eingaenge) => {
    aktuell.current = neu;
    setZustand(neu);
  };

  // Dieselbe Datei trägt die Lagen des Schaltplans; alle schreiben nacheinander.
  const speichere = (schreibe: (alt: string) => string) =>
    void aendereLayout(fs, pfad, schreibe);

  const aendere = (schritt: (alt: Eingaenge) => Eingaenge) => {
    const alt = aktuell.current;
    const neu = schritt(alt);
    if (neu.fest !== alt.fest) {
      speichere((text) => schreibeFest(text, neu.fest));
      // Feststellen spürt man wie eine Wahl, Lösen wie einen leichten Druck.
      signal({
        type:
          Object.keys(neu.fest).length < Object.keys(alt.fest).length
            ? "press"
            : "key",
      });
    }
    zeige(neu);
  };

  useEffect(() => {
    let gilt = true;
    fs.readFile(pfad).then(
      (text) => {
        if (!gilt) return;
        zeige(eingaenge(liesFest(text)));
        setFormat(liesFormat(text));
      },
      // Noch nichts festgestellt.
      () => undefined,
    );
    return () => {
      gilt = false;
    };
  }, [fs, pfad]);

  const jetzt = performance.now();
  const ablauf = naechsterAblauf(zustand, jetzt);
  useEffect(() => {
    if (ablauf === undefined) return;
    const uhr = setTimeout(pulsEndete, ablauf - performance.now());
    return () => clearTimeout(uhr);
  }, [ablauf]);

  return {
    fest: zustand.fest,
    wert: (pin: string) => wert(zustand, pin, jetzt),
    druecke: (pin: string) =>
      aendere((z) => druecke(z, pin, performance.now())),
    lasseLos: (pin: string) =>
      aendere((z) => lasseLos(z, pin, performance.now())),
    brichAb: (pin: string) => aendere((z) => brichAb(z, pin)),
    kippe: (pin: string) =>
      aendere((z) => setzeFest(z, pin, z.fest[pin] ? 0 : 1)),
    kippeBit: (pin: string, bit: number) =>
      aendere((z) => setzeFest(z, pin, (z.fest[pin] ?? 0) ^ (1 << bit))),
    /** Stellt einen Bus auf einen Wert fest; 0 löst ihn. */
    setze: (pin: string, wert: number) =>
      aendere((z) => setzeFest(z, pin, wert)),
    /** Das Zahlenformat gilt für den ganzen Chip. */
    format: gewaehlt ?? vorgabe,
    waehleFormat: (neu: Format) => {
      setFormat(neu);
      speichere((text) => schreibeFormat(text, neu));
    },
    stelleZeile: (werte: Fest) => aendere(() => stelleZeileFest(werte)),
    loeseAlle: () => aendere(loeseAlle),
  };
}
