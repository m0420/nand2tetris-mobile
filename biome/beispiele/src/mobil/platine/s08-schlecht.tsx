export function Seite({ css }: { css: Record<string, string> }) {
  return (
    <div
      style={{ margin: 0 }} // FUND
      className={css.karte} // FUND
    >
      <Karte className="x" /> {/* FUND */}
    </div>
  );
}
