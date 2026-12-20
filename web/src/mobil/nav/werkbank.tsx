import { useLingui } from "@lingui/react/macro";
import { Bildschirm } from "../ui/bildschirm";
import { Leerzustand } from "../ui/leerzustand";
import { Navigationsleiste } from "../ui/navigationsleiste";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";

/** Platzhalter bis K3. */
export function Werkbank({
  chip,
  kapitel,
  onZurueck,
}: {
  chip: string;
  /** Kapitel der Platine darunter. */
  kapitel: string | undefined;
  onZurueck: () => void;
}) {
  const { t } = useLingui();
  const nummer = Number(kapitel);
  return (
    <Bildschirm
      schluessel={`werkbank/${chip}`}
      kopf={
        <Navigationsleiste
          titel={chip}
          onZurueck={onZurueck}
          zurueckText={kapitel ? t`Chapter ${nummer}` : undefined}
        />
      }
    >
      <Leerzustand
        symbol={<Symbol name="chip" />}
        satz={t`The workbench for this chip is not built yet.`}
      />
    </Bildschirm>
  );
}
