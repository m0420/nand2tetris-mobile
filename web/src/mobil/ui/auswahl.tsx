import stile from "./auswahl.module.css";
import fokus from "./fokus.module.css";

/** Eine Wahl aus vielen, mit dem Rad des Systems. */
export function Auswahl({
  label,
  leer,
  optionen,
  wert,
  onWahl,
}: {
  /** Name für VoiceOver. */
  label: string;
  /** Text, solange nichts gewählt ist. */
  leer: string;
  optionen: readonly string[];
  wert: string;
  onWahl: (wert: string) => void;
}) {
  return (
    <select
      className={`${stile.auswahl} ${fokus.ring}`}
      aria-label={label}
      value={wert}
      onChange={(ereignis) => onWahl(ereignis.target.value)}
    >
      <option value="">{leer}</option>
      {optionen.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
