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
        druecke: tu,
        lasseLos: tu,
        brichAb: tu,
        kippe: tu,
        loeseAlle: tu,
      }}
      editor={{ current: null }}
      onZumFehler={tu}
      onImText={tu}
      onBusEingang={tu}
      takt={takt}
    />
  );
}
