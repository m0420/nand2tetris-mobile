import type { ReactNode } from "react";
import { signal } from "../../shell/feedback";
import stil from "./segment.module.css";

export type SegmentProps<W extends string> = {
  /** Name der Gruppe für VoiceOver, z. B. „Ansicht“. */
  label: string;
  optionen: readonly { wert: W; inhalt: ReactNode }[];
  wert: W;
  onWahl: (wert: W) => void;
};

// fieldset statt role="group": button-group.scss gestaltet [role="group"].
export function Segment<W extends string>({
  label,
  optionen,
  wert,
  onWahl,
}: SegmentProps<W>) {
  return (
    <fieldset className={stil.segment} aria-label={label} data-leiste>
      {optionen.map((option) => (
        <button
          key={option.wert}
          type="button"
          className={stil.option}
          aria-pressed={option.wert === wert}
          onClick={() => {
            if (option.wert === wert) return;
            signal({ type: "press" });
            onWahl(option.wert);
          }}
        >
          <span className={stil.pille}>{option.inhalt}</span>
        </button>
      ))}
    </fieldset>
  );
}
