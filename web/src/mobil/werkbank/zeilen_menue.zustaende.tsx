import { useState } from "react";
import { Knopf } from "../ui/knopf";
import { ZeilenMenue } from "./zeilen_menue";

const OEFFNEN = "Öffnen";

function MitKnopf({ anfang }: { anfang: number | undefined }) {
  const [zeile, setZeile] = useState(anfang);
  const schliesse = () => setZeile(undefined);
  return (
    <>
      <Knopf onDruck={() => setZeile(9)}>{OEFFNEN}</Knopf>
      <ZeilenMenue zeile={zeile} onWahl={schliesse} onSchliessen={schliesse} />
    </>
  );
}

export const zustaende = [
  { id: "geschlossen", darstellung: <MitKnopf anfang={undefined} /> },
  { id: "offen", darstellung: <MitKnopf anfang={9} /> },
];
