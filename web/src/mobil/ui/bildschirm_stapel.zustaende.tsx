import { Bildschirm } from "./bildschirm";
import { BildschirmStapel, type Schicht } from "./bildschirm_stapel";
import { Navigationsleiste } from "./navigationsleiste";
import { TabLeiste } from "./tab_leiste";
import { Text } from "./text";

const TABS = [
  { id: "bauen", label: "Build" },
  { id: "lernen", label: "Learn" },
];
const INHALT = "Boolean logic";
const nichts = () => undefined;

const schicht = (titel: string, mitLeiste: boolean): Schicht => ({
  schluessel: `katalog/${titel}`,
  mitLeiste,
  inhalt: () => (
    <Bildschirm
      schluessel={`katalog/${titel}`}
      kopf={<Navigationsleiste titel={titel} onZurueck={nichts} />}
    >
      <Text als="p">{INHALT}</Text>
    </Bildschirm>
  ),
});

const stapel = (oben: Schicht) => (
  <div style={{ display: "flex", flexDirection: "column", height: "100dvh" }}>
    <BildschirmStapel
      stapel={{ bauen: [schicht("Platine", true), oben], lernen: [oben] }}
      aktiv="bauen"
      leiste={<TabLeiste tabs={TABS} aktiv="bauen" onWahl={nichts} />}
      onZurueck={nichts}
    />
  </div>
);

export const zustaende = [
  { id: "mit-leiste", darstellung: stapel(schicht("Chapter 1", true)) },
  { id: "deckt-leiste", darstellung: stapel(schicht("Xor", false)) },
];
