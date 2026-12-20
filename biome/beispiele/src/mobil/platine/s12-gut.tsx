export function Seite({ f }: { f: () => void }) {
  window.addEventListener("resize", f);
  return <Feld onFertig={f} />;
}
