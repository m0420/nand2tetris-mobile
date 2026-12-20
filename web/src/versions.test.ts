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

  it("keeps a copy of what migrations replace", async () => {
    localStorage.clear();
    const files: Record<string, string> = {};
    const fs = new FileSystem(new RecordFileSystemAdapter(files));
    const solution = "/projects/04/Mult/Mult.asm";

    await loadPage(fs);
    // Earlier releases stored version 0 for new files.
    localStorage.setItem("version", "0");
    files[solution] = "my solution";
    await loadPage(fs);

    expect(files[solution]).not.toBe("my solution");
    const copies = Object.keys(files).filter((path) =>
      path.startsWith("/sicherungen/"),
    );
    expect(copies).toHaveLength(1);
    expect(copies[0]).toMatch(new RegExp(`^/sicherungen/[^/]+${solution}$`));
    expect(files[copies[0]]).toBe("my solution");
    expect(localStorage.getItem("version")).toBe("13");
  });

  it("keeps the file if it cannot be copied", async () => {
    localStorage.clear();
    const files: Record<string, string> = {};
    const adapter = new RecordFileSystemAdapter(files);
    const fs = new FileSystem(adapter);
    const solution = "/projects/04/Mult/Mult.asm";

    await loadPage(fs);
    localStorage.setItem("version", "0");
    files[solution] = "my solution";
    const write = adapter.writeFile.bind(adapter);
    vi.spyOn(adapter, "writeFile").mockImplementation(async (path, content) => {
      if (path.startsWith("/sicherungen/")) throw new Error("quota");
      await write(path, content);
    });
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await loadPage(fs);

    expect(files[solution]).toBe("my solution");
    vi.restoreAllMocks();
  });
});
