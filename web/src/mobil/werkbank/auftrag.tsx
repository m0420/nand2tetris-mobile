// Der Auftrag (kapitel-1.md 2.7): Spezifikation, Anschlüsse und
// Wahrheitstabelle aus `projects/`. Lernschutz: nie etwas aus einer Lösung.

import { isOk, Ok } from "@davidsouther/jiffies/result.ts";
import { useLingui } from "@lingui/react/macro";
import { CHIPS } from "@nand2tetris/projects/project_01/index.js";
import { HDL } from "@nand2tetris/simulator/languages/hdl.js";
import { useEffect, useMemo, useState } from "react";
import { KAPITEL_MANIFESTE } from "../kapitel";
import { Karte } from "../ui/karte";
import { Leerzustand } from "../ui/leerzustand";
import { markiert } from "../ui/markiert";
import { Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";
import { Wahrheitstabelle } from "../ui/wahrheitstabelle";
import { useBildschirmZustand } from "../zustand/bildschirm_zustand";
import { bewerte } from "./testlauf";

const DATEIEN: Record<string, string> = CHIPS;

/** Die leere Vorlage eines Chips aus dem Kurs. */
export const vorlage = (chip: string): string | undefined =>
  DATEIEN[`${chip}.hdl`];

/** Der Kopfkommentar, ohne die Zeilen zum Urheberrecht darüber. */
export function spezifikation(text: string): string {
  const kommentar = text.match(/\/\*\*([\s\S]*?)\*\//)?.[1] ?? "";
  return kommentar.replace(/^[ \t]*\* ?/gm, "").trim();
}

/** „IN a[16], sel“ und „OUT out[16]“. */
export function anschluesse(text: string): [string, string] | undefined {
  const geparst = HDL.parse(text);
  if (!isOk(geparst)) return undefined;
  const { ins, outs } = Ok(geparst);
  const liste = (pins: typeof ins) =>
    pins
      .map(({ pin, width }) => (width > 1 ? `${pin}[${width}]` : `${pin}`))
      .join(", ");
  return [`IN ${liste(ins)}`, `OUT ${liste(outs)}`];
}

export function Auftrag({
  chip,
  kapitel,
  onZeile,
}: {
  chip: string;
  kapitel: number;
  /** In der Grafik stellt eine Zeile die Eingänge fest. */
  onZeile?: (zeile: number) => void;
}) {
  const { t, i18n } = useLingui();
  const text = vorlage(chip);
  // Die Tabelle schreibt sich nur beim ersten Mal ein.
  const [gesehen, setGesehen] = useBildschirmZustand(
    `werkbank/${chip}/tabelle`,
    false,
  );
  const [schreibt] = useState(!gesehen);
  useEffect(() => setGesehen(true), [setGesehen]);
  // Beides liest ein Parser; die Werkbank rendert bei jeder Eingabe.
  const [tabelle, pins] = useMemo(() => {
    const vergleich = DATEIEN[`${chip}.cmp`] ?? "";
    return [
      bewerte(vergleich, vergleich),
      text === undefined ? undefined : anschluesse(text),
    ];
  }, [chip, text]);

  if (!text) {
    return (
      <Leerzustand
        symbol={<Symbol name="book" />}
        satz={markiert(t`There is no task for this *chip*.`)}
      />
    );
  }
  // Der Text des Kapitels ist übersetzbar; der Kopfkommentar der Vorlage nicht.
  const auftrag = KAPITEL_MANIFESTE.find((k) => k.nummer === kapitel)?.auftrag[
    chip
  ];
  const [eingaenge, ausgaenge] = pins ?? ["", ""];
  const istEingang = (name: string) =>
    new RegExp(`\\b${name}\\b`).test(eingaenge);
  return (
    <Stapel abstand="4">
      <Text als="p" art="reading">
        {auftrag ? markiert(i18n._(auftrag)) : spezifikation(text)}
      </Text>
      <Stapel abstand="1">
        <Text als="p" trennen={false}>
          {markiert(`\`${eingaenge}\``)}
        </Text>
        <Text als="p" trennen={false}>
          {markiert(`\`${ausgaenge}\``)}
        </Text>
      </Stapel>
      {tabelle && (
        <Wahrheitstabelle
          name={t`Truth table`}
          schreibt={schreibt}
          spalten={tabelle.spalten.map((name) => ({
            titel: name,
            rolle: istEingang(name) ? "ein" : "soll",
          }))}
          zeilen={tabelle.soll.map((werte) => ({ werte }))}
          onZeile={
            onZeile && {
              beschreibung: (i) => {
                const nummer = i + 1;
                return t`Latch the inputs of row ${nummer}`;
              },
              tu: onZeile,
            }
          }
        />
      )}
      <Karte art="still">
        <Text als="p" farbe="ink-2">{t`No video yet`}</Text>
      </Karte>
      <Text als="p" art="footnote" farbe="ink-2">
        {t`Book, chapter ${kapitel}`}
      </Text>
    </Stapel>
  );
}
