// Die Takt-Taste getakteter Chips: ein Tipp ist eine Flanke, erst tick, dann
// tock. Phase und Zeit stehen auf der Taste.
import { useLingui } from "@lingui/react/macro";
import { Knopf } from "../ui/knopf";
import { Reihe } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";

interface TasteProps {
  /** Die Zeit der Uhr; „3+“ heißt nach tick, vor tock. */
  zeit: string;
  onTakt: () => void;
  deaktiviert?: boolean;
}

export function TaktTaste({ zeit, onTakt, deaktiviert }: TasteProps) {
  const { t } = useLingui();
  const welle = zeit.endsWith("+") ? "▁▔" : "▔▁";
  return (
    <Knopf
      haptik="key"
      label={t`Clock, time ${zeit}`}
      deaktiviert={deaktiviert}
      onDruck={onTakt}
    >
      {t`Clock`}
      <span aria-hidden="true">{welle}</span>
      <span>{zeit}</span>
    </Knopf>
  );
}

/** „Zurücksetzen“ und „Takt“ nebeneinander. */
export function Takt({
  onZuruecksetzen,
  ...taste
}: TasteProps & { onZuruecksetzen: () => void }) {
  const { t } = useLingui();
  return (
    <Reihe umbruch>
      <Knopf
        symbol={<Symbol name="restart" />}
        deaktiviert={taste.deaktiviert}
        onDruck={onZuruecksetzen}
      >
        {t`Reset`}
      </Knopf>
      <TaktTaste {...taste} />
    </Reihe>
  );
}
