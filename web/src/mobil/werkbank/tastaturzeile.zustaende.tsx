import { namen, WerkbankTastaturzeile } from "./tastaturzeile";

const nichts = () => undefined;

const XOR = `CHIP Xor {
    IN a, b;
    OUT out;

    PARTS:
    Not(in=a, out=nota);
}`;

export const zustaende = [
  {
    id: "vorlage",
    darstellung: (
      <WerkbankTastaturzeile
        namen={namen("CHIP Xor { IN a, b; OUT out; PARTS: }")}
        ausfuehren={nichts}
        onBauteil={nichts}
      />
    ),
  },
  {
    id: "mit-draehten",
    darstellung: (
      <WerkbankTastaturzeile
        namen={namen(XOR)}
        ausfuehren={nichts}
        onBauteil={nichts}
      />
    ),
  },
];
