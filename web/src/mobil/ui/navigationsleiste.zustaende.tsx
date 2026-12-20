import { Navigationsleiste } from "./navigationsleiste";
import { Text } from "./text";

const TITEL = "Mux8Way16";
const LANG = "Boolean logic and combinational chips";
const AKTION = "Edit";
const nichts = () => undefined;
const aktion = <Text farbe="blue">{AKTION}</Text>;

export const zustaende = [
  { id: "wurzel", darstellung: <Navigationsleiste titel={TITEL} /> },
  {
    id: "zurueck",
    darstellung: <Navigationsleiste titel={TITEL} onZurueck={nichts} />,
  },
  {
    id: "aktionen",
    darstellung: (
      <Navigationsleiste
        titel={TITEL}
        onZurueck={nichts}
        aktionen={[aktion, aktion]}
      />
    ),
  },
  {
    id: "langer-titel",
    darstellung: (
      <Navigationsleiste titel={LANG} onZurueck={nichts} aktionen={[aktion]} />
    ),
  },
  {
    id: "gross",
    darstellung: <Navigationsleiste titel={LANG} gross />,
  },
  {
    id: "gross-mit-zurueck-text",
    darstellung: (
      <>
        <Navigationsleiste
          titel={LANG}
          gross
          onZurueck={nichts}
          zurueckText={LANG}
        />
        <Text als="p">{LANG}</Text>
      </>
    ),
  },
];
