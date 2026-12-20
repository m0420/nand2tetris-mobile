import stile from "./abzeichen.module.css";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "./symbol";
import { Text } from "./text";

/** Ein Siegel im Regal: verliehen gefüllt, sonst gestrichelt. */
export function Abzeichen({
  titel,
  verliehen,
  label,
}: {
  titel: string;
  verliehen: boolean;
  /** Titel und Stand, für VoiceOver. */
  label: string;
}) {
  return (
    <div
      className={`${stile.abzeichen} ${verliehen ? stile.verliehen : ""}`}
      role="img"
      aria-label={label}
    >
      <span className={stile.siegel}>
        {verliehen && <Symbol name="check" />}
      </span>
      <Text art="footnote">{titel}</Text>
    </div>
  );
}
