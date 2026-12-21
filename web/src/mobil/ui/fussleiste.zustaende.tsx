import { Fussleiste } from "./fussleiste";
import { Knopf } from "./knopf";
import { Text } from "./text";

const ZURUECK = "Back";
const STAND = "3 of 7";
const WEITER = "Next";
const nichts = () => undefined;

export const zustaende = [
  {
    id: "blaettern",
    darstellung: (
      <Fussleiste>
        <Knopf deaktiviert onDruck={nichts}>
          {ZURUECK}
        </Knopf>
        <Text art="footnote" farbe="ink-2">
          {STAND}
        </Text>
        <Knopf variante="primaer" onDruck={nichts}>
          {WEITER}
        </Knopf>
      </Fussleiste>
    ),
  },
];
