import { WeiterKarte } from "./weiter_karte";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "chip",
    darstellung: (
      <WeiterKarte
        ueber="Weiter mit"
        titel="Mux8Way16"
        aktion="Weiter"
        onDruck={nichts}
      />
    ),
  },
];
