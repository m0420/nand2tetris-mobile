// Die Rückfrage, wenn Importieren oder ein geladenes Testskript eine Datei ersetzt.
import { useLingui } from "@lingui/react/macro";
import { Modal } from "../../ebenen/modal";
import { Knopf } from "../../ui/knopf";
import { Stapel } from "../../ui/stapel";
import { Text } from "../../ui/text";
import type { Zuteilung } from "./importieren";

export function Ersetzen({
  zuteilungen,
  onUeberschreiben,
  onSchliessen,
}: {
  /** `undefined` hält die Frage zu. */
  zuteilungen: readonly Zuteilung[] | undefined;
  onUeberschreiben: () => void;
  onSchliessen: () => void;
}) {
  const { t } = useLingui();
  return (
    <Modal
      id="frei/ersetzen"
      titel={t`Import files`}
      offen={zuteilungen !== undefined}
      schliessKnopf="abbrechen"
      onSchliessen={onSchliessen}
    >
      <Stapel abstand="4">
        {zuteilungen?.map(({ pfad, ersetzt }) => (
          <Stapel key={pfad} abstand="1">
            <Text>{pfad}</Text>
            {ersetzt && (
              <Text art="footnote" farbe="ink-2">
                {t`(replaces your file)`}
              </Text>
            )}
          </Stapel>
        ))}
        <Knopf variante="primaer" onDruck={onUeberschreiben}>
          {t`Overwrite`}
        </Knopf>
      </Stapel>
    </Modal>
  );
}
