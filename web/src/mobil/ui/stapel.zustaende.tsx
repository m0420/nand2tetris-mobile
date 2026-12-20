import { Karte } from "./karte";
import { Raster, Reihe, Stapel } from "./stapel";
import { Text } from "./text";

const NAMEN = ["Not", "And", "Or", "Xor", "Mux", "DMux"];

const karten = (anzahl: number) =>
  Array.from({ length: anzahl }, (_, i) => (
    <Karte key={i}>
      <Text>{NAMEN[i % NAMEN.length]}</Text>
    </Karte>
  ));

export const zustaende = [
  { id: "stapel", darstellung: <Stapel>{karten(3)}</Stapel> },
  {
    id: "stapel-mitte",
    darstellung: <Stapel ausrichtung="mitte">{karten(2)}</Stapel>,
  },
  { id: "reihe", darstellung: <Reihe>{karten(3)}</Reihe> },
  {
    id: "reihe-umbruch",
    darstellung: <Reihe umbruch>{karten(8)}</Reihe>,
  },
  { id: "raster", darstellung: <Raster>{karten(6)}</Raster> },
  { id: "raster-drei", darstellung: <Raster spalten={3}>{karten(6)}</Raster> },
];
