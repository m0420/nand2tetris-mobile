import { signal } from "../../shell/feedback";
import fokus from "./fokus.module.css";
import { Text } from "./text";
import stile from "./wertknopf.module.css";

/** Ein Wert, den man antippt, um ihn zu setzen: Name links, Ziffern rechts. */
export function Wertknopf({
  name,
  wert,
  label,
  onDruck,
}: {
  name: string;
  wert: string;
  /** Für VoiceOver, mit dem Wert. */
  label: string;
  onDruck: () => void;
}) {
  return (
    <button
      type="button"
      className={`${stile.wert} ${fokus.ring}`}
      aria-label={label}
      onClick={() => {
        signal({ type: "press" });
        onDruck();
      }}
    >
      <Text art="title-small" trennen={false}>
        {name}
      </Text>
      <span className={stile.zahl}>{wert}</span>
    </button>
  );
}
