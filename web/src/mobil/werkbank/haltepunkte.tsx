// Haltepunkte eines Chips: eine Liste „Variable = Wert“. Die Variable kommt aus
// einer festen Liste, der Wert aus dem Zahlenblock.
import { useLingui } from "@lingui/react/macro";
import type { Breakpoint } from "@nand2tetris/simulator/test/tst.js";
import { useState } from "react";
import { Blatt } from "../ebenen/blatt";
import { Auswahl } from "../ui/auswahl";
import { Knopf } from "../ui/knopf";
import { Kopfzeile, Reihe, Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";
import { type Format, Zahlenblock } from "../ui/zahlenblock";
import { formatiere, lies } from "./zahlen";

export interface Variable {
  /** Pin, `time` oder der Name eines Speichers. */
  name: string;
  breite: number;
  /** Bei Speichern: So viele Zellen lassen sich wählen. */
  zellen?: number;
}

/** `time` zählt in ganzen Schritten und steht immer dezimal da. */
export const ZEIT: Variable = { name: "time", breite: 15 };

const SPEICHER: Record<string, number> = {
  RAM8: 8,
  RAM64: 64,
  RAM512: 512,
  RAM4K: 4096,
  RAM16K: 16384,
};

/**
 * Die Variablen eines Chips: seine Pins in Dateireihenfolge, `time` und, wo er
 * einen Speicher hat, dessen Zellen.
 */
export function variablenVon(
  chip: string,
  pins: readonly { name: string; breite: number }[],
  /** Ob der gebaute Chip eine Zelle dieses Speichers kennt. */
  hat: (speicher: string) => boolean,
): Variable[] {
  const speicher = [chip, "RAM16K"].find(
    (name) => SPEICHER[name] !== undefined && hat(name),
  );
  return [
    ...pins.map(({ name, breite }) => ({ name, breite })),
    ZEIT,
    ...(speicher
      ? [{ name: speicher, breite: 16, zellen: SPEICHER[speicher] }]
      : []),
  ];
}

/** Zu welcher Variable ein Haltepunkt gehört; `RAM8[3]` gehört zu `RAM8`. */
export const variableVon = (
  { variable }: Breakpoint,
  variablen: readonly Variable[],
): Variable | undefined =>
  variablen.find(({ name }) => name === variable.replace(/\[\d+\]$/, ""));

export interface HaltepunktListeProps {
  liste: readonly Breakpoint[];
  variablen: readonly Variable[];
  format: Format;
  onAendern: (liste: Breakpoint[]) => void;
}

export function HaltepunktListe({
  liste,
  variablen,
  format,
  onAendern,
}: HaltepunktListeProps) {
  const { t } = useLingui();
  const [name, setName] = useState("");
  const [adresse, setAdresse] = useState(0);
  const [eingabe, setEingabe] = useState<"wert" | "adresse">();
  const variable = variablen.find((v) => v.name === name);

  const auswahlName = (v: Variable) => (v.zellen ? `${v.name}[n]` : v.name);
  const zeige = (wert: number, breite: number, v?: Variable) =>
    formatiere(wert, breite, v === ZEIT ? "dez" : format);

  // Der Zahlenblock fragt nach der Adresse oder nach dem Wert.
  const fuerAdresse = eingabe === "adresse";
  const breite = fuerAdresse
    ? Math.log2(variable?.zellen ?? 1)
    : (variable?.breite ?? 16);
  const art: Format = fuerAdresse || variable === ZEIT ? "dez" : format;

  const nimm = (wert: number) => {
    setEingabe(undefined);
    if (!variable) return;
    if (fuerAdresse) {
      setAdresse(wert);
      return;
    }
    const neu = {
      variable: variable.zellen ? `${variable.name}[${adresse}]` : name,
      value: wert,
    };
    if (
      !liste.some((h) => h.variable === neu.variable && h.value === neu.value)
    ) {
      onAendern([...liste, neu]);
    }
    setName("");
    setAdresse(0);
  };

  return (
    <Stapel abstand="3">
      {liste.length === 0 && (
        <Text als="p" farbe="ink-2">
          {t`No breakpoints.`}
        </Text>
      )}
      {liste.map((halt) => {
        const v = variableVon(halt, variablen);
        const text = `${halt.variable} = ${zeige(halt.value, v?.breite ?? 16, v)}`;
        return (
          <Kopfzeile key={text}>
            <Text als="p">{text}</Text>
            <Knopf
              variante="zerstoerend"
              nurSymbol
              symbol={<Symbol name="trash" />}
              label={t`Remove breakpoint ${text}`}
              onDruck={() => onAendern(liste.filter((h) => h !== halt))}
            />
          </Kopfzeile>
        );
      })}
      <Auswahl
        label={t`Variable`}
        leer={t`Add breakpoint`}
        optionen={variablen.map(auswahlName)}
        wert={variable ? auswahlName(variable) : ""}
        onWahl={(gewaehlt) => {
          setAdresse(0);
          setName(
            variablen.find((v) => auswahlName(v) === gewaehlt)?.name ?? "",
          );
        }}
      />
      {variable && (
        <Reihe umbruch>
          {variable.zellen !== undefined && (
            <Knopf onDruck={() => setEingabe("adresse")}>
              {t`Address ${adresse}`}
            </Knopf>
          )}
          <Knopf variante="primaer" onDruck={() => setEingabe("wert")}>
            {t`Enter value`}
          </Knopf>
        </Reihe>
      )}
      <Zahlenblock
        offen={eingabe !== undefined && variable !== undefined}
        titel={fuerAdresse ? t`Address` : name}
        format={art}
        alt={formatiere(fuerAdresse ? adresse : 0, breite, art)}
        lies={(text) => lies(text, breite, art)}
        onFertig={nimm}
        onSchliessen={() => setEingabe(undefined)}
      />
    </Stapel>
  );
}

/** Die Liste als Blatt; der Zahlenblock legt sich darüber. */
export function Haltepunkte({
  offen,
  onSchliessen,
  ...liste
}: HaltepunktListeProps & { offen: boolean; onSchliessen: () => void }) {
  const { t } = useLingui();
  return (
    <Blatt
      id="haltepunkte"
      offen={offen}
      titel={t`Breakpoints`}
      erlaubtDarueber
      onSchliessen={onSchliessen}
    >
      <HaltepunktListe {...liste} />
    </Blatt>
  );
}
