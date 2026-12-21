// Zustände für den Katalog: das Blatt des Grundsteins, offen, mit dem echten
// eingebauten Chip. Ein Blatt braucht eine <EbenenWurzel> darüber.
import { kapitel01 } from "../kapitel/01";
import { kapitel03 } from "../kapitel/03";
import { GrundsteinBlatt } from "./grundstein_blatt";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "nand",
    darstellung: (
      <GrundsteinBlatt
        manifest={kapitel01}
        id="katalog-grundstein-nand"
        offen
        onSchliessen={nichts}
      />
    ),
  },
  {
    id: "dff",
    darstellung: (
      <GrundsteinBlatt
        manifest={kapitel03}
        id="katalog-grundstein-dff"
        offen
        onSchliessen={nichts}
      />
    ),
  },
];
