import { useState } from "react";
import { Knopf } from "./knopf";
import { type Format, type Gelesen, Zahlenblock } from "./zahlenblock";

const OEFFNEN = "Öffnen";
const TITEL = "a[16]";

const lies = (text: string): Gelesen =>
  text === "" ? { art: "leer" } : { art: "wert", wert: Number(text) };

function MitKnopf({
  anfang,
  format = "dez",
  alt = "-12345",
}: {
  anfang: boolean;
  format?: Format;
  alt?: string;
}) {
  const [offen, setOffen] = useState(anfang);
  return (
    <>
      <Knopf onDruck={() => setOffen(true)}>{OEFFNEN}</Knopf>
      <Zahlenblock
        offen={offen}
        titel={TITEL}
        format={format}
        alt={alt}
        lies={lies}
        onFertig={() => setOffen(false)}
        onSchliessen={() => setOffen(false)}
      />
    </>
  );
}

export const zustaende = [
  { id: "geschlossen", darstellung: <MitKnopf anfang={false} /> },
  { id: "dez", darstellung: <MitKnopf anfang /> },
  { id: "hex", darstellung: <MitKnopf anfang format="hex" alt="0xCFC7" /> },
  {
    id: "bin",
    darstellung: <MitKnopf anfang format="bin" alt="1100111111000111" />,
  },
];
