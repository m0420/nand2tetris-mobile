// Langer Druck auf einen Baustein: Stand, Testläufe, erstes Grün, „Open“.
import { Trans, useLingui } from "@lingui/react/macro";
import type { Day } from "@nand2tetris/components/stores/progress.store.js";
import { type BausteinZustand, zustandsText } from "../ui/baustein";
import { Knopf } from "../ui/knopf";
import { Liste, Zeile } from "../ui/liste";
import { markiert } from "../ui/markiert";
import { Stapel } from "../ui/stapel";
import { Text } from "../ui/text";

export function Vorschau({
  auftrag,
  zustand,
  laeufe,
  erstesGruen,
  onOeffnen,
}: {
  /** Was der Chip tun soll, nie wie. */
  auftrag?: string;
  zustand: BausteinZustand;
  laeufe: number;
  erstesGruen?: Day;
  onOeffnen: () => void;
}) {
  const { t, i18n } = useLingui();
  const datum = erstesGruen
    ? new Date(`${erstesGruen}T00:00`).toLocaleDateString(
        i18n.locales ?? i18n.locale,
      )
    : t`not yet`;
  return (
    <Stapel abstand="4">
      {auftrag && <Text als="p">{markiert(auftrag)}</Text>}
      <Liste>
        <Zeile titel={t`State`} ende={<Text>{zustandsText(zustand)}</Text>} />
        <Zeile titel={t`Test runs`} ende={<Text>{laeufe}</Text>} />
        <Zeile titel={t`First green`} ende={<Text>{datum}</Text>} />
      </Liste>
      <Knopf variante="primaer" onDruck={onOeffnen}>
        <Trans>Open</Trans>
      </Knopf>
    </Stapel>
  );
}
