import stile from "./bitwahl.module.css";
import { Code } from "./code";
import fokus from "./fokus.module.css";

export interface Bits {
  von: number;
  bis: number;
}

/**
 * Welche Bits eines Busses gemeint sind, beide Enden eingeschlossen. Ein Tipp
 * beginnt bei einem Bit, der nächste zieht den Bereich bis dorthin auf.
 */
export function waehleBit(alt: Bits, bit: number): Bits {
  return alt.von === alt.bis
    ? { von: Math.min(alt.von, bit), bis: Math.max(alt.bis, bit) }
    : { von: bit, bis: bit };
}

export function Bitwahl({
  name,
  breite,
  wert,
  onWahl,
}: {
  name: string;
  breite: number;
  wert: Bits;
  onWahl: (wert: Bits) => void;
}) {
  const bereich =
    wert.von === wert.bis ? `[${wert.von}]` : `[${wert.von}..${wert.bis}]`;
  return (
    <div className={stile.gruppe} role="group" aria-label={name}>
      <Code art="digits">{`${name}${breite > 1 ? bereich : ""}`}</Code>
      {breite > 1 && (
        <div className={stile.bits}>
          {Array.from({ length: breite }, (_, i) => breite - 1 - i).map(
            (bit) => {
              const an = bit >= wert.von && bit <= wert.bis;
              return (
                <button
                  key={bit}
                  type="button"
                  className={`${stile.bit} ${fokus.ring}`}
                  aria-label={`${name}[${bit}]`}
                  aria-pressed={an}
                  onClick={() => onWahl(waehleBit(wert, bit))}
                >
                  {bit}
                </button>
              );
            },
          )}
        </div>
      )}
    </div>
  );
}
