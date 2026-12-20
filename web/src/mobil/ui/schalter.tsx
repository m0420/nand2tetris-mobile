import { signal } from "../../shell/feedback";
import stil from "./schalter.module.css";

export type SchalterProps = {
  /** Name für VoiceOver; der sichtbare Text steht in der Zeile daneben. */
  label: string;
  an: boolean;
  onWechsel: (an: boolean) => void;
  deaktiviert?: boolean;
};

export function Schalter({ label, an, onWechsel, deaktiviert }: SchalterProps) {
  return (
    <button
      type="button"
      role="switch"
      className={stil.schalter}
      aria-checked={an}
      aria-label={label}
      disabled={deaktiviert}
      onClick={() => {
        signal({ type: "press" });
        onWechsel(!an);
      }}
    >
      <span className={stil.spur}>
        <span className={stil.daumen} />
      </span>
    </button>
  );
}
