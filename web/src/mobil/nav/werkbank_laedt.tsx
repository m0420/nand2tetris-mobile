import { Bildschirm } from "../ui/bildschirm";
import { Laden } from "../ui/laden";
import { Navigationsleiste } from "../ui/navigationsleiste";

/** Titel und Zurück stehen sofort, auch solange die Werkbank geladen wird. */
export function WerkbankLaedt({
  chip,
  onZurueck,
}: {
  chip: string;
  onZurueck: () => void;
}) {
  return (
    <Bildschirm
      schluessel={`werkbank/${chip}`}
      kopf={<Navigationsleiste titel={chip} onZurueck={onZurueck} />}
    >
      <Laden aktiv />
    </Bildschirm>
  );
}
