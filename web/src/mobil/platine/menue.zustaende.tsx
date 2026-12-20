import { PlatineMenue } from "./menue";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "offen",
    darstellung: (
      <PlatineMenue
        kapitel="02"
        offen
        onSchliessen={nichts}
        onAlleTesten={nichts}
        onTeilen={nichts}
      />
    ),
  },
];
