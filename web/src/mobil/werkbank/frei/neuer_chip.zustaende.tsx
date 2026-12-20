import { NeuerChip } from "./neuer_chip";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "leer",
    darstellung: <NeuerChip offen onAnlegen={nichts} onSchliessen={nichts} />,
  },
  {
    id: "vergeben",
    darstellung: (
      <NeuerChip
        offen
        fehler="vergeben"
        onAnlegen={nichts}
        onSchliessen={nichts}
      />
    ),
  },
  {
    id: "ungueltig",
    darstellung: (
      <NeuerChip
        offen
        fehler="ungueltig"
        onAnlegen={nichts}
        onSchliessen={nichts}
      />
    ),
  },
];
