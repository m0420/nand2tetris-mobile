import { useState } from "react";
import { allowedParts } from "../../shell/part_picker";
import { Knopf } from "../ui/knopf";
import { BauteilBlatt } from "./bauteil_blatt";

const TEILE = allowedParts("01", "Xor");

const OEFFNEN = "Öffnen";

function MitKnopf({ anfang }: { anfang: boolean }) {
  const [offen, setOffen] = useState(anfang);
  return (
    <>
      <Knopf onDruck={() => setOffen(true)}>{OEFFNEN}</Knopf>
      <BauteilBlatt
        offen={offen}
        teile={TEILE}
        onWahl={() => setOffen(false)}
        onSchliessen={() => setOffen(false)}
      />
    </>
  );
}

export const zustaende = [
  { id: "geschlossen", darstellung: <MitKnopf anfang={false} /> },
  { id: "offen", darstellung: <MitKnopf anfang /> },
];
