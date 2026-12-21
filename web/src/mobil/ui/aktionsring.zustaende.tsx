import type { ReactNode } from "react";
import { type Aktion, Aktionsring } from "./aktionsring";
import { probeBild } from "./schaltbild.zustaende";

const tu = () => undefined;

// Die Wörter sind Beispiele für den Katalog; im Schaltplan übersetzt Lingui.
const aktionen: Aktion[] = [
  { symbol: "trash", label: "Delete", zerstoerend: true, onDruck: tu },
  { symbol: "copy", label: "Duplicate", onDruck: tu },
  { symbol: "text", label: "Show in text", onDruck: tu },
  { symbol: "more", label: "Details", onDruck: tu },
];

const BREITE = 360;
const HOEHE = 280;

const Flaeche = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "relative", width: BREITE, height: HOEHE }}>
    {children}
  </div>
);

const ring = (mitte: { x: number; y: number }, reduziert?: boolean) => (
  <Flaeche>
    <Aktionsring
      label="Part Probe"
      mitte={mitte}
      radius={96}
      flaeche={{ breite: BREITE, hoehe: HOEHE }}
      aktionen={aktionen}
      reduziert={reduziert}
    />
  </Flaeche>
);

export const zustaende = [
  { id: "offen", darstellung: ring({ x: BREITE / 2, y: HOEHE / 2 + 40 }) },
  // Rechts am Rand dreht sich der Bogen nach links.
  { id: "am-rand", darstellung: ring({ x: BREITE - 40, y: HOEHE / 2 }) },
  {
    id: "reduziert",
    darstellung: ring({ x: BREITE / 2, y: HOEHE / 2 + 40 }, true),
  },
  // Über der Zeichnung; der Katalog zeigt jeden Zustand hell und dunkel.
  {
    id: "dunkel",
    darstellung: probeBild({
      teil: "Probe#0",
      ueber: (
        <Aktionsring
          label="Part Probe"
          mitte={{ x: 168, y: 104 }}
          radius={72}
          flaeche={{ breite: BREITE, hoehe: 240 }}
          aktionen={aktionen}
        />
      ),
    }),
  },
];
