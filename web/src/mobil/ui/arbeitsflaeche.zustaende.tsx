import { Arbeitsflaeche } from "./arbeitsflaeche";
import { Segment } from "./segment";
import { Text } from "./text";

const wahl = (
  <Segment
    label="Ansicht"
    optionen={[
      { wert: "text", inhalt: "Text" },
      { wert: "plan", inhalt: "Schaltplan" },
    ]}
    wert="text"
    onWahl={() => undefined}
  />
);

const werk = "CHIP Xor";
const ersatz = "Schaltplan folgt";

export const zustaende = [
  {
    id: "mit-wahl",
    darstellung: (
      <Arbeitsflaeche kopf={wahl}>
        <Text>{werk}</Text>
      </Arbeitsflaeche>
    ),
  },
  {
    id: "ersatz",
    darstellung: (
      <Arbeitsflaeche kopf={wahl} andere={<Text>{ersatz}</Text>}>
        <Text>{werk}</Text>
      </Arbeitsflaeche>
    ),
  },
];
