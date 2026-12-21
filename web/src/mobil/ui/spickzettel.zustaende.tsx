import { Spickzettel } from "./spickzettel";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "tabelle",
    darstellung: (
      <Spickzettel
        name="Nand"
        eingaenge={[
          { name: "a", breite: 1, wert: 1 },
          { name: "b", breite: 1, wert: 1 },
        ]}
        ausgaenge={[{ name: "out", breite: 1, wert: 0 }]}
        tabelle={[
          [0, 0, 1],
          [0, 1, 1],
          [1, 0, 1],
          [1, 1, 0],
        ]}
        zeile={3}
        onKippe={nichts}
        onZeile={nichts}
      />
    ),
  },
  {
    id: "takt",
    darstellung: (
      <Spickzettel
        name="DFF"
        eingaenge={[{ name: "in", breite: 1, wert: 1 }]}
        ausgaenge={[{ name: "out", breite: 1, wert: 0 }]}
        onKippe={nichts}
        onZeile={nichts}
        onTakt={nichts}
      />
    ),
  },
];
