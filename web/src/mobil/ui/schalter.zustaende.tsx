import { Schalter } from "./schalter";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "aus",
    darstellung: <Schalter label="Haptik" an={false} onWechsel={nichts} />,
  },
  { id: "an", darstellung: <Schalter label="Haptik" an onWechsel={nichts} /> },
  {
    id: "deaktiviert",
    darstellung: <Schalter label="Haptik" an deaktiviert onWechsel={nichts} />,
  },
];
