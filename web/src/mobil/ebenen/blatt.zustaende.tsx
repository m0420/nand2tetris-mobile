// Zustände für den Katalog. Ein Blatt braucht eine <EbenenWurzel> darüber.
import { type ReactNode, useState } from "react";
import { Knopf } from "../ui/knopf";
import { Text } from "../ui/text";
import { Blatt, DauerBlatt } from "./blatt";
import type { Stufe } from "./blatt_stufen";

const TITEL = "Bauteil wählen";
const OEFFNEN = "Öffnen";
const KURZ = "Nand(a= , b= , out= );";
const LANG = Array.from({ length: 30 }, (_, i) => `${i + 1}. ${KURZ}`);

function MitKnopf({
  id,
  offenAmAnfang,
  modal,
  children,
}: {
  id: string;
  offenAmAnfang: boolean;
  modal?: boolean;
  children: ReactNode;
}) {
  const [offen, setOffen] = useState(offenAmAnfang);
  return (
    <>
      <Knopf onDruck={() => setOffen(true)}>{OEFFNEN}</Knopf>
      <Blatt
        id={id}
        titel={TITEL}
        offen={offen}
        onSchliessen={() => setOffen(false)}
        modal={modal}
      >
        {children}
      </Blatt>
    </>
  );
}

const dauer = (stufe: Stufe) => (
  <DauerBlatt id={`katalog-dauer-${stufe}`} titel={TITEL} anfang={stufe}>
    <Text als="p">{KURZ}</Text>
  </DauerBlatt>
);

export const zustaende = [
  {
    id: "geschlossen",
    darstellung: (
      <MitKnopf id="katalog-blatt" offenAmAnfang={false}>
        <Text als="p">{KURZ}</Text>
      </MitKnopf>
    ),
  },
  {
    id: "offen",
    darstellung: (
      <MitKnopf id="katalog-blatt-offen" offenAmAnfang>
        <Text als="p">{KURZ}</Text>
      </MitKnopf>
    ),
  },
  {
    id: "lang",
    darstellung: (
      <MitKnopf id="katalog-blatt-lang" offenAmAnfang>
        {LANG.map((zeile) => (
          <Text key={zeile} als="p">
            {zeile}
          </Text>
        ))}
      </MitKnopf>
    ),
  },
  {
    id: "nichtmodal-geschlossen",
    darstellung: (
      <MitKnopf id="katalog-blatt-frei" offenAmAnfang={false} modal={false}>
        <Text als="p">{KURZ}</Text>
      </MitKnopf>
    ),
  },
  { id: "dauer-klein", darstellung: dauer("klein") },
  { id: "dauer-mittel", darstellung: dauer("mittel") },
  { id: "dauer-gross", darstellung: dauer("gross") },
];
