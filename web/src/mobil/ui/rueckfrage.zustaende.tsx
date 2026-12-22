// Zustände für den Katalog.
import { useState } from "react";
import { Knopf } from "./knopf";
import { Rueckfrage } from "./rueckfrage";

const OEFFNEN = "Öffnen";

function MitKnopf({ id, anfang }: { id: string; anfang: boolean }) {
  const [offen, setOffen] = useState(anfang);
  return (
    <>
      <Knopf onDruck={() => setOffen(true)}>{OEFFNEN}</Knopf>
      <Rueckfrage
        id={id}
        titel="Delete chip"
        offen={offen}
        onSchliessen={() => setOffen(false)}
        satz="The file Mux4Way16.hdl is deleted. This cannot be undone."
        knopf="Delete"
        onBestaetigen={() => setOffen(false)}
      />
    </>
  );
}

export const zustaende = [
  {
    id: "geschlossen",
    darstellung: <MitKnopf id="katalog-rueckfrage" anfang={false} />,
  },
  {
    id: "offen",
    darstellung: <MitKnopf id="katalog-rueckfrage-offen" anfang />,
  },
];
