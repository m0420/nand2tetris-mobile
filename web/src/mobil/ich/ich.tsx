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
import { Karte } from "../ui/karte";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { Raster, Stapel } from "../ui/stapel";
import { Text } from "../ui/text";
import { Wochenpunkte } from "../ui/wochenpunkte";
import { useFortschritt } from "../zustand/use_fortschritt";
import { Einstellungen } from "./einstellungen";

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
  const tage = plural(zahl, { one: "# day", other: "# days" });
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
      <Stapel abstand="5">
        <Stapel>
          <Karte>
            <Stapel abstand="1" ausrichtung="mitte">
              <Text als="p" art="title-large">
                {tage}
              </Text>
              <Text als="p" farbe="ink-2">
                {ruht ? t`your best streak` : t`in a row`}
              </Text>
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
          </Karte>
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
            {BADGES.map(({ id, title }) => {
              const verliehen = Boolean(fortschritt.badges[id]);
              return (
                <Abzeichen
                  key={id}
                  titel={title}
                  verliehen={verliehen}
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
