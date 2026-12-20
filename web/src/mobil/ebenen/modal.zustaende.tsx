// Zustände für den Katalog. Ein Modal braucht eine <EbenenWurzel> darüber.
import { useState } from "react";
import { Knopf } from "../ui/knopf";
import { Text } from "../ui/text";
import { Modal } from "./modal";

const TITEL = "Datei zurücksetzen?";
const LANG_TITEL = "Eingangsbelegung und eigene Lösung wirklich zurücksetzen?";
const TEXT = "Deine Änderungen an diesem Chip gehen verloren.";
const OEFFNEN = "Öffnen";

function MitKnopf({
  id,
  titel,
  offenAmAnfang,
  schliessKnopf,
}: {
  id: string;
  titel: string;
  offenAmAnfang: boolean;
  schliessKnopf?: "fertig" | "abbrechen";
}) {
  const [offen, setOffen] = useState(offenAmAnfang);
  return (
    <>
      <Knopf onDruck={() => setOffen(true)}>{OEFFNEN}</Knopf>
      <Modal
        id={id}
        titel={titel}
        offen={offen}
        onSchliessen={() => setOffen(false)}
        schliessKnopf={schliessKnopf}
      >
        <Text als="p">{TEXT}</Text>
      </Modal>
    </>
  );
}

export const zustaende = [
  {
    id: "geschlossen",
    darstellung: (
      <MitKnopf id="katalog-modal" titel={TITEL} offenAmAnfang={false} />
    ),
  },
  {
    id: "offen",
    darstellung: (
      <MitKnopf
        id="katalog-modal-offen"
        titel={TITEL}
        offenAmAnfang
        schliessKnopf="abbrechen"
      />
    ),
  },
  {
    id: "lang",
    darstellung: (
      <MitKnopf id="katalog-modal-lang" titel={LANG_TITEL} offenAmAnfang />
    ),
  },
];
