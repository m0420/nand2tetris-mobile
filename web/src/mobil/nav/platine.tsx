import { useLingui } from "@lingui/react/macro";
import { KAPITEL_MANIFESTE } from "../kapitel";
import { Abschnitt } from "../ui/abschnitt";
import { Bildschirm } from "../ui/bildschirm";
import { Leerzustand } from "../ui/leerzustand";
import { Liste, Zeile } from "../ui/liste";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";

/** Die Chips eines Kapitels. Ihr Stand und die Weiter-Karte folgen in K5. */
export function Platine({
  kapitel,
  onChip,
  onZurueck,
}: {
  /** Zweistellige Kapitelnummer. */
  kapitel: string;
  onChip: (chip: string) => void;
  onZurueck: () => void;
}) {
  const { t, i18n } = useLingui();
  const nummer = Number(kapitel);
  const manifest = KAPITEL_MANIFESTE.find((k) => k.nummer === nummer);
  return (
    <Bildschirm
      schluessel={`platine/${kapitel}`}
      kopf={
        <Navigationsleiste
          titel={t`Chapter ${nummer}`}
          gross
          onZurueck={onZurueck}
          zurueckText={t`Blueprint`}
        />
      }
    >
      <Stapel abstand="5">
        {manifest && <Text farbe="ink-2">{i18n._(manifest.titel)}</Text>}
        {manifest?.grundstein && (
          <Liste>
            <Zeile titel={manifest.grundstein} unter={t`Built in`} />
          </Liste>
        )}
        {manifest?.gruppen.map(({ titel, chips }) => (
          <Abschnitt key={chips[0]} titel={i18n._(titel)}>
            <Liste>
              {chips.map((chip) => (
                <Zeile key={chip} titel={chip} onDruck={() => onChip(chip)} />
              ))}
            </Liste>
          </Abschnitt>
        ))}
        {!manifest?.gruppen.length && (
          <Leerzustand
            symbol={<Symbol name="tool" />}
            satz={t`This chapter has no board yet.`}
          />
        )}
      </Stapel>
    </Bildschirm>
  );
}
