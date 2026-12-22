import type { ReactNode, Ref } from "react";
import stil from "./arbeitsflaeche.module.css";

/**
 * Der Bereich eines Werkzeugs zwischen Leiste und Blatt: oben die
 * Ansichtswahl, darunter das Werk, das den Rest füllt.
 */
export function Arbeitsflaeche({
  kopf,
  kopfRef,
  andere,
  children,
}: {
  kopf?: ReactNode;
  /** Für das Blatt: Bis hierher darf es wachsen. */
  kopfRef?: Ref<HTMLDivElement>;
  /** Ersatzansicht; das Werk bleibt montiert und behält seinen Stand. */
  andere?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={stil.flaeche}>
      {kopf && (
        <div ref={kopfRef} className={stil.kopf}>
          {kopf}
        </div>
      )}
      <div className={stil.werk} hidden={andere !== undefined}>
        {children}
      </div>
      {andere !== undefined && <div className={stil.werk}>{andere}</div>}
    </div>
  );
}
