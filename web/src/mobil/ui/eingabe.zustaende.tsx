import { Eingabe } from "./eingabe";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "leer",
    darstellung: (
      <Eingabe
        label="Name"
        wert=""
        platzhalter="Name der Leitung"
        enterkeyhint="done"
        onAenderung={nichts}
      />
    ),
  },
  {
    id: "gefuellt",
    darstellung: (
      <Eingabe
        label="Name"
        wert="w1"
        enterkeyhint="done"
        onAenderung={nichts}
      />
    ),
  },
  {
    id: "code",
    darstellung: (
      <Eingabe
        label="Adresse"
        wert="16384"
        code
        inputmode="numeric"
        enterkeyhint="go"
        onAenderung={nichts}
      />
    ),
  },
];
