// Die Bauteile des eigenen Chips mit ihren Pins (docs/aufgaben/
// h-hardware-simulator.md, „Bauteile und Innenleben“).

import { isOk, Ok } from "@davidsouther/jiffies/result.ts";
import { useLingui } from "@lingui/react/macro";
import { hasBuiltinChip } from "@nand2tetris/simulator/chip/builtins/index.js";
import type {
  Chip,
  Pins as ChipPins,
} from "@nand2tetris/simulator/chip/chip.js";
import type { Span } from "@nand2tetris/simulator/languages/base.js";
import { HDL } from "@nand2tetris/simulator/languages/hdl.js";
import { useState } from "react";
import { Blatt } from "../ebenen/blatt";
import { Knopf } from "../ui/knopf";
import { Liste, Zeile } from "../ui/liste";
import { Pin } from "../ui/pin";
import { Reihe, Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";
import type { Format } from "../ui/zahlenblock";
import type { Anschluss } from "./pins";
import { formatiere } from "./zahlen";

export interface Bauteil {
  name: string;
  /** Läuft als eingebauter Chip, nicht aus einer eigenen Datei. */
  eingebaut: boolean;
  getaktet: boolean;
  eingaenge: Anschluss[];
  ausgaenge: Anschluss[];
}

const anschluesse = (pins: ChipPins): Anschluss[] =>
  [...pins.entries()].map((pin) => ({
    name: pin.name,
    breite: pin.width,
    wert: pin.busVoltage,
  }));

/**
 * In der Reihenfolge des Texts. `chip.parts` ist nach Datenfluss sortiert; die
 * `id` zählt in der Reihenfolge, in der die Bauteile gebaut wurden.
 */
export const bauteileVon = (chip: Chip): Bauteil[] =>
  [...chip.parts]
    .sort((a, b) => a.id - b.id)
    .map((teil) => ({
      name: teil.name ?? "",
      eingebaut: hasBuiltinChip(teil.name ?? ""),
      getaktet: teil.clocked,
      eingaenge: anschluesse(teil.ins),
      ausgaenge: anschluesse(teil.outs),
    }));

/** Wo das `nummer`-te Bauteil im Text steht. */
export function stelleImText(hdl: string, nummer: number): Span | undefined {
  const gelesen = HDL.parse(hdl);
  if (!isOk(gelesen)) return undefined;
  const { parts } = Ok(gelesen);
  return parts === "BUILTIN" ? undefined : parts[nummer]?.span;
}

export function Bauteile({
  bauteile,
  format,
  onImText,
  onImSchaltplan,
  anfang,
}: {
  bauteile: Bauteil[];
  format: Format;
  /** Fehlt, solange der Text nicht zu den Bauteilen passt. */
  onImText?: (nummer: number) => void;
  onImSchaltplan: (nummer: number) => void;
  /** Für den Katalog: die Liste offen oder das Blatt eines Bauteils. */
  anfang?: "liste" | number;
}) {
  const { t } = useLingui();
  const [offen, setOffen] = useState(anfang !== undefined);
  const [wahl, setWahl] = useState(
    typeof anfang === "number" ? anfang : undefined,
  );
  const teil = wahl === undefined ? undefined : bauteile[wahl];
  const schliesse = () => setWahl(undefined);
  const dann = (tu: (nummer: number) => void) => () => {
    if (wahl === undefined) return;
    schliesse();
    tu(wahl);
  };
  const lesen = (pin: Anschluss) => (
    <Pin
      key={pin.name}
      name={pin.name}
      breite={pin.breite}
      wert={pin.wert}
      text={
        pin.breite > 1 ? formatiere(pin.wert, pin.breite, format) : undefined
      }
    />
  );

  return (
    <Stapel abstand="2">
      <Reihe>
        <Knopf variante="still" onDruck={() => setOffen(!offen)}>
          {offen ? t`Hide parts` : t`Show parts`}
        </Knopf>
      </Reihe>
      {offen && (
        <Liste>
          {bauteile.map((bauteil, i) => (
            <Zeile
              // Zwei gleiche Bauteile unterscheidet nur ihre Stelle.
              key={i}
              titel={bauteil.name}
              unter={bauteil.eingebaut ? t`Built in` : t`Your own`}
              ende={
                bauteil.getaktet ? (
                  <Symbol name="takt" label={t`Clocked`} />
                ) : undefined
              }
              pfeil
              onDruck={() => setWahl(i)}
            />
          ))}
        </Liste>
      )}
      <Blatt
        id="werkbank-bauteil"
        offen={teil !== undefined}
        titel={teil?.name ?? ""}
        onSchliessen={schliesse}
      >
        <Stapel abstand="3">
          <Text art="group" als="h3" farbe="ink-2">{t`Inputs`}</Text>
          {teil?.eingaenge.map(lesen)}
          <Text art="group" als="h3" farbe="ink-2">{t`Outputs`}</Text>
          {teil?.ausgaenge.map(lesen)}
          <Reihe umbruch>
            {onImText && (
              <Knopf onDruck={dann(onImText)}>{t`Show in text`}</Knopf>
            )}
            <Knopf onDruck={dann(onImSchaltplan)}>{t`Show in diagram`}</Knopf>
          </Reihe>
        </Stapel>
      </Blatt>
    </Stapel>
  );
}
