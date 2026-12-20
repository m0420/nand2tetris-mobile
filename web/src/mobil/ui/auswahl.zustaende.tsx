import { Auswahl } from "./auswahl";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "leer",
    darstellung: (
      <Auswahl
        label="Ordner"
        leer="Nicht importieren"
        optionen={["01", "02"]}
        wert=""
        onWahl={nichts}
      />
    ),
  },
];
