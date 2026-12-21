import { Bitwahl } from "./bitwahl";

const tu = () => undefined;

export const zustaende = [
  {
    id: "bereich",
    darstellung: (
      <Bitwahl
        name="Probe.in"
        breite={16}
        wert={{ von: 0, bis: 7 }}
        onWahl={tu}
      />
    ),
  },
  {
    id: "ein-bit",
    darstellung: (
      <Bitwahl name="a" breite={1} wert={{ von: 0, bis: 0 }} onWahl={tu} />
    ),
  },
];
