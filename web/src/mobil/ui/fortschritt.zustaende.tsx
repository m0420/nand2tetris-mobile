import { Fortschritt } from "./fortschritt";

const LABEL = "Chips built";

export const zustaende = (["balken", "ring"] as const).flatMap((art) =>
  [0, 0.4, 1].map((wert) => ({
    id: `${art}-${wert * 100}`,
    darstellung: <Fortschritt art={art} wert={wert} label={LABEL} />,
  })),
);
