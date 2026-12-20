import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import JSZip from "jszip";
import { describe, expect, it, vi } from "vitest";
import { planImport, writeImport, zipProjects } from "./project_files";

const AND = "/projects/01/And.hdl";

describe("project files", () => {
  it("shares all project files as a ZIP that can be imported again", async () => {
    const source = {
      [AND]: "and",
      "/projects/01/And.tst": "tst",
      "/projects/07/SimpleAdd/SimpleAdd.vm": "vm",
      "/projects/.version": "13",
      "/progress.json": "{}",
    };
    const data = await zipProjects(
      new FileSystem(new RecordFileSystemAdapter(source)),
    );
    const name = "backup.zip";

    const target: Record<string, string> = {};
    const fs = new FileSystem(new RecordFileSystemAdapter(target));
    const plan = await planImport(fs, [new File([data], name)]);
    await writeImport(
      fs,
      plan.items.map((i) => ({ path: i.target ?? "", content: i.content })),
    );

    expect(target).toEqual({
      [AND]: "and",
      "/projects/01/And.tst": "tst",
      "/projects/07/SimpleAdd/SimpleAdd.vm": "vm",
      "/progress.json": "{}",
    });
    expect(plan.ignored).toBe(0);
  });

  it("does not replace existing learning progress on import", async () => {
    const files = { "/progress.json": "current" };
    const fs = new FileSystem(new RecordFileSystemAdapter(files));
    const zip = new JSZip();
    zip.file("progress.json", "older");

    const plan = await planImport(fs, [
      new File([await zip.generateAsync({ type: "blob" })], "a.zip"),
    ]);

    expect(plan.items).toEqual([]);
  });

  it("skips hidden, foreign, and escaping ZIP entries", async () => {
    const zip = new JSZip();
    zip.file("__MACOSX/01/And.hdl", "resource fork");
    zip.file("01/.DS_Store", "junk");
    zip.file("01/../../And.hdl", "escape");
    zip.file("01/photo.png", "png");
    const fs = new FileSystem(new RecordFileSystemAdapter({}));

    const plan = await planImport(fs, [
      new File([await zip.generateAsync({ type: "blob" })], "a.zip"),
    ]);

    for (const item of plan.items) {
      expect(item.target ?? "").not.toContain("..");
    }
    expect(plan.items.filter((item) => item.target)).toEqual([]);
    expect(plan.ignored).toBe(1);
  });

  it("reports files that cannot be saved", async () => {
    const adapter = new RecordFileSystemAdapter({});
    vi.spyOn(adapter, "writeFile").mockRejectedValue(new Error("quota"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await expect(
      writeImport(new FileSystem(adapter), [{ path: AND, content: "and" }]),
    ).resolves.toEqual([AND]);
    await expect(zipProjects(new FileSystem(adapter))).resolves.toBeInstanceOf(
      Blob,
    );
  });
});
