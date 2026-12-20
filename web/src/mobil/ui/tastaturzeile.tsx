import type { CSSProperties, ReactNode } from "react";
import { useVerdeckt } from "../ebenen/use_verdeckt";
import stil from "./tastaturzeile.module.css";

export type TastaturzeileProps = {
  /** Name der Leiste für VoiceOver. */
  label: string;
  /** Feste Stelle links. */
  anfang?: ReactNode;
  /** Mitte, waagrecht scrollbar. */
  children: ReactNode;
  /** Feste Stelle rechts. */
  ende?: ReactNode;
};

/** Leiste über der iOS-Tastatur. Der Aufrufer zeigt sie, solange die offen ist. */
export function Tastaturzeile({
  label,
  anfang,
  children,
  ende,
}: TastaturzeileProps) {
  const unten = `${useVerdeckt()}px`;
  return (
    <div
      className={stil.zeile}
      role="toolbar"
      data-leiste
      aria-label={label}
      style={{ "--tastatur-unten": unten } as CSSProperties}
      // Ein Druck auf die Leiste nimmt dem Feld nicht den Fokus, sonst
      // schließt die Tastatur.
      onMouseDown={(ereignis) => ereignis.preventDefault()}
    >
      {anfang && <div className={stil.rand}>{anfang}</div>}
      <div className={stil.mitte} data-rollt-quer>
        {children}
      </div>
      {ende && <div className={stil.rand}>{ende}</div>}
    </div>
  );
}
