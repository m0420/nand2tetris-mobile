import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { describe, expect, it } from "vitest";
import { planeSkripte } from "./testskript";

// jsdom's File has no text().
const datei = (inhalt: string, name: string) =>
  Object.assign(new File([inhalt], name), { text: async () => inhalt });

describe("planeSkripte", () => {
  it("legt Skript und Vergleichsdatei in den Ordner des Chips", async () => {
    const fs = new FileSystem(new RecordFileSystemAdapter({}));
    const plan = await planeSkripte(fs, "/projects/eigene", [
      datei("load Mehrheit.hdl;", "Mehrheit.tst"),
      datei("|a|", "Mehrheit.cmp"),
    ]);
    expect(plan.zuteilungen.map((z) => [z.pfad, z.ersetzt])).toEqual([
      ["/projects/eigene/Mehrheit.tst", false],
      ["/projects/eigene/Mehrheit.cmp", false],
    ]);
    expect(plan.tests).toEqual(["Mehrheit"]);
  });

  it("fragt nur, wenn eine Datei mit anderem Inhalt ersetzt würde", async () => {
    const fs = new FileSystem(
      new RecordFileSystemAdapter({
        "/projects/01/And.tst": "alt",
        "/projects/01/And.cmp": "gleich",
      }),
    );
    const plan = await planeSkripte(fs, "/projects/01", [
      datei("neu", "And.tst"),
      datei("gleich", "And.cmp"),
    ]);
    expect(plan.zuteilungen.map((z) => z.ersetzt)).toEqual([true, false]);
  });

  it("übergeht andere Dateien und Namen mit Pfad", async () => {
    const fs = new FileSystem(new RecordFileSystemAdapter({}));
    const plan = await planeSkripte(fs, "/projects/eigene", [
      datei("x", "bild.png"),
      datei("x", "../Böse.tst"),
      datei("x", ".versteckt.tst"),
    ]);
    expect(plan.zuteilungen).toEqual([]);
    expect(plan.uebergangen).toBe(3);
  });
});
