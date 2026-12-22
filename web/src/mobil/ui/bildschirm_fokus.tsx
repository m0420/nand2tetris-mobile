import type { ReactNode } from "react";
import { useGeste } from "../ebenen/use_geste";
import stil from "./bildschirm_fokus.module.css";
import { Knopf } from "./knopf";
import { markiert } from "./markiert";
import type { StatusTon } from "./statuszeile";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "./symbol";

/**
 * Was im Fokus-Modus über dem Werk schwebt (kapitel-1.md 2.6): die Kapsel unten
 * rechts, ein Befund oben und die Wischfläche am unteren Rand.
 */
export function BildschirmFokus({
  befund,
  takt,
  testen,
  beenden,
  blatt,
  ueberBlatt = false,
}: {
  befund?: { text: string; ton: StatusTon; onDruck: () => void };
  /** Steht in der Kapsel vor ▶. */
  takt?: ReactNode;
  testen: { label: string; onDruck: () => void };
  beenden: { label: string; onDruck: () => void };
  /** Wischen von unten nach oben. */
  blatt: () => void;
  /** Das Blatt steht in Stufe „klein“; die Kapsel rückt darüber. */
  ueberBlatt?: boolean;
}) {
  const geste = useGeste(
    () => true,
    (ausgang) => {
      if (ausgang.art === "wischen" && ausgang.richtung === "hoch") blatt();
    },
  );
  return (
    <>
      {befund && !ueberBlatt && (
        <div className={stil.oben} data-ton={befund.ton}>
          <Knopf
            variante="still"
            symbol={befund.ton === "gruen" && <Symbol name="check" />}
            onDruck={befund.onDruck}
          >
            {markiert(befund.text)}
          </Knopf>
        </div>
      )}
      {!ueberBlatt && (
        <div className={stil.rand} data-wischflaeche {...geste} />
      )}
      <div
        className={stil.kapsel}
        data-ueber-blatt={ueberBlatt ? "" : undefined}
      >
        {takt}
        <Knopf
          variante="still"
          nurSymbol
          symbol={<Symbol name="play" />}
          label={testen.label}
          onDruck={testen.onDruck}
        />
        <Knopf
          variante="still"
          nurSymbol
          symbol={<Symbol name="collapse" />}
          label={beenden.label}
          onDruck={beenden.onDruck}
        />
      </div>
    </>
  );
}
