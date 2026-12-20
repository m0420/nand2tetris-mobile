import type { ReactNode } from "react";
import stil from "./arbeitsflaeche.module.css";

/**
 * Der Bereich eines Werkzeugs zwischen Leiste und Blatt: oben die
 * Ansichtswahl, darunter das Werk, das den Rest füllt.
 */
export function Arbeitsflaeche({
  kopf,
  andere,
  children,
}: {
  kopf?: ReactNode;
  /** Ersatzansicht; das Werk bleibt montiert und behält seinen Stand. */
  andere?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={stil.flaeche}>
      {kopf && <div className={stil.kopf}>{kopf}</div>}
      <div className={stil.werk} hidden={andere !== undefined}>
        {children}
      </div>
      {andere !== undefined && <div className={stil.werk}>{andere}</div>}
    </div>
  );
}
