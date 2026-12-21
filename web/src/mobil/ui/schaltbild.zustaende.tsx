import type { ReactNode } from "react";
import { Schaltbild, type Taster, type Zeichnung } from "./schaltbild";

const tu = () => undefined;

const taste = (name: string, wert: number, breite = 1): Taster => ({
  name,
  wert,
  breite,
  fest: wert === 1,
  onDruecke: tu,
  onLasseLos: tu,
  onAbbruch: tu,
  onKippe: tu,
  onBus: tu,
});

// Von Hand gesetzt: ein Teil ohne Bedeutung im Kurs, nur zum Ansehen.
const zeichnung: Zeichnung = {
  bausteine: [
    {
      id: "Probe#0",
      name: "Probe",
      x: 96,
      y: 16,
      breite: 112,
      hoehe: 112,
      pins: [
        { name: "in", seite: "links", x: 96, y: 48, netz: 0, breite: 1 },
        { name: "sel", seite: "links", x: 96, y: 96, netz: 1, breite: 4 },
        { name: "out", seite: "rechts", x: 208, y: 48, netz: 2, breite: 1 },
      ],
    },
  ],
  anschluesse: [
    {
      art: "eingang",
      x: 0,
      y: 24,
      breite: 80,
      hoehe: 48,
      pin: { name: "a", x: 96, y: 48, netz: 0, breite: 1 },
    },
    {
      art: "eingang",
      x: 0,
      y: 72,
      breite: 80,
      hoehe: 48,
      pin: { name: "s", x: 96, y: 96, netz: 1, breite: 4 },
    },
    {
      art: "ausgang",
      x: 224,
      y: 24,
      breite: 80,
      hoehe: 48,
      pin: { name: "out", x: 224, y: 48, netz: 2, breite: 1 },
    },
  ],
  segmente: [{ netz: 2, von: { x: 208, y: 48 }, bis: { x: 224, y: 48 } }],
  punkte: [],
  farben: [null, null, 1],
  schilder: [
    { netz: 2, text: "w1", kasten: { x: 204, y: 20, breite: 24, hoehe: 16 } },
  ],
  fahnen: [],
  konstanten: [],
  marken: [],
};

const Flaeche = ({ children }: { children: ReactNode }) => (
  <div style={{ display: "flex", flexDirection: "column", height: 240 }}>
    {children}
  </div>
);

/** Die Probe auf ihrer Fläche; auch der Aktionsring zeigt sich darauf. */
export const probeBild = (rest: {
  gesperrt?: boolean;
  gewaehlt?: string;
  hinweis?: ReactNode;
  teil?: string;
  gehoben?: string;
  neu?: string;
  statisch?: boolean;
  ueber?: ReactNode;
}) => (
  <Flaeche>
    <Schaltbild
      zeichnung={zeichnung}
      sicht={{ zoom: 1, x: 16, y: 32 }}
      netze={[
        { wert: 1, bus: false, tiefe: 0 },
        { wert: null, bus: true, tiefe: 0 },
        { wert: 0, bus: false, tiefe: 1 },
      ]}
      ausgaenge={new Map([["out", 0]])}
      taster={[taste("a", 1), taste("s", 5, 4)]}
      schrift={13}
      {...rest}
    />
  </Flaeche>
);

export const zustaende = [
  { id: "werte", darstellung: probeBild({}) },
  { id: "gewaehlt", darstellung: probeBild({ gewaehlt: "Probe#0:in" }) },
  {
    id: "teil-gewaehlt",
    darstellung: probeBild({ teil: "Probe#0" }),
  },
  { id: "gehoben", darstellung: probeBild({ gehoben: "Probe#0" }) },
  { id: "neu", darstellung: probeBild({ neu: "Probe#0" }) },
  // Ein gezogener Rahmenpin hebt sich ab wie ein Baustein.
  { id: "rahmen-gehoben", darstellung: probeBild({ gehoben: "aus:out" }) },
  // Spickzettel: nur ansehen, keine Schaltflächen außer den Tastern.
  { id: "statisch", darstellung: probeBild({ statisch: true }) },
  {
    id: "gesperrt",
    darstellung: probeBild({ gesperrt: true, hinweis: "Locked" }),
  },
];
