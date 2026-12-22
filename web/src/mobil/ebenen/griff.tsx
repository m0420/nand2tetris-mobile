import styles from "./ebene.module.css";

/** Der Griff am oberen Rand eines Blatts; er bleibt stehen, wenn es rollt. */
export function Griff({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <div className={styles.griff}>
      <button
        type="button"
        className={styles.griffKnopf}
        aria-label={label}
        onClick={onClick}
      />
    </div>
  );
}
