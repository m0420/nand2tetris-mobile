import stile from "./alu_kasten.module.css";
import { Kennwert } from "./kennwert";
import { Text } from "./text";

/** Die ALU als Kasten, nur zum Lesen; die Texte kommen fertig. */
export function AluKasten({
  steuerbits,
  steuerLabel,
  x,
  y,
  out,
  operation,
  zr,
  ng,
}: {
  /** Die sechs Steuerbits von `zx` bis `no`. */
  steuerbits: readonly { name: string; wert: number }[];
  steuerLabel: string;
  x: string;
  y: string;
  out: string;
  operation: string;
  zr: boolean;
  ng: boolean;
}) {
  return (
    <div className={stile.alu}>
      <fieldset className={stile.steuer} aria-label={steuerLabel}>
        {steuerbits.map(({ name, wert }) => (
          <Kennwert key={name} name={name}>
            {wert}
          </Kennwert>
        ))}
      </fieldset>
      <Kennwert name="x" gebiet="x">
        {x}
      </Kennwert>
      <Kennwert name="y" gebiet="y">
        {y}
      </Kennwert>
      <div className={stile.kasten}>
        <Text art="title-small" trennen={false}>
          {operation}
        </Text>
      </div>
      <Kennwert name="out" gebiet="out">
        {out}
      </Kennwert>
      <div className={stile.flags}>
        <Kennwert name="zr">{zr ? 1 : 0}</Kennwert>
        <Kennwert name="ng">{ng ? 1 : 0}</Kennwert>
      </div>
    </div>
  );
}
