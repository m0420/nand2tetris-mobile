import { Code } from "./code";

const ZEILEN = "And(a=a, b=b, out=out);\nNot(in=out, out=notOut);";
const LANG = "Mux8Way16(a=a, b=b, c=c, d=d, e=e, f=f, g=g, h=h, sel=sel);";
const ZIFFERN = "0000000000000000 | 1111111111111111";

export const zustaende = [
  { id: "code", darstellung: <Code>{ZEILEN}</Code> },
  { id: "lange-zeile", darstellung: <Code>{LANG}</Code> },
  { id: "ziffern", darstellung: <Code art="digits">{ZIFFERN}</Code> },
  {
    id: "wort",
    darstellung: <Code wort="out">{ZEILEN}</Code>,
  },
  {
    id: "markiert",
    darstellung: (
      <Code marke={{ zeile: 2, hinweis: "expected" }}>{ZEILEN}</Code>
    ),
  },
];
