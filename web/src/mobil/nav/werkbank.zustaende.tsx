import { Werkbank } from "./werkbank";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "platzhalter",
    darstellung: <Werkbank chip="Xor" kapitel="01" onZurueck={nichts} />,
  },
  {
    id: "langer-name",
    darstellung: <Werkbank chip="Mux4Way16" kapitel="12" onZurueck={nichts} />,
  },
];
