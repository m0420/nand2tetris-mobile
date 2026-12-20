import { Abschnitt } from "./abschnitt";
import { Karte } from "./karte";
import { Text } from "./text";

const TITEL = "Elementary gates";
const SATZ = "Not, And, Or, Xor";

export const zustaende = [
  {
    id: "eine-gruppe",
    darstellung: (
      <Abschnitt titel={TITEL}>
        <Karte>
          <Text>{SATZ}</Text>
        </Karte>
      </Abschnitt>
    ),
  },
  {
    id: "zwei-gruppen",
    darstellung: (
      <div>
        <Abschnitt titel={TITEL}>
          <Text>{SATZ}</Text>
        </Abschnitt>
        <Abschnitt titel={TITEL}>
          <Text>{SATZ}</Text>
        </Abschnitt>
      </div>
    ),
  },
];
