import { AluKasten } from "./alu_kasten";

const bits = ["zx", "nx", "zy", "ny", "f", "no"].map((name, i) => ({
  name,
  wert: [0, 1, 0, 1, 0, 1][i] ?? 0,
}));

export const zustaende = [
  {
    id: "alu",
    darstellung: (
      <AluKasten
        steuerbits={bits}
        steuerLabel="Control bits"
        x="3"
        y="5"
        out="-3"
        operation="!x"
        zr={false}
        ng
      />
    ),
  },
];
