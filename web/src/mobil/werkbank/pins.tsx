// Der Reiter „Pins“ (kapitel-1.md 2.5): Jede Änderung wertet sofort aus, es gibt
// keinen Eval-Knopf.
import { useLingui } from "@lingui/react/macro";
import { useState } from "react";
import { EingangsTaste } from "../ui/eingangs_taste";
import { Knopf } from "../ui/knopf";
import { Pin } from "../ui/pin";
import { Kopfzeile, Reihe, Stapel } from "../ui/stapel";
import { Text } from "../ui/text";

export interface Anschluss {
  name: string;
  breite: number;
  wert: number;
}

export interface PinsProps {
  eingaenge: Anschluss[];
  ausgaenge: Anschluss[];
  innere: Anschluss[];
  fest: Readonly<Record<string, number>>;
  /** Der Text lässt sich nicht übersetzen: Die Ausgänge sind alt. */
  veraltet?: boolean;
  onDruecke: (pin: string) => void;
  onLasseLos: (pin: string) => void;
  onAbbruch: (pin: string) => void;
  onKippe: (pin: string) => void;
  onKippeBit: (pin: string, bit: number) => void;
  onLoesen: () => void;
}

/** 16-Bit-Werte liest man als Zahl mit Vorzeichen, schmale Busse ohne. */
const dezimal = ({ wert, breite }: Anschluss) =>
  breite === 16 && wert > 0x7fff ? wert - 0x10000 : wert;

export function Pins({
  eingaenge,
  ausgaenge,
  innere,
  fest,
  veraltet,
  onDruecke,
  onLasseLos,
  onAbbruch,
  onKippe,
  onKippeBit,
  onLoesen,
}: PinsProps) {
  const { t } = useLingui();
  const [innenOffen, setInnenOffen] = useState(false);
  const festgestellt = Object.keys(fest).length;
  const schmal = eingaenge.filter((pin) => pin.breite === 1);
  const lesen = (pin: Anschluss) => (
    <Pin
      key={pin.name}
      name={pin.name}
      breite={pin.breite}
      wert={dezimal(pin)}
    />
  );
  return (
    <Stapel abstand="4">
      {/* Ein Taster darf unter dem Daumen nicht wegrücken, wenn er
          feststellt: Der zweite Tipp träfe sonst „Lösen“. */}
      <Kopfzeile>
        <Text art="group" als="h3" farbe="ink-2">{t`Inputs`}</Text>
        {festgestellt > 0 && (
          <Knopf variante="still" onDruck={onLoesen}>
            {t`↺ Release inputs ${festgestellt}`}
          </Knopf>
        )}
      </Kopfzeile>
      {schmal.length > 0 && (
        <Reihe umbruch abstand="4">
          {schmal.map(({ name, wert }) => (
            <EingangsTaste
              key={name}
              name={name}
              wert={wert}
              fest={name in fest}
              onDruecke={() => onDruecke(name)}
              onLasseLos={() => onLasseLos(name)}
              onAbbruch={() => onAbbruch(name)}
              onKippe={() => onKippe(name)}
            />
          ))}
        </Reihe>
      )}
      {eingaenge
        .filter((pin) => pin.breite > 1)
        .map((pin) => (
          <Pin
            key={pin.name}
            name={pin.name}
            breite={pin.breite}
            wert={dezimal(pin)}
            onSchalten={(bit) => onKippeBit(pin.name, bit)}
          />
        ))}
      <Stapel abstand="2">
        <Text art="group" als="h3" farbe="ink-2">{t`Outputs`}</Text>
        {veraltet && (
          <Text als="p" art="footnote" farbe="coral">
            {t`The file has an error. The outputs are from before.`}
          </Text>
        )}
        {ausgaenge.map(lesen)}
      </Stapel>
      {innere.length > 0 && (
        <Stapel abstand="2">
          <Reihe>
            <Knopf variante="still" onDruck={() => setInnenOffen(!innenOffen)}>
              {innenOffen ? t`Hide internal wires` : t`Show internal wires`}
            </Knopf>
          </Reihe>
          {innenOffen && innere.map(lesen)}
        </Stapel>
      )}
    </Stapel>
  );
}
