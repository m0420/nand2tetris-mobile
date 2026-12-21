import stile from "./abzeichen.module.css";
import { karteAttr } from "./karte";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol, type SymbolName } from "./symbol";
import { Text } from "./text";

/** Ein Siegel im Regal: verliehen gefüllt, sonst gestrichelt; das Symbol steht im Siegel. */
export function Abzeichen({
  titel,
  verliehen,
  label,
  symbol = "seal",
}: {
  titel: string;
  verliehen: boolean;
  /** Titel und Stand, für VoiceOver. */
  label: string;
  /** Das Zeichen im Siegel, etwa „chip“ oder „flame“. */
  symbol?: SymbolName;
}) {
  return (
    <div
      {...karteAttr("kachel", {
        zusatz: `${stile.abzeichen} ${verliehen ? stile.verliehen : ""}`,
      })}
      role="img"
      aria-label={label}
    >
      <span className={stile.siegel}>
        <Symbol name={symbol} />
      </span>
      <Text art="footnote">{titel}</Text>
    </div>
  );
}
