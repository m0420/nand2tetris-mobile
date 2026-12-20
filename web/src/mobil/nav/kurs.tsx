import { useLingui } from "@lingui/react/macro";
import { Bildschirm } from "../ui/bildschirm";
import { Leerzustand } from "../ui/leerzustand";
import { Navigationsleiste } from "../ui/navigationsleiste";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";

/** Platzhalter für „Lernen“, bis es Einheiten gibt. */
export function Kurs({ onZurueck }: { onZurueck?: () => void }) {
  const { t } = useLingui();
  return (
    <Bildschirm
      schluessel="kurs"
      kopf={<Navigationsleiste titel={t`Learn`} gross onZurueck={onZurueck} />}
    >
      <Leerzustand
        symbol={<Symbol name="book" />}
        satz={t`The lessons are not here yet.`}
      />
    </Bildschirm>
  );
}
