import { Bildschirm } from "./bildschirm";
import { Karte } from "./karte";
import { Navigationsleiste } from "./navigationsleiste";
import { Stapel } from "./stapel";
import { TabLeiste } from "./tab_leiste";
import { Text } from "./text";

const TITEL = "Boolean logic";
const TABS = [
  { id: "bauen", label: "Build" },
  { id: "lernen", label: "Learn" },
  { id: "ich", label: "Me" },
];
const nichts = () => undefined;

const NAMEN = ["Not", "And", "Or", "Xor", "Mux", "DMux"];

const karten = (anzahl: number) => (
  <Stapel>
    {Array.from({ length: anzahl }, (_, i) => (
      <Karte key={i}>
        <Text>{NAMEN[i % NAMEN.length]}</Text>
      </Karte>
    ))}
  </Stapel>
);
const kopf = <Navigationsleiste titel={TITEL} onZurueck={nichts} />;

export const zustaende = [
  {
    id: "nur-inhalt",
    darstellung: (
      <Bildschirm schluessel="katalog/nur-inhalt">{karten(2)}</Bildschirm>
    ),
  },
  {
    id: "grosser-titel",
    darstellung: (
      <Bildschirm schluessel="katalog/gross" grosserTitel={TITEL}>
        {karten(20)}
      </Bildschirm>
    ),
  },
  {
    id: "lang-mit-leisten",
    darstellung: (
      <Bildschirm
        schluessel="katalog/lang"
        kopf={kopf}
        fuss={<TabLeiste tabs={TABS} aktiv="bauen" onWahl={nichts} />}
      >
        {karten(20)}
      </Bildschirm>
    ),
  },
];
