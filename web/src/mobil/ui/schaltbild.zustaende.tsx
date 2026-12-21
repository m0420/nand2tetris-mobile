import type { ReactNode } from "react";
import type { Stand } from "./leitung";
import { Schaltbild, type SchaltbildProps } from "./schaltbild";

// Von Hand gesetzt: Teile ohne Bedeutung im Kurs, nur zum Ansehen.
const stand: Stand = {
  sicht: { zoom: 1, x: 0, y: 0 },
  lagen: { "Probe#0": { x: 96, y: 24 }, "Probe#1": { x: 208, y: 112 } },
  roll: { ein: 0, aus: 0 },
};

const Flaeche = ({ children }: { children: ReactNode }) => (
  <div style={{ display: "flex", flexDirection: "column", height: 280 }}>
    {children}
  </div>
);

/** Die Probe auf ihrer Fläche; auch der Aktionsring zeigt sich darauf. */
export const probeBild = (
  rest: Partial<Omit<SchaltbildProps, "stand">> & { stand?: Partial<Stand> },
) => (
  <Flaeche>
    <Schaltbild
      faktor={1}
      teile={[
        {
          id: "Probe#0",
          name: "Probe",
          ein: [
            { schluessel: "0:in", text: "in", belegt: true },
            { schluessel: "0:sel", text: "sel", belegt: false },
          ],
          aus: [{ schluessel: "0:out", text: "out", belegt: true }],
        },
        {
          id: "Probe#1",
          name: "Probe",
          ein: [
            { schluessel: "1:in", text: "in", belegt: true },
            { schluessel: "1:sel", text: "sel", belegt: true, schild: "1" },
          ],
          aus: [{ schluessel: "1:out", text: "out", belegt: false }],
        },
      ]}
      ein={[
        { schluessel: ":a", name: "a", breite: 1, wert: 1 },
        { schluessel: ":s", name: "s", breite: 16, wert: 5, text: "5" },
      ]}
      aus={[{ schluessel: ":out", name: "out", breite: 1, wert: 0 }]}
      leitungen={[
        { id: "1", netz: 0, von: ":a", nach: "0:in", wert: 1, tiefe: 0 },
        { id: "2", netz: 1, von: "0:out", nach: "1:in", wert: 0, tiefe: 1 },
        { id: "3", netz: 1, von: "0:out", nach: ":out", wert: 0, tiefe: 1 },
      ]}
      {...rest}
      stand={{ current: { ...stand, ...rest.stand } }}
    />
  </Flaeche>
);

export const zustaende = [
  { id: "werte", darstellung: probeBild({}) },
  { id: "pin-gewaehlt", darstellung: probeBild({ gewaehlt: "0:sel" }) },
  {
    id: "zieht-draht",
    darstellung: probeBild({
      gewaehlt: "1:out",
      gefangen: ":out",
      sprechblase: "Probe 2.out – out",
      stand: { gummi: { von: "1:out", nach: { x: 300, y: 140 } } },
    }),
  },
  {
    id: "leitung-gewaehlt",
    darstellung: probeBild({ netz: 1, leitung: "2" }),
  },
  { id: "teil-gewaehlt", darstellung: probeBild({ teil: "Probe#0" }) },
  { id: "gehoben", darstellung: probeBild({ gehoben: "Probe#0" }) },
  { id: "neu", darstellung: probeBild({ neu: "Probe#0" }) },
  // Eine gezogene Kachel hebt sich ab wie ein Baustein.
  { id: "kachel-gehoben", darstellung: probeBild({ gehoben: ":a" }) },
  // Spickzettel: nur ansehen, keine Schaltflächen außer den Eingängen.
  { id: "statisch", darstellung: probeBild({ statisch: true }) },
  {
    id: "gesperrt",
    darstellung: probeBild({ gesperrt: true, hinweis: "Locked" }),
  },
  {
    id: "meldung",
    darstellung: probeBild({ meldung: "Both ends send a signal." }),
  },
];
