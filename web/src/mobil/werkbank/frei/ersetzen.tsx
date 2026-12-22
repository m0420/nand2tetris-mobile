// Die Rückfrage, wenn Importieren oder ein geladenes Testskript eine Datei ersetzt.
import { useLingui } from "@lingui/react/macro";
import { Rueckfrage } from "../../ui/rueckfrage";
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
    <Rueckfrage
      id="frei/ersetzen"
      titel={t`Import files`}
      offen={zuteilungen !== undefined}
      onSchliessen={onSchliessen}
      satz={t`Overwriting replaces your files for good.`}
      knopf={t`Overwrite`}
      onBestaetigen={onUeberschreiben}
    >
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
    </Rueckfrage>
  );
}
