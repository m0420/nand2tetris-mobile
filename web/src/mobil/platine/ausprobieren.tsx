// Ein eingebauter Chip zum Ausprobieren: Eingänge setzen, Ausgänge sehen. Sein
// Inneres bleibt verborgen (Lernschutz).

import { isOk, Ok } from "@davidsouther/jiffies/result.ts";
import { t } from "@lingui/core/macro";
import type { Chip } from "@nand2tetris/simulator/chip/chip.js";
import { useEffect, useReducer, useState } from "react";
import { Laden } from "../ui/laden";
import { markiert } from "../ui/markiert";
import { Spickzettel } from "../ui/spickzettel";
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

/**
 * Der Spickzettel eines Chips aus einzelnen Bits: Symbol, Taster und Tabelle.
 * Die Taster stehen im Symbol, nicht daneben.
 */
export function AusprobierAnsicht({
  name,
  eingaenge,
  ausgaenge,
  tabelle,
  onKippe,
  onZeile,
  onTakt,
}: Belegung & {
  name: string;
  onKippe: (eingang: string) => void;
  onZeile: (zeile: number) => void;
  onTakt?: () => void;
}) {
  // Die Zeile der Tabelle, die der Belegung entspricht.
  const zeile = eingaenge.reduce((n, { wert }) => n * 2 + (wert & 1), 0);
  return (
    <Spickzettel
      name={name}
      eingaenge={eingaenge}
      ausgaenge={ausgaenge}
      tabelle={tabelle}
      zeile={zeile}
      onKippe={onKippe}
      onZeile={onZeile}
      onTakt={onTakt}
    />
  );
}

const leitungen = (pins: Chip["ins"]): Leitung[] =>
  [...pins.entries()].map(({ name, width, busVoltage }) => ({
    name,
    breite: width,
    wert: busVoltage,
  }));

/**
 * Alle Belegungen eines kleinen Chips aus einzelnen Bits. Ein Chip mit Takt hat
 * keine: Sein Ausgang hängt vom Takt davor ab, nicht nur von den Eingängen.
 */
function wahrheitstabelle(chip: Chip): number[][] | undefined {
  const ein = [...chip.ins.entries()];
  const alle = [...ein, ...chip.outs.entries()];
  if (chip.clocked || ein.length > 3 || alle.some((pin) => pin.width > 1)) {
    return undefined;
  }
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
  const setze = (pin: string, wert: number) => {
    const ein = chip.ins.get(pin);
    if (ein) ein.busVoltage = wert;
  };
  return (
    <AusprobierAnsicht
      name={name}
      eingaenge={leitungen(chip.ins)}
      ausgaenge={leitungen(chip.outs)}
      tabelle={tabelle}
      onKippe={(pin) => {
        setze(pin, (chip.ins.get(pin)?.busVoltage ?? 0) ^ 1);
        chip.eval();
        zeige();
      }}
      onZeile={(zeile) => {
        const belegung = tabelle?.[zeile] ?? [];
        for (const [i, pin] of [...chip.ins.entries()].entries()) {
          setze(pin.name, belegung[i] ?? 0);
        }
        chip.eval();
        zeige();
      }}
      onTakt={
        chip.clocked
          ? () => {
              chip.tick();
              chip.tock();
              zeige();
            }
          : undefined
      }
    />
  );
}
