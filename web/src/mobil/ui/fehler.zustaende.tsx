import { Fehler } from "./fehler";

const TEXT = "Line 4: the part Nor is not known.";
const nichts = () => undefined;

export const zustaende = [
  { id: "text", darstellung: <Fehler>{TEXT}</Fehler> },
  {
    id: "zum-fehler",
    darstellung: <Fehler onZumFehler={nichts}>{TEXT}</Fehler>,
  },
  { id: "nochmal", darstellung: <Fehler onNochmal={nichts}>{TEXT}</Fehler> },
  {
    id: "beides",
    darstellung: (
      <Fehler onZumFehler={nichts} onNochmal={nichts}>
        {TEXT}
      </Fehler>
    ),
  },
];
