import { Knopf } from "./knopf";
import { Tastaturzeile } from "./tastaturzeile";

const PLUS = "+";
const ZU = "⌄";
const ZEICHEN = ["()", "=", ",", ";", "[]", "..", "a", "b", "out", "sel"];
const nichts = () => undefined;

const taste = (zeichen: string) => (
  <Knopf key={zeichen} variante="still" onDruck={nichts}>
    {zeichen}
  </Knopf>
);

export const zustaende = [
  {
    id: "nur-mitte",
    darstellung: (
      <Tastaturzeile label="Zeichen">
        {ZEICHEN.slice(0, 3).map(taste)}
      </Tastaturzeile>
    ),
  },
  {
    id: "mit-raendern-und-ueberlauf",
    darstellung: (
      <Tastaturzeile
        label="Zeichen"
        anfang={
          <Knopf
            nurSymbol
            symbol={PLUS}
            label="Bauteil einfügen"
            onDruck={nichts}
          />
        }
        ende={
          <Knopf
            nurSymbol
            symbol={ZU}
            label="Tastatur schließen"
            onDruck={nichts}
          />
        }
      >
        {ZEICHEN.map(taste)}
      </Tastaturzeile>
    ),
  },
];
