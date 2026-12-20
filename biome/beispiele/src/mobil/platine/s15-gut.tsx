import { useGeste } from "../ebenen/use_geste";

export function Gut({ melde }: { melde: () => void }) {
  const geste = useGeste(() => true, melde);
  return <div {...geste} />;
}

export const haeltFokus = <div onPointerDown={(e) => e.preventDefault()} />;
