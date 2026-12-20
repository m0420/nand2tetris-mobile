import { Knopf } from "./knopf";
import { Statuszeile } from "./statuszeile";

const knopf = "Testen";
const springen = "Hinspringen";
const testen = (
  <Knopf variante="primaer" onDruck={() => undefined}>
    {knopf}
  </Knopf>
);

export const zustaende = [
  {
    id: "ruhig",
    darstellung: <Statuszeile text="Noch nicht getestet" aktion={testen} />,
  },
  {
    id: "rot",
    darstellung: (
      <Statuszeile
        ton="rot"
        text="Zeile 14: Hier fehlt ein „;“."
        aktion={<Knopf onDruck={() => undefined}>{springen}</Knopf>}
      />
    ),
  },
  {
    id: "gruen",
    darstellung: (
      <Statuszeile ton="gruen" text="Alle 4 Zeilen stimmen ✓" aktion={testen} />
    ),
  },
];
