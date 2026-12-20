import { Karte } from "./karte";
import { Kartenraster } from "./kartenraster";
import { Text } from "./text";

const EINS = "One";
const ZWEI = "Two";

export const zustaende = [
  {
    id: "zwei",
    darstellung: (
      <Kartenraster>
        <Karte>
          <Text>{EINS}</Text>
        </Karte>
        <Karte>
          <Text>{ZWEI}</Text>
        </Karte>
      </Kartenraster>
    ),
  },
];
