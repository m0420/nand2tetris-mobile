import { type ReactNode, useRef, useState } from "react";
import { signal } from "../../shell/feedback";
import stil from "./knopf.module.css";

type Gemeinsam = {
  variante?: "primaer" | "sekundaer" | "still" | "zerstoerend";
  /** Solange ein geliefertes Promise läuft, nimmt der Knopf keinen Druck an. */
  onDruck: () => void | Promise<unknown>;
  deaktiviert?: boolean;
  /** `key` für Tasten, die man schnell nacheinander drückt. */
  haptik?: "press" | "key";
};

export type KnopfProps = Gemeinsam &
  (
    | { nurSymbol: true; symbol: ReactNode; label: string; children?: never }
    | {
        nurSymbol?: false;
        symbol?: ReactNode;
        /** Name für VoiceOver, wenn der sichtbare Text nicht reicht. */
        label?: string;
        children: ReactNode;
      }
  );

export function Knopf({
  variante = "sekundaer",
  onDruck,
  deaktiviert,
  haptik = "press",
  nurSymbol,
  symbol,
  label,
  children,
}: KnopfProps) {
  // Der Ref sperrt sofort; der Zustand zeigt die Sperre erst nach dem Rendern.
  const laeuft = useRef(false);
  const [beschaeftigt, setBeschaeftigt] = useState(false);

  async function druecken() {
    if (laeuft.current) return;
    laeuft.current = true;
    signal({ type: haptik });
    try {
      const ergebnis = onDruck();
      if (ergebnis) {
        setBeschaeftigt(true);
        await ergebnis;
      }
    } catch (fehler) {
      console.error("Die Aktion des Knopfs ist fehlgeschlagen", fehler);
    } finally {
      laeuft.current = false;
      setBeschaeftigt(false);
    }
  }

  return (
    <button
      type="button"
      className={stil.knopf}
      data-variante={variante}
      data-nur-symbol={nurSymbol || undefined}
      disabled={deaktiviert}
      aria-busy={beschaeftigt || undefined}
      aria-disabled={beschaeftigt || undefined}
      aria-label={label}
      onClick={druecken}
    >
      {symbol && (
        <span className={stil.symbol} aria-hidden="true">
          {symbol}
        </span>
      )}
      {children}
    </button>
  );
}
