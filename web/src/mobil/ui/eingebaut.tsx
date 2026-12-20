import stile from "./eingebaut.module.css";
import fokus from "./fokus.module.css";
import { Text } from "./text";

/** Der Grundstein: gestrichelter, schraffierter Baustein neben seinem Satz. */
export function Eingebaut({
  name,
  satz,
  label,
  stempelt = false,
  onDruck,
}: {
  name: string;
  satz: string;
  /** Name für VoiceOver. */
  label: string;
  /** Der Grundstein wird beim ersten Mal aufgestempelt. */
  stempelt?: boolean;
  onDruck: () => void;
}) {
  return (
    <button
      type="button"
      className={`${stile.eingebaut} ${stempelt ? stile.stempelt : ""} ${fokus.ring}`}
      aria-label={label}
      data-animiert={stempelt || undefined}
      onClick={onDruck}
    >
      <span className={stile.spalte}>
        <span className={stile.bild} />
        <span className={stile.name}>
          <Text art="footnote" trennen={false} farbe="ink-2">
            {name}
          </Text>
        </span>
      </span>
      <Text art="footnote" farbe="ink-2">
        {satz}
      </Text>
    </button>
  );
}
