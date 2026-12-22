// Zustände für den Katalog.
import { useState } from "react";
import { Knopf } from "./knopf";
import { EntfernKnopf, Menue } from "./menue";

const TITEL = "Mux4Way16";
const OEFFNEN = "Öffnen";
const nichts = () => undefined;

function MitKnopf({ id, anfang }: { id: string; anfang: boolean }) {
  const [offen, setOffen] = useState(anfang);
  return (
    <>
      <Knopf onDruck={() => setOffen(true)}>{OEFFNEN}</Knopf>
      <Menue
        id={id}
        titel={TITEL}
        offen={offen}
        onSchliessen={() => setOffen(false)}
        eintraege={[
          {
            titel: "Delete chip …",
            symbol: "trash",
            onDruck: nichts,
            loeschend: true,
          },
          { titel: "Share file", symbol: "share", onDruck: nichts },
          {
            titel: "Keep the screen on while a long test script is running",
            symbol: "flask",
            onDruck: nichts,
          },
        ]}
      />
    </>
  );
}

export const zustaende = [
  {
    id: "geschlossen",
    darstellung: <MitKnopf id="katalog-menue" anfang={false} />,
  },
  { id: "offen", darstellung: <MitKnopf id="katalog-menue-offen" anfang /> },
  {
    id: "entfernen",
    darstellung: <EntfernKnopf label="Remove" onDruck={nichts} />,
  },
];
