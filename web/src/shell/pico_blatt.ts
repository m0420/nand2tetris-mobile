// Pico gilt nur, solange eine alte Oberfläche zu sehen ist: ein altes Werkzeug
// oder einer der alten Dialoge. Die neuen Bildschirme kommen ohne aus
// (mobil/ui/grund.css).
import { useLayoutEffect } from "react";

let nutzer = 0;

function schalte(): void {
  const blatt = document.getElementById("pico") as HTMLLinkElement | null;
  if (blatt) blatt.media = nutzer > 0 ? "all" : "not all";
}

export function usePico(gebraucht: boolean): void {
  useLayoutEffect(() => {
    if (!gebraucht) return;
    nutzer++;
    schalte();
    return () => {
      nutzer--;
      schalte();
    };
  }, [gebraucht]);
}
