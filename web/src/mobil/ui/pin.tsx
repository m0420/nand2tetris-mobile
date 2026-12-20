import { Code } from "./code";
import fokus from "./fokus.module.css";
import stile from "./pin.module.css";

interface PinProps {
  name: string;
  /** Der Wert aller Leitungen; negative Werte im Zweierkomplement. */
  wert: number;
  /** Zahl der Bits. */
  breite?: number;
  /** Fehlt bei Ausgängen. Bekommt das angetippte Bit, 0 ist das niederste. */
  onSchalten?: (bit: number) => void;
}

/** Eine Leitung eines Ein- oder Ausgangs; 1 ist gefüllt und dicker. */
function Leitung({
  name,
  an,
  onSchalten,
}: {
  name: string;
  an: boolean;
  onSchalten?: () => void;
}) {
  const klasse = `${stile.wert} ${an ? stile.an : stile.aus}`;
  return onSchalten ? (
    <button
      type="button"
      className={`${stile.ziel} ${fokus.ring}`}
      aria-label={name}
      aria-pressed={an}
      onClick={onSchalten}
    >
      <span className={klasse}>{an ? 1 : 0}</span>
    </button>
  ) : (
    <span
      className={stile.ziel}
      role="img"
      aria-label={`${name}: ${an ? 1 : 0}`}
    >
      <span className={klasse}>{an ? 1 : 0}</span>
    </span>
  );
}

export function Pin({ name, wert, breite = 1, onSchalten }: PinProps) {
  if (breite === 1) {
    return (
      <div className={stile.pin}>
        <Code art="digits">{name}</Code>
        <Leitung
          name={name}
          an={(wert & 1) === 1}
          onSchalten={onSchalten && (() => onSchalten(0))}
        />
      </div>
    );
  }
  // Höchstes Bit zuerst, wie man die Zahl schreibt.
  const bits = Array.from({ length: breite }, (_, i) => breite - 1 - i);
  return (
    <div className={stile.bus} role="group" aria-label={name}>
      <Code art="digits">{`${name}[${breite}] = ${wert}`}</Code>
      <div className={stile.bits}>
        {bits.map((bit) => (
          <Leitung
            key={bit}
            name={`${name}[${bit}]`}
            an={((wert >> bit) & 1) === 1}
            onSchalten={onSchalten && (() => onSchalten(bit))}
          />
        ))}
      </div>
    </div>
  );
}
