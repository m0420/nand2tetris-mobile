// Ein eingebauter Chip zum Ausprobieren: Eingänge setzen, Ausgänge sehen. Sein
// Inneres bleibt verborgen (Lernschutz).

import { isOk, Ok } from "@davidsouther/jiffies/result.ts";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import type { Chip } from "@nand2tetris/simulator/chip/chip.js";
import { useEffect, useReducer, useState } from "react";
import { Laden } from "../ui/laden";
import { markiert } from "../ui/markiert";
import { Pin } from "../ui/pin";
import { Stapel } from "../ui/stapel";
import { Tabelle } from "../ui/tabelle";
import { Text } from "../ui/text";

export interface Leitung {
  name: string;
  breite: number;
  wert: number;
}

export interface Belegung {
  eingaenge: Leitung[];
  ausgaenge: Leitung[];
  /** Nur bei Chips aus einzelnen Bits mit höchstens drei Eingängen. */
  tabelle?: number[][];
}

export function AusprobierAnsicht({
  eingaenge,
  ausgaenge,
  tabelle,
  onSchalten,
}: Belegung & { onSchalten: (name: string, bit: number) => void }) {
  const namen = [...eingaenge, ...ausgaenge].map((l) => l.name);
  // Die Zeile der Tabelle, die der Belegung entspricht.
  const zeile = eingaenge.reduce((n, { wert }) => n * 2 + (wert & 1), 0);
  return (
    <Stapel abstand="4">
      <Text als="h3" art="group" farbe="ink-2">
        <Trans>Inputs</Trans>
      </Text>
      {eingaenge.map(({ name, breite, wert }) => (
        <Pin
          key={name}
          name={name}
          breite={breite}
          wert={wert}
          onSchalten={(bit) => onSchalten(name, bit)}
        />
      ))}
      <Text als="h3" art="group" farbe="ink-2">
        <Trans>Outputs</Trans>
      </Text>
      {ausgaenge.map(({ name, breite, wert }) => (
        <Pin key={name} name={name} breite={breite} wert={wert} />
      ))}
      {tabelle && (
        <Tabelle
          label={t`Truth table`}
          kopf={namen}
          zeilen={tabelle}
          markiert={zeile}
        />
      )}
    </Stapel>
  );
}

const leitungen = (pins: Chip["ins"]): Leitung[] =>
  [...pins.entries()].map(({ name, width, busVoltage }) => ({
    name,
    breite: width,
    wert: busVoltage,
  }));

/** Alle Belegungen eines kleinen Chips aus einzelnen Bits. */
function wahrheitstabelle(chip: Chip): number[][] | undefined {
  const ein = [...chip.ins.entries()];
  const alle = [...ein, ...chip.outs.entries()];
  if (ein.length > 3 || alle.some((pin) => pin.width > 1)) return undefined;
  const zeilen = Array.from({ length: 2 ** ein.length }, (_, n) => {
    ein.forEach((pin, i) => {
      pin.busVoltage = (n >> (ein.length - 1 - i)) & 1;
    });
    chip.eval();
    return alle.map((pin) => pin.busVoltage);
  });
  for (const pin of ein) pin.busVoltage = 0;
  chip.eval();
  return zeilen;
}

export function Ausprobieren({ chip: name }: { chip: string }) {
  const [geladen, setGeladen] = useState<{
    chip: Chip;
    tabelle?: number[][];
  }>();
  const [fehlt, setFehlt] = useState(false);
  // Der Chip ändert seine Pins selbst.
  const [, zeige] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    let aktuell = true;
    // Erst bei Bedarf: Der Simulator gehört nicht in den Start der App.
    import("@nand2tetris/simulator/chip/builtins/index.js")
      .then(({ getBuiltinChip }) => getBuiltinChip(name))
      .then((ergebnis) => {
        if (!aktuell) return;
        if (!isOk(ergebnis)) return setFehlt(true);
        const chip = Ok(ergebnis);
        setGeladen({ chip, tabelle: wahrheitstabelle(chip) });
      })
      .catch((fehler) => {
        console.error("Could not load the built-in chip", fehler);
        if (aktuell) setFehlt(true);
      });
    return () => {
      aktuell = false;
    };
  }, [name]);

  if (fehlt) {
    return (
      <Text als="p" farbe="ink-2">
        {markiert(t`This *chip* could not be loaded.`)}
      </Text>
    );
  }
  if (!geladen) return <Laden aktiv />;
  const { chip, tabelle } = geladen;
  return (
    <AusprobierAnsicht
      eingaenge={leitungen(chip.ins)}
      ausgaenge={leitungen(chip.outs)}
      tabelle={tabelle}
      onSchalten={(pin, bit) => {
        const ein = chip.ins.get(pin);
        if (!ein) return;
        ein.busVoltage ^= 1 << bit;
        chip.eval();
        zeige();
      }}
    />
  );
}
