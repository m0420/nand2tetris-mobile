// Der Schaltplan ohne App, für den Katalog: eigene Dateien im Speicher und
// Verdrahtungen, die keine Aufgabe des Kurses lösen.
import {
  FileSystem,
  ObjectFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import type { ReactNode } from "react";
import { Schaltplan } from "./schaltplan";

const tu = () => undefined;
const fs = new FileSystem(new ObjectFileSystemAdapter({}));

export const PROBE = `CHIP Probe {
    IN a, b;
    OUT out, x;

    PARTS:
    Nand(a=a, b=a, out=w1);
    Or(a=w1, b=b, out=out);
    Not(in=w1, out=x);
}`;

/** Halb fertig: offene Pins, eine Konstante und ein loser Name. */
export const HALB = `CHIP Probe {
    IN a, b, x[16];
    OUT out, y[16];

    PARTS:
    Nand(a=a, b= , out=w1);
    Or(a=w1, b=true, out= );
    Not16(in[0..7]=x[8..15], in[8..15]=false, out=y);
    Not(in=w9, out= );
}`;

export function SchaltplanProbe({
  text,
  gueltig,
  takt,
}: {
  text: string;
  gueltig?: string;
  takt?: ReactNode;
}) {
  return (
    <Schaltplan
      chip="Probe"
      kapitel="eigene"
      ordner="/projects/01"
      fs={fs}
      text={text}
      gueltig={gueltig}
      signale={
        new Map(
          Object.entries({ a: 1, b: 0, w1: 0, out: 0, x: 1 }).map(
            ([name, wert]) => [name, { wert, breite: 1 }],
          ),
        )
      }
      eingaenge={{
        fest: { a: 1 },
        wert: (pin) => (pin === "a" ? 1 : 0),
        kippe: tu,
        kippeBit: tu,
        setze: tu,
        alleAufNull: tu,
        format: "dez",
      }}
      editor={{ current: null }}
      onZumFehler={tu}
      onImText={tu}
      takt={takt}
    />
  );
}
