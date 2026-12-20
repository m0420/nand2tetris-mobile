// Das ⋯-Menü der Platine: was das ganze Kapitel betrifft.
import { useLingui } from "@lingui/react/macro";
import { Blatt } from "../ebenen/blatt";
import { Liste, Zeile } from "../ui/liste";

export function PlatineMenue({
  kapitel,
  offen,
  onSchliessen,
  onAlleTesten,
  onTeilen,
}: {
  /** Zweistellige Kapitelnummer. */
  kapitel: string;
  offen: boolean;
  onSchliessen: () => void;
  onAlleTesten: () => void;
  onTeilen: () => void;
}) {
  const { t } = useLingui();
  const dann = (tu: () => void) => () => {
    onSchliessen();
    tu();
  };
  return (
    <Blatt
      id={`platine/${kapitel}/menue`}
      offen={offen}
      titel={t`Chapter ${Number(kapitel)}`}
      onSchliessen={onSchliessen}
    >
      <Liste>
        <Zeile titel={t`Test all chips`} onDruck={dann(onAlleTesten)} />
        <Zeile titel={t`Share chapter`} onDruck={dann(onTeilen)} />
      </Liste>
    </Blatt>
  );
}
