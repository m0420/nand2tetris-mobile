import { useState } from "react";
import { Knopf } from "../ui/knopf";
import { SuchBlatt } from "./such_blatt";

const OEFFNEN = "Öffnen";
const TEXT = "CHIP Xor {\n    IN a, b;\n    OUT out;\n}";

function MitKnopf({ anfang }: { anfang: boolean }) {
  const [offen, setOffen] = useState(anfang);
  const nichts = () => undefined;
  return (
    <>
      <Knopf onDruck={() => setOffen(true)}>{OEFFNEN}</Knopf>
      <SuchBlatt
        offen={offen}
        text={TEXT}
        onWeiter={nichts}
        onErsetze={nichts}
        onErsetzeAlle={nichts}
        onSchliessen={() => setOffen(false)}
      />
    </>
  );
}

export const zustaende = [
  { id: "geschlossen", darstellung: <MitKnopf anfang={false} /> },
  { id: "offen", darstellung: <MitKnopf anfang /> },
];
