export function Seite({ a, b, n }: { a: boolean; b: boolean; n: number }) {
  return (
    <Liste>
      <Titel>Platine</Titel> {/* FUND */}
      <Titel>{"Platine"}</Titel> {/* FUND */}
      <Titel>{`${n} Chips`}</Titel> {/* FUND */}
      <Titel>{a ? "offen" : b ? "rot" : null}</Titel> {/* FUND */}
      <Titel>{a && "fertig"}</Titel> {/* FUND */}
      <Titel>{n + " Chips"}</Titel> {/* FUND */}
    </Liste>
  );
}
