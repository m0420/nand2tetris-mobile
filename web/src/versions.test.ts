import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { describe, expect, it, vi } from "vitest";

// updateVersion runs once per page load.
async function loadPage(fs: FileSystem) {
  vi.resetModules();
  const { updateVersion } = await import("./versions");
  await updateVersion(fs);
}

describe("project file versions", () => {
  it("does not overwrite solutions on the second start", async () => {
    localStorage.clear();
    const files: Record<string, string> = {};
    const fs = new FileSystem(new RecordFileSystemAdapter(files));

    await loadPage(fs);
    const solutions = Object.fromEntries(
      Object.keys(files).map((path) => [path, `solved ${path}`]),
    );
    Object.assign(files, solutions);
    await loadPage(fs);

    expect(files).toEqual(solutions);
  });
});
