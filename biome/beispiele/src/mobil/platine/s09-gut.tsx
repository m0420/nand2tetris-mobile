export function Seite({ los }: { los: () => void }) {
  return (
    <Liste>
      <Knopf onDruck={los} />
      <Zeile onClick={los} />
    </Liste>
  );
}
