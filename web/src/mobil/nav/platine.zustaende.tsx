import { Platine } from "./platine";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "kapitel-1",
    darstellung: <Platine kapitel="01" onChip={nichts} onZurueck={nichts} />,
  },
  {
    id: "noch-leer",
    darstellung: <Platine kapitel="08" onChip={nichts} onZurueck={nichts} />,
  },
];
