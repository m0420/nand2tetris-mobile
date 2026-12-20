// Die Blätter des Schaltplans, offen.
import { ListenBlatt, NameBlatt, TeilBlatt } from "./blaetter";

const tu = () => undefined;

export const zustaende = [
  {
    id: "name",
    darstellung: (
      <NameBlatt
        offen
        platzhalter="w2"
        wert=""
        onAenderung={tu}
        onVerbinde={tu}
        onSchliessen={tu}
      />
    ),
  },
  {
    id: "teil",
    darstellung: (
      <TeilBlatt
        offen
        titel="Nand 2"
        onVerdopple={tu}
        onEntferne={tu}
        onImText={tu}
        onSchliessen={tu}
      />
    ),
  },
  {
    id: "liste",
    darstellung: (
      <ListenBlatt
        offen
        zeilen={[
          { schluessel: "a", titel: "Input a", draht: "a", gewaehlt: true },
          { schluessel: "w", titel: "Nand.out", gewaehlt: false },
        ]}
        gewaehlt="a"
        meldung="Both ends send a signal. A wire goes from a source to a target."
        onWahl={tu}
        onSchliessen={tu}
      />
    ),
  },
];
