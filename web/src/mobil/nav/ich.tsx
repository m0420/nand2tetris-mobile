import { useLingui } from "@lingui/react/macro";
import { Bildschirm } from "../ui/bildschirm";
import { Liste, Zeile } from "../ui/liste";
import { Navigationsleiste } from "../ui/navigationsleiste";

/** Die Wurzel von „Ich“. Fortschritt und eigene Einstellungen folgen in K5. */
export function Ich({
  onEinstellungen,
  onUeber,
}: {
  onEinstellungen: () => void;
  onUeber: () => void;
}) {
  const { t } = useLingui();
  return (
    <Bildschirm
      schluessel="ich"
      kopf={<Navigationsleiste titel={t`Me`} gross />}
    >
      <Liste>
        <Zeile titel={t`Settings`} onDruck={onEinstellungen} />
        <Zeile titel={t`About`} onDruck={onUeber} />
      </Liste>
    </Bildschirm>
  );
}
