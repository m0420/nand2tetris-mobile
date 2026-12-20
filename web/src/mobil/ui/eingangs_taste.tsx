import { useLingui } from "@lingui/react/macro";
import stil from "./eingangs_taste.module.css";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "./symbol";

/**
 * Der Taster eines Eingangs. Er meldet Drücken und Loslassen; was daraus wird,
 * entscheidet der Aufrufer. Ohne Zeiger (VoiceOver) stellt er fest.
 */
export function EingangsTaste({
  name,
  wert,
  fest,
  onDruecke,
  onLasseLos,
  onAbbruch,
  onKippe,
  rund,
}: {
  name: string;
  wert: number;
  fest: boolean;
  onDruecke: () => void;
  onLasseLos: () => void;
  onAbbruch: () => void;
  onKippe: () => void;
  /** Im Schaltplan: füllt den Platz, den der Aufrufer vorgibt. */
  rund?: boolean;
}) {
  const { t } = useLingui();
  return (
    <button
      type="button"
      className={rund ? stil.rund : stil.taste}
      aria-label={fest ? t`${name}, latched` : name}
      aria-pressed={wert !== 0}
      data-fest={fest || undefined}
      onPointerDown={(ereignis) => {
        if (ereignis.button !== 0) return;
        // Rutscht der Daumen ab, kommt das Loslassen trotzdem hier an.
        ereignis.currentTarget.setPointerCapture?.(ereignis.pointerId);
        onDruecke();
      }}
      onPointerUp={onLasseLos}
      onPointerCancel={onAbbruch}
      onClick={(ereignis) => {
        if (ereignis.detail === 0) onKippe();
      }}
    >
      <span className={stil.name}>{name}</span>
      <span className={stil.wert}>{wert}</span>
      {fest && (
        <span className={stil.schloss}>
          <Symbol name="lock" groesse="klein" />
        </span>
      )}
    </button>
  );
}
