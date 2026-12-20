// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { SYMBOL_NAMEN, Symbol } from "./symbol";

// Alle Zustände des Symbols für den Katalog: jede Größe, die beschriftete
// Fassung und jeder Name einmal.
export const zustaende = [
  { id: "klein", darstellung: <Symbol name="plus" groesse="klein" /> },
  { id: "normal", darstellung: <Symbol name="plus" groesse="normal" /> },
  { id: "tab", darstellung: <Symbol name="plus" groesse="tab" /> },
  { id: "beschriftet", darstellung: <Symbol name="lock" label="Gesperrt" /> },
  ...SYMBOL_NAMEN.map((name) => ({
    id: `name-${name}`,
    darstellung: <Symbol name={name} />,
  })),
];
