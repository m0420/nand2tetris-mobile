import type { ReactNode } from "react";
import stile from "./fussleiste.module.css";

/**
 * Die feste Zeile unter einem Bildschirm, als `fuss`: Handlungen außen, ein
 * Stand dazwischen. Die Schrift wächst wie in den anderen Leisten nur bis 1,35.
 */
export function Fussleiste({ children }: { children: ReactNode }) {
  return (
    <footer className={stile.leiste} data-leiste>
      {children}
    </footer>
  );
}
