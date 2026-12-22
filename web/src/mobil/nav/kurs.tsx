import { useLingui } from "@lingui/react/macro";
import type { ProgressData } from "@nand2tetris/components/stores/progress.store.js";
import { EINHEITEN, type Einheit } from "../lektionen/verzeichnis";
import { Abschnitt } from "../ui/abschnitt";
import { Bildschirm } from "../ui/bildschirm";
import { Liste, Zeile } from "../ui/liste";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { useFortschritt } from "../zustand/use_fortschritt";

interface KursProps {
  onEinheit: (nummer: string) => void;
  /** Fehlt an der Wurzel des Tabs. */
  onZurueck?: () => void;
}

/** Die Einheiten nach Kapiteln, erledigte mit Haken. */
export function KursAnsicht({
  erledigt,
  onEinheit,
  onZurueck,
}: KursProps & { erledigt: ProgressData["lessons"] }) {
  const { t, i18n } = useLingui();
  const kapitel = [...new Set(EINHEITEN.map((einheit) => einheit.kapitel))];
  const zeile = ({ nummer, titel }: Einheit) => (
    <Zeile
      key={nummer}
      titel={`${nummer} ${i18n._(titel)}`}
      ende={
        erledigt?.[nummer] ? <Symbol name="check" label={t`Done`} /> : undefined
      }
      pfeil
      onDruck={() => onEinheit(nummer)}
    />
  );
  return (
    <Bildschirm
      schluessel="kurs"
      kopf={<Navigationsleiste titel={t`Learn`} gross onZurueck={onZurueck} />}
    >
      <Stapel abstand="4">
        {kapitel.map((nummer) => (
          <Abschnitt key={nummer} titel={t`Chapter ${nummer}`}>
            <Liste>
              {EINHEITEN.filter((e) => e.kapitel === nummer).map(zeile)}
            </Liste>
          </Abschnitt>
        ))}
      </Stapel>
    </Bildschirm>
  );
}

export function Kurs(props: KursProps) {
  const { fortschritt } = useFortschritt();
  return <KursAnsicht erledigt={fortschritt.lessons} {...props} />;
}
