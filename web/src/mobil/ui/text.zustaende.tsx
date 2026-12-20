import { Text, type TextArt } from "./text";

const ARTEN: TextArt[] = [
  "title-large",
  "title",
  "title-small",
  "reading",
  "body",
  "callout",
  "footnote",
  "group",
];
const SATZ = "Build a multiplexer from the gates you already have.";
const NAME = "Mux8Way16";

export const zustaende = [
  ...ARTEN.map((art) => ({
    id: art,
    darstellung: <Text art={art}>{SATZ}</Text>,
  })),
  { id: "farbig", darstellung: <Text farbe="ink-2">{SATZ}</Text> },
  {
    id: "gekuerzt",
    darstellung: <Text zeilen={1}>{`${SATZ} ${SATZ}`}</Text>,
  },
  { id: "name", darstellung: <Text trennen={false}>{NAME}</Text> },
];
