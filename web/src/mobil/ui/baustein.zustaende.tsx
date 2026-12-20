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
    id: "ohne-druck",
    darstellung: <Baustein name="Nand" zustand="gesperrt" />,
  },
];
