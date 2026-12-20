import { Wahrheitstabelle } from "./wahrheitstabelle";

const nichts = () => undefined;
const spalten = [
  { titel: "a", rolle: "ein" as const },
  { titel: "b", rolle: "ein" as const },
  { titel: "Soll", rolle: "soll" as const },
  { titel: "Ist", rolle: "ist" as const },
];

export const zustaende = [
  {
    id: "lauf",
    darstellung: (
      <Wahrheitstabelle
        name="Test"
        spalten={spalten}
        zeilen={[
          {
            werte: ["0", "0", "0", "1"],
            zustand: "rot",
            falsch: [false, false, false, true],
          },
          { werte: ["0", "1", "1", "1"], zustand: "gruen" },
          { werte: ["1", "0", "1", ""], zustand: "laeuft" },
          { werte: ["1", "1", "0", ""] },
        ]}
        onZeile={{ beschreibung: (i) => `Zeile ${i + 1}`, tu: nichts }}
      />
    ),
  },
  {
    id: "breit",
    darstellung: (
      <Wahrheitstabelle
        name="Mux16"
        spalten={[
          { titel: "a", rolle: "ein" },
          { titel: "b", rolle: "ein" },
          { titel: "sel", rolle: "ein" },
          { titel: "out", rolle: "soll" },
        ]}
        zeilen={[
          {
            werte: [
              "0000000000000000",
              "0001001000110100",
              "0",
              "0000000000000000",
            ],
          },
        ]}
      />
    ),
  },
];
