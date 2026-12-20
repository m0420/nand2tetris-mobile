import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { zipKapitel } from "./kapitel_teilen";

describe("zipKapitel", () => {
  it("packt nur die Dateien des Kapitels, mit Pfad ab projects/", async () => {
    const fs = new FileSystem(
      new RecordFileSystemAdapter({
        "/projects/02/HalfAdder.hdl": "CHIP HalfAdder {}",
        "/projects/02/HalfAdder.tst": "load HalfAdder.hdl;",
        "/projects/02/.versteckt": "x",
        "/projects/03/Bit.hdl": "CHIP Bit {}",
      }),
    );
    const blob = await zipKapitel(fs, "02");
    const zip = await JSZip.loadAsync(blob);
    expect(
      Object.values(zip.files)
        .filter((eintrag) => !eintrag.dir)
        .map((eintrag) => eintrag.name)
        .sort(),
    ).toEqual(["projects/02/HalfAdder.hdl", "projects/02/HalfAdder.tst"]);
    expect(await zip.file("projects/02/HalfAdder.hdl")?.async("string")).toBe(
      "CHIP HalfAdder {}",
    );
  });
});
