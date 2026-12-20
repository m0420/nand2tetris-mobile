import { WerkbankLaedt } from "./werkbank_laedt";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "laedt",
    darstellung: <WerkbankLaedt chip="Xor" onZurueck={nichts} />,
  },
];
