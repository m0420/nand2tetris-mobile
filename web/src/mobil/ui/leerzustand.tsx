import type { ReactNode } from "react";
import stile from "./leerzustand.module.css";
import { Text } from "./text";

export function Leerzustand({
  symbol,
  satz,
  aktion,
}: {
  symbol: ReactNode;
  satz: ReactNode;
  /** Höchstens ein Knopf. */
  aktion?: ReactNode;
}) {
  return (
    <div className={stile.leerzustand}>
      <span className={stile.symbol} aria-hidden="true">
        {symbol}
      </span>
      <Text als="p" farbe="ink-2">
        {satz}
      </Text>
      {aktion}
    </div>
  );
}
