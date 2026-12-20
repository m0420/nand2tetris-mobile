import { useLayoutEffect, useRef } from "react";
import type { Eintrag, Grund, Toast } from "./modell";
import { ebenen } from "./speicher";

/**
 * Bindet einen Eintrag im Stapel an die Komponente, die ihn zeigt: Er ist da,
 * solange sie mit `offen` montiert ist. So bleibt nie ein Eintrag ohne Anzeige
 * zurück, der die Seite gesperrt hielte.
 */
export function useBesitz(
  id: string,
  offen: boolean,
  eintrag: () => Eintrag | Toast,
  geschlossen?: (grund: Grund) => void,
) {
  const aktuell = useRef({ eintrag, geschlossen });
  useLayoutEffect(() => {
    aktuell.current = { eintrag, geschlossen };
  });

  useLayoutEffect(() => {
    if (!offen) return;
    const loslassen = ebenen.besitze(id, (grund) =>
      aktuell.current.geschlossen?.(grund),
    );
    ebenen.sende({ art: "oeffnen", eintrag: aktuell.current.eintrag() });
    return () => {
      loslassen();
      ebenen.sende({ art: "schliessen", id, grund: "entfernt" });
    };
  }, [id, offen]);
}
