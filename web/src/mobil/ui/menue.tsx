// Das Menü der App: ein Blatt mit Zeilen (docs/design/theme.md „Menü und
// Rückfrage“). Jede Zeile hat ein Symbol, Löschendes steht in Koralle am Ende.
import { Blatt } from "../ebenen/blatt";
import type { EbeneProps } from "../ebenen/ebene";
import { Knopf } from "./knopf";
import { Liste, Zeile } from "./liste";
import stile from "./menue.module.css";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol, type SymbolName } from "./symbol";

export interface MenueEintrag {
  titel: string;
  symbol: SymbolName;
  onDruck: () => void;
  /** Löscht oder verwirft etwas. */
  loeschend?: boolean;
}

export function Menue({
  eintraege,
  ...blatt
}: Pick<EbeneProps, "id" | "offen" | "titel" | "onSchliessen"> & {
  /** Was fehlt, ist `false` oder `undefined`. */
  eintraege: readonly (MenueEintrag | false | undefined)[];
}) {
  const sortiert = eintraege
    .filter((e): e is MenueEintrag => !!e)
    .sort((a, b) => Number(!!a.loeschend) - Number(!!b.loeschend));
  return (
    <Blatt {...blatt}>
      <div className={stile.menue} data-menue>
        <Liste>
          {sortiert.map(({ titel, symbol, onDruck, loeschend }) => (
            <Zeile
              key={titel}
              titel={titel}
              symbol={symbol}
              ton={loeschend ? "warnung" : undefined}
              onDruck={onDruck}
            />
          ))}
        </Liste>
      </div>
    </Blatt>
  );
}

/**
 * Der Papierkorb an einem Listeneintrag, der sich gleich wieder anlegen lässt
 * (ein Haltepunkt). Er fragt nicht; Unumkehrbares geht über `Rueckfrage`.
 */
export function EntfernKnopf({
  label,
  onDruck,
}: {
  label: string;
  onDruck: () => void;
}) {
  return (
    <Knopf
      variante="zerstoerend"
      nurSymbol
      symbol={<Symbol name="trash" />}
      label={label}
      onDruck={onDruck}
    />
  );
}
