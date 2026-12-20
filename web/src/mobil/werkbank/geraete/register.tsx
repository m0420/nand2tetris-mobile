// Ein Register als Wertkarte: Antippen öffnet den Zahlenblock und setzt den
// Wert, wie im Original (Abschnitt „Geräte“ im Plan H).
import { useLingui } from "@lingui/react/macro";
import { Karte } from "../../ui/karte";
import { Wertknopf } from "../../ui/wertknopf";
import type { Format } from "../../ui/zahlenblock";
import { formatiere } from "../zahlen";
import type { Geraet } from "./finden";

export type Zahl = {
  titel: string;
  breite: number;
  alt: number;
  setze: (wert: number) => void;
};

export function RegisterKarte({
  geraet,
  format,
  onZahl,
}: {
  geraet: Extract<Geraet, { art: "register" }>;
  format: Format;
  onZahl: (zahl: Zahl) => void;
}) {
  const { t } = useLingui();
  const { name, setze } = geraet;
  const wert = geraet.lies();
  const text = formatiere(wert, 16, format);
  return (
    <Karte>
      <Wertknopf
        name={name}
        wert={text}
        label={t`${name}, value ${text}. Set value`}
        onDruck={() =>
          onZahl({ titel: `${name}[16]`, breite: 16, alt: wert, setze })
        }
      />
    </Karte>
  );
}
