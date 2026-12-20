import { createRef } from "react";
import { Speicherliste } from "./speicherliste";

export const zustaende = [
  {
    id: "ram",
    darstellung: (
      <Speicherliste
        label="RAM8"
        groesse={8}
        aktuell={5}
        text={(i) => String(i === 5 ? 42 : 0)}
        beschrifte={(i, wert) => `Address ${i}, value ${wert}`}
        onZeile={() => undefined}
        griff={createRef()}
      />
    ),
  },
  {
    id: "lang",
    darstellung: (
      <Speicherliste
        label="ROM32K"
        groesse={32768}
        aktuell={0}
        text={() => "0000000000000000"}
        beschrifte={(i, wert) => `Address ${i}, value ${wert}`}
        onZeile={() => undefined}
        griff={createRef()}
      />
    ),
  },
];
