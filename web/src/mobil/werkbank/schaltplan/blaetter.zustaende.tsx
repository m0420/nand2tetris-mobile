// Die Blätter des Schaltplans, offen.
import {
  BitsBlatt,
  BusBlatt,
  ListenBlatt,
  NameBlatt,
  TeilBlatt,
} from "./blaetter";

const tu = () => undefined;

export const zustaende = [
  {
    id: "name",
    darstellung: (
      <NameBlatt
        name="w2"
        pruefe={() => false}
        onFertig={tu}
        onSchliessen={tu}
      />
    ),
  },
  {
    id: "bits",
    darstellung: (
      <BitsBlatt
        enden={{
          quelle: { name: "x", breite: 16, wahl: { von: 0, bis: 7 } },
          ziel: { name: "Probe.in", breite: 1, wahl: { von: 0, bis: 0 } },
        }}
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
        pins={[
          { schluessel: "a", titel: "Nand 2.a", draht: "w1", gewaehlt: false },
          { schluessel: "b", titel: "Nand 2.b", gewaehlt: false },
        ]}
        onPin={tu}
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
  {
    id: "bus",
    darstellung: (
      <BusBlatt
        bus={{ name: "x", breite: 16, wert: 5, text: "5" }}
        onBit={tu}
        onZahl={tu}
        onSchliessen={tu}
      />
    ),
  },
];
