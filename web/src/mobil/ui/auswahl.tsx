import stile from "./auswahl.module.css";
import fokus from "./fokus.module.css";

/** Eine Wahl aus vielen, mit dem Rad des Systems. */
export function Auswahl({
  label,
  leer,
  optionen,
  wert,
  onWahl,
  schmal = false,
}: {
  /** Name für VoiceOver. */
  label: string;
  /** Text, solange nichts gewählt ist; fehlt, wenn immer etwas gewählt ist. */
  leer?: string;
  optionen: readonly string[];
  wert: string;
  onWahl: (wert: string) => void;
  /** Kurz, für eine Wahl neben Knöpfen. */
  schmal?: boolean;
}) {
  return (
    <select
      className={[stile.auswahl, fokus.ring, schmal ? stile.schmal : ""].join(
        " ",
      )}
      aria-label={label}
      value={wert}
      onChange={(ereignis) => onWahl(ereignis.target.value)}
    >
      {leer !== undefined && <option value="">{leer}</option>}
      {optionen.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
