/** Die Wurzel von „Ich“: Serie, Woche, Abzeichen und Einstellungen. */
import { plural } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import { BADGES } from "@nand2tetris/components/stores/progress.badges.js";
import {
  type Day,
  lastWeek,
  type ProgressData,
  streak,
  thisWeek,
} from "@nand2tetris/components/stores/progress.store.js";
import type { ReactNode } from "react";
import { Abschnitt } from "../ui/abschnitt";
import { Abzeichen } from "../ui/abzeichen";
import { Bildschirm } from "../ui/bildschirm";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { Serienzahl } from "../ui/serie";
import { Raster, Stapel } from "../ui/stapel";
import type { SymbolName } from "../ui/symbol";
import { Text } from "../ui/text";
import { Wochenpunkte } from "../ui/wochenpunkte";
import { useFortschritt } from "../zustand/use_fortschritt";
import { abzeichenTitel } from "./abzeichen_texte";
import { Einstellungen } from "./einstellungen";

/** Das Zeichen im Siegel jedes Abzeichens; die Namen stehen in ui/symbol.tsx. */
const ZEICHEN: Record<string, SymbolName> = {
  "first-green": "seal",
  gates: "chip",
  alu: "tool",
  ram16k: "chip",
  "hack-program": "text",
  cpu: "chip",
  computer: "graph",
  assembler: "tool",
  "vm-1": "book",
  "vm-2": "book",
  "compiler-1": "step",
  "compiler-2": "step",
  os: "person",
  "streak-7": "flame",
};

export function IchAnsicht({
  fortschritt,
  heute,
  einstellungen,
}: {
  fortschritt: ProgressData;
  heute: Day;
  einstellungen: ReactNode;
}) {
  const { t, i18n } = useLingui();
  const { current, best } = streak(fortschritt, heute);
  const woche = lastWeek(fortschritt, heute);
  // Ohne laufende Serie zeigt die große Zahl die beste, nie einen Verlust.
  const ruht = current === 0 && best > 0;
  const zahl = ruht ? best : current;
  const tage = plural(zahl, { one: "day in a row", other: "days in a row" });
  const laeufe = plural(woche.testRuns, {
    one: "# test run",
    other: "# test runs",
  });
  const gruen = plural(woche.newGreenFiles, {
    one: "# new file green",
    other: "# new files green",
  });
  const wochentag = (day: Day, weekday: "short" | "long") =>
    new Date(`${day}T00:00`).toLocaleDateString(i18n.locales ?? i18n.locale, {
      weekday,
    });

  return (
    <Bildschirm
      schluessel="ich"
      kopf={<Navigationsleiste titel={t`Me`} gross />}
    >
      <Stapel abstand="6">
        <Stapel>
          <Stapel abstand="1">
            <Serienzahl zahl={zahl} satz={ruht ? t`your best streak` : tage} />
            {!ruht && best > 0 && (
              <Text als="p" art="footnote" farbe="ink-2">
                <Trans>Best: {best}</Trans>
              </Text>
            )}
            {ruht && (
              <Text als="p" art="footnote" farbe="ink-2">
                <Trans>A new streak starts with your next test run.</Trans>
              </Text>
            )}
          </Stapel>
          <Wochenpunkte
            label={t`This week`}
            tage={thisWeek(fortschritt, heute).map(({ day, practiced }) => {
              const tag = wochentag(day, "long");
              return {
                kurz: wochentag(day, "short"),
                label: practiced
                  ? t`${tag}, practiced`
                  : t`${tag}, not practiced`,
                geuebt: practiced,
                heute: day === heute,
              };
            })}
          />
          {woche.testRuns > 0 && (
            <Text als="p" art="footnote" farbe="ink-2">
              <Trans>
                Last week: {laeufe}, {gruen}.
              </Trans>
            </Text>
          )}
        </Stapel>
        <Abschnitt titel={<Trans>Badges</Trans>}>
          <Raster spalten={3} abstand="2" beiAx={1}>
            {BADGES.map(({ id }) => {
              const title = abzeichenTitel(id);
              const verliehen = Boolean(fortschritt.badges[id]);
              return (
                <Abzeichen
                  key={id}
                  titel={title}
                  verliehen={verliehen}
                  symbol={ZEICHEN[id]}
                  label={
                    verliehen
                      ? t`${title}, earned`
                      : t`${title}, not yet earned`
                  }
                />
              );
            })}
          </Raster>
        </Abschnitt>
        {einstellungen}
      </Stapel>
    </Bildschirm>
  );
}

export function Ich({ onUeber }: { onUeber: () => void }) {
  const { fortschritt, heute } = useFortschritt();
  return (
    <IchAnsicht
      fortschritt={fortschritt}
      heute={heute}
      einstellungen={<Einstellungen onUeber={onUeber} />}
    />
  );
}
