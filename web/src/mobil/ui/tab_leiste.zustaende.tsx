import { TabLeiste } from "./tab_leiste";

const TABS = [
  { id: "bauen", label: "Build" },
  { id: "lernen", label: "Learn" },
  { id: "ich", label: "Me" },
];
// Stellvertreter, bis die Symbole aus W0-9 da sind.
const symbol = (
  <svg viewBox="0 0 2 2" width="26" height="26" fill="currentColor">
    <circle cx="1" cy="1" r="1" />
  </svg>
);
const nichts = () => undefined;

export const zustaende = [
  {
    id: "erster",
    darstellung: <TabLeiste tabs={TABS} aktiv="bauen" onWahl={nichts} />,
  },
  {
    id: "letzter-mit-symbolen",
    darstellung: (
      <TabLeiste
        tabs={TABS.map((tab) => ({ ...tab, symbol }))}
        aktiv="ich"
        onWahl={nichts}
      />
    ),
  },
];
