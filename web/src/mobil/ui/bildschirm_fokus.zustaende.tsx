import { BildschirmFokus } from "./bildschirm_fokus";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "befund",
    darstellung: (
      <BildschirmFokus
        befund={{ text: "Zeile 2 weicht ab", ton: "rot", onDruck: nichts }}
        testen={{ label: "Testen", onDruck: nichts }}
        beenden={{ label: "Fokus beenden", onDruck: nichts }}
        blatt={nichts}
      />
    ),
  },
];
