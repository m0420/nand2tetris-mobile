import { Ersetzen } from "./ersetzen";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "ersetzt",
    darstellung: (
      <Ersetzen
        zuteilungen={[
          { pfad: "/projects/01/And.hdl", content: "", ersetzt: true },
          {
            pfad: "/projects/eigene/Mehrheit.hdl",
            content: "",
            ersetzt: false,
          },
        ]}
        onUeberschreiben={nichts}
        onSchliessen={nichts}
      />
    ),
  },
];
