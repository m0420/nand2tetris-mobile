import stil from "./eingangs_taste.module.css";

/** Der Schalter eines Eingangs: Ein Tipp legt ihn um, und er bleibt so. */
export function EingangsTaste({
  name,
  wert,
  onKippe,
}: {
  name: string;
  wert: number;
  onKippe: () => void;
}) {
  return (
    <button
      type="button"
      className={stil.taste}
      aria-label={name}
      aria-pressed={wert !== 0}
      onClick={onKippe}
    >
      <span className={stil.name}>{name}</span>
      <span className={stil.stellen} aria-hidden="true">
        <span data-an={wert === 0 || undefined}>0</span>
        <span data-an={wert !== 0 || undefined}>1</span>
      </span>
    </button>
  );
}
