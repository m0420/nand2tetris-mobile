import { Tabelle } from "./tabelle";

export const zustaende = [
  {
    id: "wahrheit",
    darstellung: (
      <Tabelle
        label="Wahrheitstabelle"
        kopf={["a", "b", "out"]}
        zeilen={[
          [0, 0, 1],
          [0, 1, 1],
          [1, 0, 1],
          [1, 1, 0],
        ]}
        markiert={1}
      />
    ),
  },
];
