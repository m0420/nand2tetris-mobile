import { useLingui } from "@lingui/react/macro";
import type { ReactNode } from "react";
import { SEITEN_TITEL } from "../kapitel/werkzeuge";
import { Bildschirm } from "../ui/bildschirm";
import { Navigationsleiste } from "../ui/navigationsleiste";

/** Die Hülle um eine alte Werkzeugseite (docs/architektur/framework.md 6.4). */
export function WerkzeugBildschirm({
  id,
  onZurueck,
  children,
}: {
  id: string;
  onZurueck: () => void;
  children: ReactNode;
}) {
  const { i18n } = useLingui();
  return (
    <Bildschirm
      schluessel={`werkzeug/${id}`}
      kopf={
        <Navigationsleiste
          titel={
            Object.hasOwn(SEITEN_TITEL, id) ? i18n._(SEITEN_TITEL[id]) : id
          }
          onZurueck={onZurueck}
        />
      }
      randlos
    >
      {children}
    </Bildschirm>
  );
}
