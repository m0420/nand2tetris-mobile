import { Wertknopf } from "./wertknopf";

export const zustaende = [
  {
    id: "register",
    darstellung: (
      <Wertknopf
        name="Register"
        wert="0000000000101010"
        label="Register, value 0000000000101010. Set value"
        onDruck={() => undefined}
      />
    ),
  },
];
