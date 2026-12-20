import { markiert } from "./markiert";
import { Text } from "./text";

const SATZ =
  "`CHIP` `Xor`: `out` is `1` when the *pins* `a` and `b` differ, one *gate* at a time.";

export const zustaende = [
  { id: "fliesstext", darstellung: <Text als="p">{markiert(SATZ)}</Text> },
  {
    id: "leise",
    darstellung: (
      <Text als="p" art="footnote" farbe="ink-2">
        {markiert(SATZ)}
      </Text>
    ),
  },
];
