import {
  FileSystem,
  ObjectFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { ladeSignaturen, lies, type Verdrahtung, verdrahte } from "./modell";
import { HALB, PROBE } from "./probe";
import { leitungenVon, teileVon, tiefen } from "./szene";

async function verdrahtung(text: string): Promise<Verdrahtung> {
  const gelesen = lies(text);
  if (!gelesen.ok) throw new Error("nicht lesbar");
  const sigs = await ladeSignaturen(
    gelesen.hdl.teile.map((t) => t.name),
    "Probe",
    {
      ordner: "/projects/01",
      fs: new FileSystem(new ObjectFileSystemAdapter({})),
    },
  );
  const v = verdrahte(gelesen.hdl, sigs);
  if ("unbekannt" in v) throw new Error(v.unbekannt);
  return v;
}
const signale = (werte: Record<string, number>) =>
  new Map(
    Object.entries(werte).map(([name, wert]) => [name, { wert, breite: 1 }]),
  );

describe("Szene", () => {
  it("färbt jede Leitung nach ihrem Signal, ohne Simulation keine", async () => {
    const v = await verdrahtung(PROBE);
    const werte = leitungenVon(v, signale({ a: 1, b: 0, w1: 0, x: 1 }));
    expect(werte.map((l) => [l.von, l.wert])).toContainEqual([":a", 1]);
    expect(werte.map((l) => [l.von, l.wert])).toContainEqual(["Nand#0:out", 0]);
    expect(leitungenVon(v, undefined).every((l) => l.wert === undefined)).toBe(
      true,
    );
  });

  it("zählt Stufen hinter den Eingängen", async () => {
    const v = await verdrahtung(PROBE);
    const tiefe = tiefen(v);
    expect(
      v.verbindungen
        .filter((k) => k.nach === ":out" || k.nach === "Or#0:a")
        .map((k) => tiefe[k.netz]),
    ).toEqual([2, 1]);
  });

  it("zeigt offene Pins, Konstanten und lose Namen", async () => {
    const teile = teileVon(await verdrahtung(HALB));
    const pin = (schluessel: string) =>
      teile
        .flatMap((t) => [...t.ein, ...t.aus])
        .find((p) => p.schluessel === schluessel);
    expect(pin("Nand#0:b")).toMatchObject({ belegt: false });
    expect(pin("Or#0:b")).toMatchObject({ belegt: true, schild: "1" });
    expect(pin("Not#0:in")).toMatchObject({ schild: "w9", lose: true });
    expect(pin("Not16#0:in[8..15]")).toMatchObject({ schild: "0" });
  });

  it("kennt die Bits eines Busses am Rand", async () => {
    const [bus] = leitungenVon(
      await verdrahtung(HALB),
      signale({ x: 5 }),
    ).filter((l) => l.von === ":x");
    expect(bus).toMatchObject({ bus: true, text: "[8..15]", wert: undefined });
  });
});
