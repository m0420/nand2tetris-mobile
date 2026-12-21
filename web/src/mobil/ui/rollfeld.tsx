import type { ReactNode } from "react";
import stile from "./rollfeld.module.css";

/**
 * Langer Inhalt in begrenzter Höhe, damit die Knöpfe darunter in Reichweite
 * bleiben.
 */
export function Rollfeld({ children }: { children: ReactNode }) {
  return (
    <div className={stile.rollfeld} data-rollfeld>
      {children}
    </div>
  );
}
