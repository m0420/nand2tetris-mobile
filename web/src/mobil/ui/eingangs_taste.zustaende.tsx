import { EingangsTaste } from "./eingangs_taste";

const nichts = () => undefined;
const taste = (wert: number, fest: boolean) => (
  <EingangsTaste
    name="a"
    wert={wert}
    fest={fest}
    onDruecke={nichts}
    onLasseLos={nichts}
    onAbbruch={nichts}
    onKippe={nichts}
  />
);

export const zustaende = [
  { id: "aus", darstellung: taste(0, false) },
  { id: "an", darstellung: taste(1, false) },
  { id: "fest", darstellung: taste(1, true) },
];
