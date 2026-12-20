// Das Blatt zum Grundstein: ausprobieren und nachlesen.
import { Trans, useLingui } from "@lingui/react/macro";
import { Blatt } from "../ebenen/blatt";
import { Abschnitt } from "../ui/abschnitt";
import { Stapel } from "../ui/stapel";
import { Text } from "../ui/text";
import { Ausprobieren } from "./ausprobieren";
import { manifestVon } from "./modell";

export function NandInfo() {
  const { t, i18n } = useLingui();
  const info = manifestVon("01")?.grundsteinInfo;
  if (!info) return null;
  return (
    <Stapel abstand="4">
      <Text als="p">{i18n._(info.einleitung)}</Text>
      <Abschnitt titel={t`Try it`}>
        <Ausprobieren chip="Nand" />
      </Abschnitt>
      <Abschnitt titel={<Trans>Good to know</Trans>}>
        {info.fakten.map((fakt) => (
          <Text key={fakt.id} als="p">
            {i18n._(fakt)}
          </Text>
        ))}
      </Abschnitt>
    </Stapel>
  );
}

export function NandBlatt({
  id,
  offen,
  onSchliessen,
}: {
  /** Je Bildschirm eine eigene. */
  id: string;
  offen: boolean;
  onSchliessen: () => void;
}) {
  return (
    <Blatt id={id} offen={offen} titel="Nand" onSchliessen={onSchliessen}>
      <NandInfo />
    </Blatt>
  );
}
