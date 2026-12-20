// Die Hack-Tastatur: aktueller Code und Zeichen, dazu das Blatt mit den
// Haltetasten aus K7 (`components/src/chips/keyboard.tsx`).
import { useLingui } from "@lingui/react/macro";
import {
  HackKeys,
  useHackKeys,
} from "@nand2tetris/components/chips/keyboard.js";
import { SheetContext } from "@nand2tetris/components/sheet.js";
import type { Chip } from "@nand2tetris/simulator/chip/chip.js";
import type { KeyboardAdapter } from "@nand2tetris/simulator/cpu/memory.js";
import { useContext, useState } from "react";
import { Karte } from "../../ui/karte";
import { Kennwert } from "../../ui/kennwert";
import { Knopf } from "../../ui/knopf";
import { Stapel } from "../../ui/stapel";
import { Text } from "../../ui/text";
import type { Format } from "../../ui/zahlenblock";
import { formatiere } from "../zahlen";
import { findeGeraete, type Geraet } from "./finden";

const SONDERTASTEN: Record<number, string> = {
  32: "␣",
  128: "↵",
  129: "⌫",
  130: "←",
  131: "↑",
  132: "→",
  133: "↓",
  134: "Home",
  135: "End",
  136: "PgUp",
  137: "PgDn",
  138: "Ins",
  139: "Del",
  140: "Esc",
};

/** Das Zeichen zu einem Tastencode der Hack-Tastatur; leer ohne Taste. */
export function zeichenVon(code: number): string {
  if (code in SONDERTASTEN) return SONDERTASTEN[code] ?? "";
  if (code >= 141 && code <= 152) return `F${code - 140}`;
  if (code > 32 && code <= 126) return String.fromCharCode(code);
  return "";
}

const tastaturen = (chip: Chip | undefined) =>
  chip
    ? findeGeraete(chip).flatMap((g) => (g.art === "tastatur" ? [g.chip] : []))
    : [];

export function TastaturKarte({
  geraet,
  kopie,
  hinweis,
  format,
  onAenderung,
  offenAmAnfang = false,
}: {
  geraet: Extract<Geraet, { art: "tastatur" }>;
  /** Der Chip, den ein laufendes Testskript treibt: Es wartet womöglich auf Tasten. */
  kopie?: Chip;
  /** Was der laufende Test sagt, etwa welche Taste er erwartet. */
  hinweis?: string;
  format: Format;
  onAenderung: () => void;
  /** Für den Katalog. */
  offenAmAnfang?: boolean;
}) {
  const { t } = useLingui();
  const { Sheet } = useContext(SheetContext);
  const [offen, setOffen] = useState(offenAmAnfang);
  // Die Taste gilt für den Chip auf dem Bildschirm und für den im Test.
  const alle = [geraet.chip, ...tastaturen(kopie)];
  const tasten: KeyboardAdapter = {
    getKey: () => geraet.chip.getKey(),
    setKey: (taste) => {
      for (const tastatur of alle) tastatur.setKey(taste);
    },
    clearKey: () => {
      for (const tastatur of alle) tastatur.clearKey();
    },
  };
  const { hold, release } = useHackKeys(tasten, onAenderung);
  const code = geraet.chip.getKey();
  const zeichen = zeichenVon(code);

  return (
    <Karte>
      <Stapel abstand="3">
        <Text art="title-small" als="h3" trennen={false}>
          {geraet.name}
        </Text>
        <Kennwert name={t`Key code`} zeile>
          {formatiere(code, 16, format)}
        </Kennwert>
        <Kennwert name={t`Key`} zeile>
          {zeichen || "–"}
        </Kennwert>
        {hinweis && <Text farbe="ink-2">{hinweis}</Text>}
        <Knopf onDruck={() => setOffen(true)}>{t`Open keyboard`}</Knopf>
      </Stapel>
      {offen && (
        <Sheet
          // biome-ignore lint/plugin: S17: `title` ist die Prop des Sheets, kein Tooltip
          title={t`Hack keyboard`}
          modal={false}
          onClose={() => {
            release();
            setOffen(false);
          }}
        >
          {hinweis && <Text farbe="ink-2">{hinweis}</Text>}
          <HackKeys onHold={hold} onRelease={release} />
        </Sheet>
      )}
    </Karte>
  );
}
