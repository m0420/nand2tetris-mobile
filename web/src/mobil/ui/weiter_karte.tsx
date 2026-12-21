import { signal } from "../../shell/feedback";
import fokus from "./fokus.module.css";
import { karteAttr } from "./karte";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "./symbol";
import { Text } from "./text";
import stile from "./weiter_karte.module.css";

/** Die eine Karte, die sagt, womit es weitergeht; ganz antippbar. */
export function WeiterKarte({
  ueber,
  titel,
  aktion,
  onDruck,
}: {
  ueber: string;
  titel: string;
  /** Beschriftung neben dem Abspielzeichen. */
  aktion: string;
  onDruck: () => void;
}) {
  return (
    <button
      type="button"
      {...karteAttr("aktion", {
        druck: true,
        zusatz: `${stile.karte} ${fokus.ring}`,
      })}
      aria-label={`${ueber} ${titel}`}
      onClick={() => {
        signal({ type: "press" });
        onDruck();
      }}
    >
      <span className={stile.text}>
        <Text art="footnote" farbe="ink-2">
          {ueber}
        </Text>
        <Text art="title" trennen={false}>
          {titel}
        </Text>
      </span>
      <span className={stile.go} aria-hidden="true">
        <Symbol name="play" groesse="klein" />
      </span>
      {/* Sichtbar nur bei AX-Schrift; sonst trägt der aria-label den Namen. */}
      <span className={stile.aktion}>
        <Text art="callout">{aktion}</Text>
      </span>
    </button>
  );
}
