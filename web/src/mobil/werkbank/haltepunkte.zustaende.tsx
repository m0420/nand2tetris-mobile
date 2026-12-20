import { HaltepunktListe, ZEIT } from "./haltepunkte";

const tu = () => undefined;

const variablen = [
  { name: "load", breite: 1 },
  { name: "out", breite: 16 },
  ZEIT,
  { name: "RAM16K", breite: 16, zellen: 16384 },
];

export const zustaende = [
  {
    id: "leer",
    darstellung: (
      <HaltepunktListe
        liste={[]}
        variablen={variablen}
        format="dez"
        onAendern={tu}
      />
    ),
  },
  {
    id: "liste",
    darstellung: (
      <HaltepunktListe
        liste={[
          { variable: "time", value: 12 },
          { variable: "out", value: 0xffff },
          { variable: "RAM16K[16383]", value: 7 },
        ]}
        variablen={variablen}
        format="hex"
        onAendern={tu}
      />
    ),
  },
];
