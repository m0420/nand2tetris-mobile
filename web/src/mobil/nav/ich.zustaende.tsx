import { Ich } from "./ich";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "liste",
    darstellung: <Ich onEinstellungen={nichts} onUeber={nichts} />,
  },
];
