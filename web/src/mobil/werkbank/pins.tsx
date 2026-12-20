// Der Reiter „Pins“ (kapitel-1.md 2.5): Jede Änderung wertet sofort aus, es gibt
// keinen Eval-Knopf.
import { useLingui } from "@lingui/react/macro";
import { type ReactNode, useState } from "react";
import { EingangsTaste } from "../ui/eingangs_taste";
import { Knopf } from "../ui/knopf";
import { Pin } from "../ui/pin";
import { Segment } from "../ui/segment";
import { Kopfzeile, Reihe, Stapel } from "../ui/stapel";
import { Text } from "../ui/text";
import { type Format, Zahlenblock } from "../ui/zahlenblock";
import { formatiere, lies } from "./zahlen";

export interface Anschluss {
  name: string;
  breite: number;
  /** Das Bitmuster, ohne Vorzeichen. */
  wert: number;
}

export interface PinsProps {
  eingaenge: Anschluss[];
  ausgaenge: Anschluss[];
  innere: Anschluss[];
  fest: Readonly<Record<string, number>>;
  /** Der Text lässt sich nicht übersetzen: Die Ausgänge sind alt. */
  veraltet?: boolean;
  /** Gilt für alle Busse des Chips. */
  format: Format;
  onFormat: (format: Format) => void;
  /** Stellt einen Bus auf einen Wert. */
  onSetze: (pin: string, wert: number) => void;
  onDruecke: (pin: string) => void;
  onLasseLos: (pin: string) => void;
  onAbbruch: (pin: string) => void;
  onKippe: (pin: string) => void;
  onKippeBit: (pin: string, bit: number) => void;
  onLoesen: () => void;
  /** „Zurücksetzen“ und „Takt“, nur bei getakteten Chips. */
  takt?: ReactNode;
  /** Weitere Abschnitte am Ende: die Bauteile. */
  children?: ReactNode;
}

export function Pins({
  eingaenge,
  ausgaenge,
  innere,
  fest,
  veraltet,
  format,
  onFormat,
  onSetze,
  onDruecke,
  onLasseLos,
  onAbbruch,
  onKippe,
  onKippeBit,
  onLoesen,
  takt,
  children,
}: PinsProps) {
  const { t } = useLingui();
  const [innenOffen, setInnenOffen] = useState(false);
  const [zahlFuer, setZahlFuer] = useState<string>();
  const festgestellt = Object.keys(fest).length;
  const schmal = eingaenge.filter((pin) => pin.breite === 1);
  const mitBussen = [...eingaenge, ...ausgaenge, ...innere].some(
    (pin) => pin.breite > 1,
  );
  const gewaehlt = eingaenge.find((pin) => pin.name === zahlFuer);
  const breite = gewaehlt?.breite ?? 16;
  const zahl = (pin: Anschluss) =>
    pin.breite > 1 ? formatiere(pin.wert, pin.breite, format) : undefined;
  const lesen = (pin: Anschluss) => (
    <Pin
      key={pin.name}
      name={pin.name}
      breite={pin.breite}
      wert={pin.wert}
      text={zahl(pin)}
    />
  );
  return (
    <Stapel abstand="4">
      {(takt || mitBussen) && (
        <Kopfzeile>
          {takt}
          {mitBussen && (
            <Segment
              label={t`Number format`}
              optionen={[
                { wert: "dez", inhalt: t`Dec` },
                { wert: "hex", inhalt: t`Hex` },
                { wert: "bin", inhalt: t`Bin` },
              ]}
              wert={format}
              onWahl={onFormat}
            />
          )}
        </Kopfzeile>
      )}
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
              wert={pin.wert}
              text={zahl(pin)}
              onSchalten={(bit) => onKippeBit(pin.name, bit)}
              onWert={() => setZahlFuer(pin.name)}
            />
          ))}
      </Stapel>
      <Stapel abstand="2">
        <Text art="group" als="h3" farbe="ink-2">{t`Outputs`}</Text>
        {veraltet && (
          <Text als="p" art="footnote" farbe="coral">
            {t`The file has an error. The outputs are from before.`}
          </Text>
        )}
        {ausgaenge.map(lesen)}
      </Stapel>
      <Stapel abstand="2">
        <Reihe>
          <Knopf variante="still" onDruck={() => setInnenOffen(!innenOffen)}>
            {innenOffen ? t`Hide internal wires` : t`Show internal wires`}
          </Knopf>
        </Reihe>
        {innenOffen && innere.map(lesen)}
        {innenOffen && innere.length === 0 && (
          <Text als="p" art="footnote" farbe="ink-2">{t`None`}</Text>
        )}
      </Stapel>
      {children}
      <Zahlenblock
        offen={gewaehlt !== undefined}
        titel={`${gewaehlt?.name ?? ""}[${breite}]`}
        format={format}
        alt={formatiere(gewaehlt?.wert ?? 0, breite, format)}
        lies={(text) => lies(text, breite, format)}
        onFertig={(wert) => {
          if (zahlFuer !== undefined) onSetze(zahlFuer, wert);
          setZahlFuer(undefined);
        }}
        onSchliessen={() => setZahlFuer(undefined)}
      />
    </Stapel>
  );
}
