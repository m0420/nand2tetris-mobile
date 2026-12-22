// Das ⋯-Menü der Platine: was das ganze Kapitel betrifft.
import { useLingui } from "@lingui/react/macro";
import { Menue } from "../ui/menue";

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
    <Menue
      id={`platine/${kapitel}/menue`}
      offen={offen}
      titel={t`Chapter ${Number(kapitel)}`}
      onSchliessen={onSchliessen}
      eintraege={[
        {
          titel: t`Test all chips`,
          symbol: "flask",
          onDruck: dann(onAlleTesten),
        },
        { titel: t`Share chapter`, symbol: "share", onDruck: dann(onTeilen) },
      ]}
    />
  );
}
