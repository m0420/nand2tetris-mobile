// Fokus-Modus (kapitel-1.md 2.6): nur das Werk und eine schwebende Kapsel.
import { useLingui } from "@lingui/react/macro";
import { BildschirmFokus } from "../ui/bildschirm_fokus";
import type { Befund } from "./befund";

export function Fokus({
  befund,
  onTesten,
  onEnde,
  onBlatt,
  ueberBlatt,
}: {
  befund: Befund;
  onTesten: () => void;
  onEnde: () => void;
  onBlatt: () => void;
  ueberBlatt: boolean;
}) {
  const { t } = useLingui();
  return (
    <BildschirmFokus
      befund={
        befund.art === "bereit" && befund.ton === "ruhig"
          ? undefined
          : { text: befund.text, ton: befund.ton, onDruck: onBlatt }
      }
      testen={{ label: t`Test`, onDruck: onTesten }}
      beenden={{ label: t`Leave focus mode`, onDruck: onEnde }}
      blatt={onBlatt}
      ueberBlatt={ueberBlatt}
    />
  );
}
