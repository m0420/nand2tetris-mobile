// Das Blatt zum Grundstein: ausprobieren und nachlesen.
import { Trans, useLingui } from "@lingui/react/macro";
import { Blatt } from "../ebenen/blatt";
import type { KapitelManifest } from "../kapitel/typen";
import { Abschnitt } from "../ui/abschnitt";
import { markiert } from "../ui/markiert";
import { Stapel } from "../ui/stapel";
import { Text } from "../ui/text";
import { Ausprobieren } from "./ausprobieren";

function Info({
  chip,
  info,
}: {
  chip: string;
  info: NonNullable<KapitelManifest["grundsteinInfo"]>;
}) {
  const { t, i18n } = useLingui();
  return (
    <Stapel abstand="4">
      <Text als="p">{markiert(i18n._(info.einleitung))}</Text>
      <Abschnitt titel={t`Try it`}>
        <Ausprobieren chip={chip} />
      </Abschnitt>
      <Abschnitt titel={<Trans>Good to know</Trans>}>
        {info.fakten.map((fakt) => (
          <Text key={fakt.id} als="p">
            {markiert(i18n._(fakt))}
          </Text>
        ))}
      </Abschnitt>
    </Stapel>
  );
}

export function GrundsteinBlatt({
  manifest,
  id,
  offen,
  onSchliessen,
}: {
  /** Das Kapitel, das den Grundstein nennt. */
  manifest?: KapitelManifest;
  /** Je Bildschirm eine eigene. */
  id: string;
  offen: boolean;
  onSchliessen: () => void;
}) {
  const { grundstein, grundsteinInfo } = manifest ?? {};
  if (!grundstein || !grundsteinInfo) return null;
  return (
    <Blatt id={id} offen={offen} titel={grundstein} onSchliessen={onSchliessen}>
      <Info chip={grundstein} info={grundsteinInfo} />
    </Blatt>
  );
}
