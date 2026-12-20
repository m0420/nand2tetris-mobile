import { type Bauteil, Bauteile } from "./bauteile";

const tu = () => undefined;

const pin = (name: string, breite: number, wert: number) => ({
  name,
  breite,
  wert,
});

const bauteile: Bauteil[] = [
  {
    name: "Mux16",
    eingebaut: true,
    getaktet: false,
    eingaenge: [pin("a", 16, 0xffff), pin("b", 16, 5), pin("sel", 1, 1)],
    ausgaenge: [pin("out", 16, 5)],
  },
  {
    name: "Register",
    eingebaut: false,
    getaktet: true,
    eingaenge: [pin("in", 16, 5), pin("load", 1, 0)],
    ausgaenge: [pin("out", 16, 0)],
  },
];

const zustand = (anfang?: "liste" | number) => (
  <Bauteile
    bauteile={bauteile}
    format="hex"
    onImText={tu}
    onImSchaltplan={tu}
    anfang={anfang}
  />
);

export const zustaende = [
  { id: "zu", darstellung: zustand() },
  { id: "liste", darstellung: zustand("liste") },
  { id: "blatt", darstellung: zustand(0) },
];
