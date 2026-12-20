import { Segment } from "./segment";

const ANSICHTEN = [
  { wert: "text", inhalt: "Text" },
  { wert: "plan", inhalt: "Schaltplan" },
];
const REITER = [
  { wert: "auftrag", inhalt: "Auftrag" },
  { wert: "test", inhalt: "Test" },
  { wert: "pins", inhalt: "Pins" },
];
const LANG = [
  { wert: "a", inhalt: "Eingangsbelegung" },
  { wert: "b", inhalt: "Wahrheitstabellenansicht" },
  { wert: "c", inhalt: "Pins" },
];
const nichts = () => undefined;

export const zustaende = [
  {
    id: "zwei",
    darstellung: (
      <Segment
        label="Ansicht"
        optionen={ANSICHTEN}
        wert="text"
        onWahl={nichts}
      />
    ),
  },
  {
    id: "drei",
    darstellung: (
      <Segment label="Blatt" optionen={REITER} wert="test" onWahl={nichts} />
    ),
  },
  {
    id: "lange-woerter",
    darstellung: (
      <Segment label="Lang" optionen={LANG} wert="a" onWahl={nichts} />
    ),
  },
];
