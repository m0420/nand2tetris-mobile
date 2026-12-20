import { BildschirmFokus } from "./bildschirm_fokus";
import { Knopf } from "./knopf";

const nichts = () => undefined;
const takt = "Clock ▔▁ 3";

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
  {
    id: "takt",
    darstellung: (
      <BildschirmFokus
        takt={<Knopf onDruck={nichts}>{takt}</Knopf>}
        testen={{ label: "Testen", onDruck: nichts }}
        beenden={{ label: "Fokus beenden", onDruck: nichts }}
        blatt={nichts}
      />
    ),
  },
];
