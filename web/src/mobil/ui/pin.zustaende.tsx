import { Pin } from "./pin";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "eingang-0",
    darstellung: <Pin name="a" wert={0} onSchalten={nichts} />,
  },
  {
    id: "eingang-1",
    darstellung: <Pin name="a" wert={1} onSchalten={nichts} />,
  },
  { id: "ausgang-0", darstellung: <Pin name="out" wert={0} /> },
  { id: "ausgang-1", darstellung: <Pin name="out" wert={1} /> },
  {
    id: "bitzeile",
    darstellung: (
      <Pin name="in" wert={0b1010} breite={16} onSchalten={nichts} />
    ),
  },
  {
    id: "bitzeile-ausgang",
    darstellung: <Pin name="out" wert={-1} breite={8} />,
  },
];
