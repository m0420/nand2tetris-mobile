import stile from "./kennwert.module.css";
import { Text } from "./text";

/** Ein Wert eines Geräts, nur zum Lesen: der Name, daneben oder darüber die Ziffern. */
export function Kennwert({
  name,
  zeile = false,
  gebiet,
  children,
}: {
  name: string;
  /** Nebeneinander statt untereinander. */
  zeile?: boolean;
  /** Der Platz in einem `grid-template-areas` des Eltern. */
  gebiet?: string;
  children: string | number;
}) {
  return (
    <span
      className={`${stile.kennwert} ${zeile ? stile.zeile : ""}`}
      style={gebiet ? { gridArea: gebiet } : undefined}
    >
      <Text art="footnote" farbe="ink-2" trennen={false}>
        {name}
      </Text>
      <span className={stile.zahl}>{children}</span>
    </span>
  );
}
