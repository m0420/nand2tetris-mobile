import type { Format } from "../ui/zahlenblock";
import { Pins } from "./pins";

const tu = () => undefined;

const zustand = (format: Format) => (
  <Pins
    eingaenge={[
      { name: "a", breite: 16, wert: 0xffff },
      { name: "sel", breite: 3, wert: 5 },
      { name: "load", breite: 1, wert: 1 },
    ]}
    ausgaenge={[{ name: "out", breite: 16, wert: 0x1234 }]}
    innere={[{ name: "w1", breite: 16, wert: 0 }]}
    fest={{ load: 1 }}
    format={format}
    onFormat={tu}
    onSetze={tu}
    onDruecke={tu}
    onLasseLos={tu}
    onAbbruch={tu}
    onKippe={tu}
    onKippeBit={tu}
    onLoesen={tu}
  />
);

export const zustaende = [
  { id: "bus-dez", darstellung: zustand("dez") },
  { id: "bus-hex", darstellung: zustand("hex") },
  { id: "bus-bin", darstellung: zustand("bin") },
];
