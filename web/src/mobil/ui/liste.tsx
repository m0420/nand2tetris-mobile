import type { ReactNode } from "react";
import fokus from "./fokus.module.css";
import { karteAttr } from "./karte";
import stile from "./liste.module.css";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol, type SymbolName } from "./symbol";
import { Text } from "./text";

export function Liste({ children }: { children: ReactNode }) {
  return <ul {...karteAttr("liste", { zusatz: stile.liste })}>{children}</ul>;
}

interface ZeileProps {
  titel: ReactNode;
  unter?: ReactNode;
  /** Rechts; in einer Zeile mit `onDruck` nichts Antippbares. */
  ende?: ReactNode;
  /** Macht die ganze Zeile zum Knopf. */
  onDruck?: () => void;
  /** Symbol links vor dem Titel. */
  symbol?: SymbolName;
  /** Die ganze Zeile in Koralle: Sie löscht oder verwirft etwas. */
  ton?: "warnung";
  /** Chevron rechts; zeigt an, dass die Zeile in eine Ansicht führt. */
  pfeil?: boolean;
}

export function Zeile({
  titel,
  unter,
  ende,
  onDruck,
  symbol,
  ton,
  pfeil = false,
}: ZeileProps) {
  const inhalt = (
    <>
      {symbol && (
        <span className={stile.symbol}>
          <Symbol name={symbol} />
        </span>
      )}
      <span className={stile.mitte}>
        <Text>{titel}</Text>
        {unter !== undefined && (
          <Text art="footnote" farbe="ink-2">
            {unter}
          </Text>
        )}
      </span>
      {(ende !== undefined || pfeil) && (
        <span className={stile.ende}>
          {ende}
          {pfeil && (
            <span className={stile.chevron}>
              <Symbol name="chevR" groesse="klein" />
            </span>
          )}
        </span>
      )}
    </>
  );
  return (
    <li className={stile.eintrag}>
      {onDruck ? (
        <button
          type="button"
          className={`${stile.zeile} ${stile.knopf} ${fokus.ring}`}
          data-ton={ton}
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
