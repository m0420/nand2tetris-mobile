import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { describe, expect, it } from "vitest";
import { planeEinlesen, schreibeEin } from "./importieren";

// jsdom's File has no text().
const datei = (inhalt: string, name: string) =>
  Object.assign(new File([inhalt], name), { text: async () => inhalt });

describe("planeEinlesen", () => {
  it("legt eine unbekannte Datei in den Ordner eigene", async () => {
    const fs = new FileSystem(new RecordFileSystemAdapter({}));
    const plan = await planeEinlesen(fs, [
      datei("CHIP Mehrheit {}", "Mehrheit.hdl"),
    ]);
    expect(plan.zuteilungen).toEqual([
      {
        pfad: "/projects/eigene/Mehrheit.hdl",
        content: "CHIP Mehrheit {}",
        ersetzt: false,
      },
    ]);
    expect(await schreibeEin(fs, plan.zuteilungen)).toEqual([]);
    expect(await fs.readFile("/projects/eigene/Mehrheit.hdl")).toBe(
      "CHIP Mehrheit {}",
    );
  });

  it("sagt, wenn eine Datei des Kurses ersetzt wird, und zählt Fremdes", async () => {
    const fs = new FileSystem(
      new RecordFileSystemAdapter({ "/projects/01/And.hdl": "alt" }),
    );
    const plan = await planeEinlesen(fs, [
      datei("neu", "And.hdl"),
      datei("x", "foto.png"),
    ]);
    expect(plan.zuteilungen).toEqual([
      { pfad: "/projects/01/And.hdl", content: "neu", ersetzt: true },
    ]);
    expect(plan.uebergangen).toBe(1);
  });

  it("nimmt .tst und .cmp an", async () => {
    const fs = new FileSystem(new RecordFileSystemAdapter({}));
    const plan = await planeEinlesen(fs, [
      datei("t", "Mehrheit.tst"),
      datei("c", "Mehrheit.cmp"),
    ]);
    expect(plan.zuteilungen.map((z) => z.pfad)).toEqual([
      "/projects/eigene/Mehrheit.tst",
      "/projects/eigene/Mehrheit.cmp",
    ]);
  });
});
