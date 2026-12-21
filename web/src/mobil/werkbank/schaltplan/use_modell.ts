// Text → Modell: Was der Schaltplan zeigt und ob sich daran etwas ändern lässt.
import type { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type Hdl,
  kombinatorischeSchleife,
  ladeSignaturen,
  lies,
  type Signaturen,
  type Verdrahtung,
  verdrahte,
} from "./modell";

export interface Modell {
  hdl: Hdl;
  sigs: Signaturen;
  verdrahtung: Verdrahtung;
}

/** Warum sich nichts ändern lässt. */
export type Sperre =
  | { grund: "syntax"; zeile?: number }
  | { grund: "builtin" | "schleife" }
  | { grund: "unbekannt"; name: string; pin?: string };

/** Der zuletzt gezeichnete gültige Stand je Chip; er übersteht den Ansichtswechsel. */
const staende = new Map<string, Modell>();

/** Nur die Anschlüsse des Chips, ohne seine Bausteine. */
function ohneBausteine(hdl: Hdl): Modell | undefined {
  const leer = { ...hdl, teile: [] };
  const verdrahtung = verdrahte(leer, new Map());
  return "unbekannt" in verdrahtung
    ? undefined
    : { hdl: leer, sigs: new Map(), verdrahtung };
}

export function useModell({
  chip,
  ordner,
  fs,
  pfad,
  text,
  gueltig,
  eingebaut,
}: {
  chip: string;
  ordner: string;
  fs: FileSystem;
  pfad: string;
  text: string;
  gueltig?: string;
  eingebaut?: boolean;
}) {
  const gelesen = useMemo(() => lies(text), [text]);
  const sichtbar = useMemo(
    () => (gelesen.ok || gueltig === undefined ? gelesen : lies(gueltig)),
    [gelesen, gueltig],
  );
  const namen = sichtbar.ok
    ? [...new Set(sichtbar.hdl.teile.map((teil) => teil.name))].sort().join()
    : undefined;
  const [geladen, setGeladen] = useState<{ namen: string; sigs: Signaturen }>();
  useEffect(() => {
    if (namen === undefined) return;
    let gilt = true;
    void ladeSignaturen(namen.split(",").filter(Boolean), chip, {
      ordner,
      fs,
    }).then((sigs) => {
      if (gilt) setGeladen({ namen, sigs });
    });
    return () => {
      gilt = false;
    };
  }, [namen, chip, ordner, fs]);

  const stand = useMemo((): { modell?: Modell; sperre?: Sperre } => {
    const sperre: Sperre | undefined = gelesen.ok
      ? undefined
      : { grund: gelesen.grund, zeile: gelesen.zeile };
    if (!sichtbar.ok || !geladen || geladen.namen !== namen) return { sperre };
    const verdrahtung = verdrahte(sichtbar.hdl, geladen.sigs);
    if ("unbekannt" in verdrahtung) {
      const { unbekannt: name, pin } = verdrahtung;
      return { sperre: sperre ?? { grund: "unbekannt", name, pin } };
    }
    if (kombinatorischeSchleife(verdrahtung)) {
      return { sperre: sperre ?? { grund: "schleife" } };
    }
    return {
      sperre,
      modell: { hdl: sichtbar.hdl, sigs: geladen.sigs, verdrahtung },
    };
  }, [gelesen, sichtbar, geladen, namen]);

  // Solange der Text nicht gilt, bleibt der letzte gültige Stand stehen. Gab
  // es noch keinen, stehen wenigstens die Anschlüsse des Chips da.
  const letzter = useRef<Modell>(undefined);
  if (stand.modell) {
    letzter.current = stand.modell;
    staende.set(pfad, stand.modell);
  } else if (stand.sperre) {
    letzter.current ??= staende.get(pfad);
  }
  const rahmen = useMemo(
    () => (sichtbar.ok ? ohneBausteine(sichtbar.hdl) : undefined),
    [sichtbar],
  );
  const sperre: Sperre | undefined = eingebaut
    ? { grund: "builtin" }
    : stand.sperre;
  return {
    /** Was zu sehen ist. */
    gezeigt: letzter.current ?? (stand.sperre ? rahmen : undefined),
    /** Ob das der letzte gültige Stand ist und nicht nur der leere Rahmen. */
    hatStand: letzter.current !== undefined,
    sperre,
    /** Nur hierauf wird geschrieben. */
    aktuell: sperre ? undefined : stand.modell,
  };
}
