import { Text } from "./text";
import stile from "./wochenpunkte.module.css";

export interface Wochentag {
  /** Sichtbar, etwa „Mo“. */
  kurz: string;
  /** Für VoiceOver: Tag und ob geübt wurde. */
  label: string;
  geuebt: boolean;
  heute: boolean;
}

/** Die Tage einer Woche; ein Tag ohne Übung ist schlicht leer. */
export function Wochenpunkte({
  label,
  tage,
}: {
  label: string;
  tage: readonly Wochentag[];
}) {
  return (
    <fieldset className={stile.woche} aria-label={label}>
      {tage.map((tag) => (
        <span
          key={tag.kurz}
          role="img"
          aria-label={tag.label}
          className={[
            stile.tag,
            tag.geuebt ? stile.geuebt : "",
            tag.heute ? stile.heute : "",
          ].join(" ")}
        >
          <Text art="footnote">{tag.kurz}</Text>
        </span>
      ))}
    </fieldset>
  );
}
