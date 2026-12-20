import { Leerzustand } from "./leerzustand";
import { Liste, Zeile } from "./liste";

const SATZ = "No test run yet. Write your chip, then run the test.";
const AKTION = "Run the test";
// Stellvertreter, bis die Symbole aus W0-9 da sind.
const symbol = (
  <svg viewBox="0 0 2 2" width="44" height="44" fill="currentColor">
    <circle cx="1" cy="1" r="1" />
  </svg>
);

export const zustaende = [
  {
    id: "satz",
    darstellung: <Leerzustand symbol={symbol} satz={SATZ} />,
  },
  {
    id: "mit-aktion",
    darstellung: (
      <Leerzustand
        symbol={symbol}
        satz={SATZ}
        aktion={
          <Liste>
            <Zeile titel={AKTION} onDruck={() => undefined} />
          </Liste>
        }
      />
    ),
  },
];
