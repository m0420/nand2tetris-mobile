// Das Blatt „Neuer Chip“: ein Name, sonst nichts. Der Chip beginnt als Rumpf.
import { useLingui } from "@lingui/react/macro";
import { useEffect, useState } from "react";
import { Modal } from "../../ebenen/modal";
import { Eingabe } from "../../ui/eingabe";
import { Knopf } from "../../ui/knopf";
import { markiert } from "../../ui/markiert";
import { Stapel } from "../../ui/stapel";
import { Text } from "../../ui/text";
import type { NameFehler } from "./chip_anlegen";

export function NeuerChip({
  offen,
  fehler,
  onAnlegen,
  onSchliessen,
}: {
  offen: boolean;
  /** Warum der letzte Name abgelehnt wurde. */
  fehler?: NameFehler;
  onAnlegen: (name: string) => void;
  onSchliessen: () => void;
}) {
  const { t } = useLingui();
  const [name, setName] = useState("");
  useEffect(() => {
    if (!offen) setName("");
  }, [offen]);
  const gruende: Record<NameFehler, string> = {
    leer: t`Enter a name.`,
    ungueltig: t`Start with a letter, then letters and digits. Not a keyword like \`CHIP\`.`,
    vergeben: t`A *chip* with this name exists already.`,
  };
  const anlegen = () => onAnlegen(name.trim());
  return (
    <Modal
      id="frei/neuer-chip"
      titel={t`New chip`}
      offen={offen}
      schliessKnopf="abbrechen"
      onSchliessen={onSchliessen}
    >
      <Stapel abstand="4">
        <Eingabe
          label={t`Name of the chip`}
          wert={name}
          onAenderung={setName}
          enterkeyhint="done"
          onAbsenden={anlegen}
          code
          autofokus
        />
        {fehler && (
          <div role="alert">
            <Text als="p" farbe="coral">
              {markiert(gruende[fehler])}
            </Text>
          </div>
        )}
        <Knopf variante="primaer" onDruck={anlegen}>
          {t`Create`}
        </Knopf>
      </Stapel>
    </Modal>
  );
}
