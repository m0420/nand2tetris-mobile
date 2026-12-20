/** Die Einstellungen im Tab „Ich“. */
import { Trans, useLingui } from "@lingui/react/macro";
import { type ReactNode, useContext, useReducer } from "react";
import { AppContext } from "../../App.context";
import { isEnabled, setEnabled } from "../../shell/feedback";
import type { Theme } from "../../shell/theme_store";
import { anwenden } from "../theme/theme";
import { Abschnitt } from "../ui/abschnitt";
import { Liste, Zeile } from "../ui/liste";
import { Schalter } from "../ui/schalter";
import { Segment } from "../ui/segment";
import { Dateien } from "./dateien";

export interface EinstellungenAnsichtProps {
  theme: Theme;
  onTheme: (theme: Theme) => void;
  haptik: boolean;
  onHaptik: (an: boolean) => void;
  animationen: boolean;
  onAnimationen: (an: boolean) => void;
  /** Die Zeilen zu den Projektdateien. */
  dateien: ReactNode;
  onUeber: () => void;
}

export function EinstellungenAnsicht({
  theme,
  onTheme,
  haptik,
  onHaptik,
  animationen,
  onAnimationen,
  dateien,
  onUeber,
}: EinstellungenAnsichtProps) {
  const { t } = useLingui();
  return (
    <>
      <Abschnitt titel={<Trans>Appearance</Trans>}>
        <Segment
          label={t`Appearance`}
          wert={theme}
          onWahl={onTheme}
          optionen={[
            { wert: "system", inhalt: t`Auto` },
            { wert: "light", inhalt: t`Light` },
            { wert: "dark", inhalt: t`Dark` },
          ]}
        />
      </Abschnitt>
      <Abschnitt titel={<Trans>Feedback</Trans>}>
        <Liste>
          <Zeile
            titel={t`Haptics`}
            ende={
              <Schalter label={t`Haptics`} an={haptik} onWechsel={onHaptik} />
            }
          />
          <Zeile
            titel={t`Animations`}
            ende={
              <Schalter
                label={t`Animations`}
                an={animationen}
                onWechsel={onAnimationen}
              />
            }
          />
        </Liste>
      </Abschnitt>
      <Abschnitt titel={<Trans>Files</Trans>}>{dateien}</Abschnitt>
      <Abschnitt titel={<Trans>App</Trans>}>
        <Liste>
          <Zeile
            titel={t`Language`}
            symbol="globe"
            unter={t`English. More languages will follow.`}
          />
          <Zeile titel={t`About`} symbol="book" onDruck={onUeber} pfeil />
        </Liste>
      </Abschnitt>
    </>
  );
}

export function Einstellungen({ onUeber }: { onUeber: () => void }) {
  const { theme, setTheme } = useContext(AppContext);
  // Haptik und Animationen liegen nur im localStorage.
  const [, zeige] = useReducer((n: number) => n + 1, 0);
  return (
    <EinstellungenAnsicht
      theme={theme}
      onTheme={setTheme}
      haptik={isEnabled("haptics")}
      onHaptik={(an) => {
        setEnabled("haptics", an);
        zeige();
      }}
      animationen={isEnabled("animations")}
      onAnimationen={(an) => {
        setEnabled("animations", an);
        anwenden();
        zeige();
      }}
      dateien={<Dateien />}
      onUeber={onUeber}
    />
  );
}
