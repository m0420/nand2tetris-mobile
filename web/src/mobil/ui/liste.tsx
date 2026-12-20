import type { ReactNode } from "react";
import fokus from "./fokus.module.css";
import stile from "./liste.module.css";
import { Text } from "./text";

export function Liste({ children }: { children: ReactNode }) {
  return <ul className={stile.liste}>{children}</ul>;
}

interface ZeileProps {
  titel: ReactNode;
  unter?: ReactNode;
  /** Rechts; in einer Zeile mit `onDruck` nichts Antippbares. */
  ende?: ReactNode;
  /** Macht die ganze Zeile zum Knopf. */
  onDruck?: () => void;
}

export function Zeile({ titel, unter, ende, onDruck }: ZeileProps) {
  const inhalt = (
    <>
      <span className={stile.mitte}>
        <Text>{titel}</Text>
        {unter !== undefined && (
          <Text art="footnote" farbe="ink-2">
            {unter}
          </Text>
        )}
      </span>
      {ende !== undefined && <span className={stile.ende}>{ende}</span>}
    </>
  );
  return (
    <li className={stile.eintrag}>
      {onDruck ? (
        <button
          type="button"
          className={`${stile.zeile} ${stile.knopf} ${fokus.ring}`}
          onClick={onDruck}
        >
          {inhalt}
        </button>
      ) : (
        <div className={stile.zeile}>{inhalt}</div>
      )}
    </li>
  );
}
