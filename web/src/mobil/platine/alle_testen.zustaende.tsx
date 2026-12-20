import { AlleTestenAnsicht } from "./alle_testen";

export const zustaende = [
  {
    id: "laeuft",
    darstellung: (
      <AlleTestenAnsicht
        gesamt={3}
        fertig={false}
        zeilen={[{ chip: "Not", art: "gruen" }]}
      />
    ),
  },
  {
    id: "uebersicht",
    darstellung: (
      <AlleTestenAnsicht
        gesamt={4}
        fertig
        zeilen={[
          { chip: "Not", art: "gruen" },
          { chip: "And", art: "rot", zeile: 3 },
          { chip: "Or", art: "fehler", text: "Syntax error" },
          { chip: "Xor", art: "ohneTest" },
        ]}
      />
    ),
  },
];
