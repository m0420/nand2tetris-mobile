export function Knopf({ los }: { los: () => void }) {
  return <button type="button" onClick={los} />;
}
