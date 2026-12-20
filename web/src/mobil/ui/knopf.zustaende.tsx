import { Knopf } from "./knopf";

const TEXT = "Testen";
const LANG = "Eingangsbelegung zurücksetzen und erneut prüfen";
const ZEICHEN = "▶";
const nichts = () => undefined;
// Löst nie auf: der Knopf bleibt nach dem ersten Druck beschäftigt.
const endlos = () => new Promise<void>(() => undefined);

export const zustaende = [
  {
    id: "primaer",
    darstellung: (
      <Knopf variante="primaer" symbol={ZEICHEN} onDruck={nichts}>
        {TEXT}
      </Knopf>
    ),
  },
  { id: "sekundaer", darstellung: <Knopf onDruck={nichts}>{TEXT}</Knopf> },
  {
    id: "still",
    darstellung: (
      <Knopf variante="still" onDruck={nichts}>
        {TEXT}
      </Knopf>
    ),
  },
  {
    id: "zerstoerend",
    darstellung: (
      <Knopf variante="zerstoerend" onDruck={nichts}>
        {TEXT}
      </Knopf>
    ),
  },
  {
    id: "nur-symbol",
    darstellung: (
      <Knopf nurSymbol symbol={ZEICHEN} label={TEXT} onDruck={nichts} />
    ),
  },
  {
    id: "deaktiviert",
    darstellung: (
      <Knopf variante="primaer" deaktiviert onDruck={nichts}>
        {TEXT}
      </Knopf>
    ),
  },
  {
    id: "beschaeftigt-nach-druck",
    darstellung: (
      <Knopf variante="primaer" onDruck={endlos}>
        {TEXT}
      </Knopf>
    ),
  },
  { id: "langer-text", darstellung: <Knopf onDruck={nichts}>{LANG}</Knopf> },
];
