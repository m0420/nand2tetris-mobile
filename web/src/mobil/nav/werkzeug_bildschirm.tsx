import type { MessageDescriptor } from "@lingui/core";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react/macro";
import type { ReactNode } from "react";
import { Bildschirm } from "../ui/bildschirm";
import { Navigationsleiste } from "../ui/navigationsleiste";

const TITEL: Record<string, MessageDescriptor> = {
  chip: msg`Hardware Simulator`,
  cpu: msg`CPU Emulator`,
  asm: msg`Assembler`,
  vm: msg`VM Emulator`,
  compiler: msg`Jack Compiler`,
  bitmap: msg`Bitmap Editor`,
  util: msg`Converter`,
  about: msg`About`,
};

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
          titel={Object.hasOwn(TITEL, id) ? i18n._(TITEL[id]) : id}
          onZurueck={onZurueck}
        />
      }
      randlos
    >
      {children}
    </Bildschirm>
  );
}
