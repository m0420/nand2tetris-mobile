// Die ALU als Kasten: x und y links, die sechs Steuerbits oben, out und die
// Flags rechts, darunter der Name der Operation. Nur lesen.
import { useLingui } from "@lingui/react/macro";
import {
  COMMANDS_ALU,
  type COMMANDS_OP,
} from "@nand2tetris/simulator/cpu/alu.js";
import { AluKasten } from "../../ui/alu_kasten";
import { Karte } from "../../ui/karte";
import { Stapel } from "../../ui/stapel";
import { Text } from "../../ui/text";
import type { Format } from "../../ui/zahlenblock";
import { formatiere } from "../zahlen";
import type { Geraet } from "./finden";

const STEUERBITS = ["zx", "nx", "zy", "ny", "f", "no"] as const;

export function AluKarte({
  geraet,
  format,
}: {
  geraet: Extract<Geraet, { art: "alu" }>;
  format: Format;
}) {
  const { t } = useLingui();
  const { x, y, op, out, zr, ng } = geraet.lies();
  const zahl = (wert: number) => formatiere(wert, 16, format);
  return (
    <Karte>
      <Stapel abstand="3">
        <Text art="title-small" als="h3" trennen={false}>
          {geraet.name}
        </Text>
        <AluKasten
          steuerbits={STEUERBITS.map((name, i) => ({
            name,
            wert: (op >> (5 - i)) & 1,
          }))}
          steuerLabel={t`Control bits`}
          x={zahl(x)}
          y={zahl(y)}
          out={zahl(out)}
          operation={COMMANDS_ALU.op[op as COMMANDS_OP] ?? "?"}
          zr={zr}
          ng={ng}
        />
      </Stapel>
    </Karte>
  );
}
