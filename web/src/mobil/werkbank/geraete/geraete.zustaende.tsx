// Katalog-Zustände des Reiters Geräte, mit eingebauten Chips aus der Registry.
import { REGISTRY } from "@nand2tetris/simulator/chip/builtins/index.js";
import { findeGeraete } from "./finden";
import { Geraete } from "./geraete";

const von = (name: string) => {
  const chip = REGISTRY.get(name)?.();
  if (!chip) throw new Error(`${name} ist kein eingebauter Chip`);
  return findeGeraete(chip);
};

const tu = () => undefined;

export const zustaende = ["RAM8", "ALU", "Register", "Screen", "Computer"].map(
  (name) => ({
    id: name,
    darstellung: (
      <Geraete
        geraete={von(name)}
        format="dez"
        onFormat={tu}
        onAenderung={tu}
      />
    ),
  }),
);
