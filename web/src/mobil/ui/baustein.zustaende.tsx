import { Baustein, type BausteinZustand } from "./baustein";

const ZUSTAENDE: BausteinZustand[] = [
  "offen",
  "rot",
  "gruen",
  "naechster",
  "gesperrt",
];
const nichts = () => undefined;

export const zustaende = [
  ...ZUSTAENDE.map((zustand) => ({
    id: zustand,
    darstellung: <Baustein name="Xor" zustand={zustand} onDruck={nichts} />,
  })),
  {
    id: "langer-name",
    darstellung: <Baustein name="Mux8Way16" zustand="offen" onDruck={nichts} />,
  },
  {
    id: "pins",
    darstellung: (
      <Baustein
        name="Mux8Way16"
        zustand="rot"
        anschluesse={{ ein: [16, 16, 16, 16, 16, 16, 16, 16, 3], aus: [16] }}
        onDruck={nichts}
        onLangDruck={nichts}
      />
    ),
  },
  {
    id: "pins-gruen",
    darstellung: (
      <Baustein
        name="DMux"
        zustand="gruen"
        anschluesse={{ ein: [1, 1], aus: [1, 1] }}
        onDruck={nichts}
      />
    ),
  },
  {
    id: "ohne-druck",
    darstellung: <Baustein name="Nand" zustand="gesperrt" />,
  },
];
