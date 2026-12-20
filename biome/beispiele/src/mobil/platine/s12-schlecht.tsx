export function Seite({ d, f }: { d: HTMLDialogElement; f: () => void }) {
  d.showModal(); // FUND
  window.addEventListener("keydown", f); // FUND
  addEventListener("keyup", f); // FUND
  window.onkeydown = f; // FUND
  return (
    <Feld
      onKeyDown={f} // FUND
      onKeyUp={f} // FUND
    />
  );
}
