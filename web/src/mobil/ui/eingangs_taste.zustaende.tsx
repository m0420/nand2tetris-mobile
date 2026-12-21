import { EingangsTaste } from "./eingangs_taste";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "aus",
    darstellung: <EingangsTaste name="a" wert={0} onKippe={nichts} />,
  },
  {
    id: "an",
    darstellung: <EingangsTaste name="a" wert={1} onKippe={nichts} />,
  },
];
