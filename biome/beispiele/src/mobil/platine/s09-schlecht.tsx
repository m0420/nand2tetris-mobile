export function Seite({ los }: { los: () => void }) {
  return (
    <div onClick={los}> {/* FUND */}
      <button type="button">{1}</button> {/* FUND */}
      <input /> {/* FUND */}
      <a href="#x" /> {/* FUND */}
      <dialog open /> {/* FUND */}
      <span onClickCapture={los} /> {/* FUND */}
    </div>
  );
}
