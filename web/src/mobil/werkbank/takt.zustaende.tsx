import { Takt } from "./takt";

const tu = () => undefined;

const zustand = (zeit: string, deaktiviert?: boolean) => (
  <Takt
    zeit={zeit}
    deaktiviert={deaktiviert}
    onTakt={tu}
    onZuruecksetzen={tu}
  />
);

export const zustaende = [
  { id: "start", darstellung: zustand("0") },
  { id: "nach-tick", darstellung: zustand("3+") },
  { id: "gesperrt", darstellung: zustand("12", true) },
];
