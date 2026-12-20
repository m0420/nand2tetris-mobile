import { useLingui } from "@lingui/react/macro";
import { KAPITEL_MANIFESTE } from "../kapitel";
import { Bildschirm } from "../ui/bildschirm";
import { Liste, Zeile } from "../ui/liste";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { kapitelVon } from "./rueckkehr";

/** Die Wurzel von „Bauen“: alle Kapitel. Inhalt und Fortschritt folgen in K5. */
export function Bauplan({
  onKapitel,
}: {
  onKapitel: (kapitel: string) => void;
}) {
  const { t, i18n } = useLingui();
  return (
    <Bildschirm
      schluessel="bauplan"
      kopf={<Navigationsleiste titel={t`Blueprint`} gross />}
    >
      <Liste>
        <Zeile titel="Nand" unter={t`Built in`} />
        {KAPITEL_MANIFESTE.map(({ nummer, titel }) => (
          <Zeile
            key={nummer}
            titel={t`Chapter ${nummer}`}
            unter={i18n._(titel)}
            onDruck={() => onKapitel(kapitelVon(String(nummer)))}
          />
        ))}
      </Liste>
    </Bildschirm>
  );
}
