import fokus from "./fokus.module.css";
import stile from "./schicht.module.css";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "./symbol";
import { Text } from "./text";

/**
 * Eine Zeile als Schicht: im Bauplan ein Kapitel, auf der Platine der
 * Grundstein. Sie füllt sich mit dem Fortschritt.
 */
export function Schicht({
  nummer,
  titel,
  unter,
  ende,
  label,
  fuellung = 0,
  aktuell = false,
  schraffiert = false,
  versiegelt = false,
  stempelt = false,
  onDruck,
}: {
  /** Zweistellig. */
  nummer?: string;
  titel: string;
  unter?: string;
  ende?: string;
  /** Name für VoiceOver, wenn der sichtbare Text nicht reicht. */
  label?: string;
  /** 0 bis 1. */
  fuellung?: number;
  aktuell?: boolean;
  /** Gehört zu keinem Kapitel und ist schon gebaut. */
  schraffiert?: boolean;
  /** Das Kapitel ist komplett. */
  versiegelt?: boolean;
  /** Der Grundstein wird beim ersten Mal aufgestempelt. */
  stempelt?: boolean;
  onDruck?: () => void;
}) {
  const inhalt = (
    <>
      {fuellung > 0 && (
        <span
          className={stile.fuellung}
          style={{ width: `${Math.min(1, fuellung) * 100}%` }}
          aria-hidden="true"
        />
      )}
      {nummer && (
        <span className={stile.nummer}>
          <Text art="footnote" farbe="ink-2">
            {nummer}
          </Text>
        </span>
      )}
      <span className={stile.mitte}>
        <Text art="title-small">{titel}</Text>
        {unter && (
          <Text art="footnote" farbe="ink-2">
            {unter}
          </Text>
        )}
      </span>
      {(ende || versiegelt) && (
        <span className={stile.ende}>
          {versiegelt && <Symbol name="seal" />}
          {ende && (
            <Text art="footnote" farbe="ink-2">
              {ende}
            </Text>
          )}
        </span>
      )}
    </>
  );
  const klasse = [
    stile.schicht,
    aktuell ? stile.aktuell : "",
    schraffiert ? stile.schraffiert : "",
    stempelt ? stile.stempelt : "",
  ].join(" ");
  const animiert = stempelt || undefined;
  return onDruck ? (
    <button
      type="button"
      className={`${klasse} ${stile.knopf} ${fokus.ring}`}
      aria-label={label}
      aria-current={aktuell ? "step" : undefined}
      data-animiert={animiert}
      onClick={onDruck}
    >
      {inhalt}
    </button>
  ) : (
    <div className={klasse} data-animiert={animiert}>
      {inhalt}
    </div>
  );
}
