import { Karte, type KartenArt } from "./karte";
import { Text } from "./text";

const ARTEN: KartenArt[] = [
  "still",
  "betont",
  "hinweis",
  "aktion",
  "zeile",
  "kachel",
  "liste",
];
const SATZ = "Your first chip is done. It will come back in chapter 2.";

export const zustaende = [
  ...ARTEN.map((art) => ({
    id: art,
    darstellung: (
      <Karte art={art}>
        <Text>{SATZ}</Text>
      </Karte>
    ),
  })),
  {
    id: "schliessbar",
    darstellung: (
      <Karte
        art="hinweis"
        schliessen={{ label: "Close", onDruck: () => undefined }}
      >
        <Text art="reading">{SATZ}</Text>
      </Karte>
    ),
  },
];
