import { Laden } from "./laden";
import { Text } from "./text";

const FERTIG = "Ready";

export const zustaende = [
  { id: "laedt", darstellung: <Laden aktiv /> },
  {
    id: "fertig",
    darstellung: (
      <Laden aktiv={false}>
        <Text>{FERTIG}</Text>
      </Laden>
    ),
  },
];
