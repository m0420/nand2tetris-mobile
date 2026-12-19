import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MirrorFileSystemAdapter } from "./mirror.js";

/** An in memory mirror with modification times and injectable failures. */
class Target extends RecordFileSystemAdapter {
  mtimes: Record<string, number> = {};
  writes: string[] = [];
  removed: string[] = [];
  unreadable = new Set<string>();
  broken = false;
  full = false;
  onWrite?: () => void;

  constructor(readonly files: Record<string, string> = {}) {
    super(files);
    for (const path of Object.keys(files)) this.mtimes[path] = Date.now();
  }

  edit(path: string, contents: string) {
    this.files[path] = contents;
    this.mtimes[path] = Date.now();
  }

  override async scandir(path: string) {
    if (this.broken) throw new Error("not readable");
    return super.scandir(path);
  }

  override async readFile(path: string) {
    if (this.unreadable.has(path)) throw new Error("not readable");
    return super.readFile(path);
  }

  override async stat(path: string) {
    return { ...(await super.stat(path)), mtime: this.mtimes[path] };
  }

  override async writeFile(path: string, contents: string) {
    if (this.full) throw new Error("disk full");
    this.writes.push(path);
    this.onWrite?.();
    this.edit(path, contents);
  }

  override async rm(path: string) {
    this.removed.push(path);
  }
}

const NOT = "/projects/01/Not.hdl";
const AND = "/projects/01/And.hdl";
const DEEP = "/projects/09/Game/Main.jack";

const open = (target: Target, storage: Record<string, string>) =>
  MirrorFileSystemAdapter.open(new FileSystem(target), storage);

const later = () => vi.advanceTimersByTimeAsync(1000);

describe("file mirror", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("mirrors a change once, 500 ms after the last write", async () => {
    const target = new Target();
    const storage: Record<string, string> = {};
    const fs = new FileSystem(await open(target, storage));

    await fs.writeFile(AND, "a");
    await vi.advanceTimersByTimeAsync(400);
    fs.cd("/projects/01");
    await fs.writeFile("And.hdl", "ab");
    await vi.advanceTimersByTimeAsync(499);
    expect(target.writes).toEqual([]);

    await vi.advanceTimersByTimeAsync(1);
    expect(target.writes).toEqual([AND]);
    expect(target.files[AND]).toBe("ab");
    expect(storage).toEqual({ [AND]: "ab" });
  });

  it("mirrors copies and only files below /projects", async () => {
    const target = new Target();
    const fs = new FileSystem(await open(target, {}));

    await fs.writeFile("/locale", "de");
    await fs.writeFile(AND, "and");
    await fs.copyFile(AND, DEEP);
    await later();

    expect(Object.keys(target.files).sort()).toEqual([AND, DEEP]);
  });

  it("copies existing files to an empty mirror, with their version", async () => {
    const target = new Target();
    await open(target, { [AND]: "and", [DEEP]: "main", version: "13" });
    await later();

    expect(target.files).toEqual({
      [AND]: "and",
      [DEEP]: "main",
      "/projects/.version": "13",
    });
  });

  it("restores everything into empty storage", async () => {
    const target = new Target({
      [AND]: "and",
      [DEEP]: "main",
      "/projects/.version": "13",
      "/projects/01/.DS_Store": "junk",
      "/Videos/01.mp4": "video",
    });
    const storage: Record<string, string> = {};
    await open(target, storage);
    await later();

    expect(storage).toEqual({ [AND]: "and", [DEEP]: "main", version: "13" });
    expect(target.writes).toEqual([]);
  });

  it("restores a file missing from storage", async () => {
    const storage = { [NOT]: "not" };
    await open(new Target({ [NOT]: "not", [AND]: "and" }), storage);

    expect(storage).toEqual({ [NOT]: "not", [AND]: "and" });
  });

  it("takes a mirrored file changed outside the app", async () => {
    const target = new Target();
    const storage: Record<string, string> = {};
    await (await open(target, storage)).writeFile(AND, "old");
    await later();

    target.edit(AND, "edited in Files");
    await open(target, storage);

    expect(storage[AND]).toBe("edited in Files");
  });

  it("keeps a change that was not mirrored before the app ended", async () => {
    const target = new Target({ [AND]: "old" });
    const storage: Record<string, string> = { [AND]: "old" };
    const first = await open(target, storage);
    vi.advanceTimersByTime(10);
    await first.writeFile(AND, "new");
    vi.clearAllTimers();

    await open(target, storage);
    await later();

    expect(storage[AND]).toBe("new");
    expect(target.files[AND]).toBe("new");
  });

  it("takes the mirrored file if it is newer than an unmirrored change", async () => {
    const target = new Target({ [AND]: "old" });
    const storage: Record<string, string> = { [AND]: "old" };
    const first = await open(target, storage);
    await first.writeFile(AND, "in the app");
    vi.clearAllTimers();
    vi.advanceTimersByTime(10);
    target.edit(AND, "in Files, later");

    await open(target, storage);
    await later();

    expect(storage).toEqual({ [AND]: "in Files, later" });
    expect(target.files[AND]).toBe("in Files, later");
  });

  it("does not count saving unchanged content as a change", async () => {
    const target = new Target();
    const storage: Record<string, string> = {};
    const mirror = await open(target, storage);
    await mirror.writeFile(AND, "same");
    await later();
    target.edit(AND, "edited in Files");

    await mirror.writeFile(AND, "same");
    await later();

    expect(target.files[AND]).toBe("edited in Files");
  });

  it("keeps a change made while the previous one was being written", async () => {
    const target = new Target();
    const storage: Record<string, string> = {};
    const mirror = await open(target, storage);
    target.onWrite = () => {
      target.onWrite = undefined;
      mirror.writeFile(AND, "second");
      vi.advanceTimersByTime(10);
    };
    await mirror.writeFile(AND, "first");
    await mirror.flush();
    vi.clearAllTimers();

    await open(target, storage);
    await later();

    expect(storage[AND]).toBe("second");
    expect(target.files[AND]).toBe("second");
  });

  it("never removes anything from the mirror", async () => {
    const target = new Target();
    const storage: Record<string, string> = {};
    const mirror = await open(target, storage);
    await mirror.writeFile(AND, "and");
    await later();
    await mirror.writeFile(NOT, "not");
    await mirror.rm(AND);
    await mirror.rm(NOT);
    await later();

    expect(target.removed).toEqual([]);
    expect(target.files).toEqual({ [AND]: "and" });
    await open(target, storage);
    expect(storage).toEqual({ [AND]: "and" });
  });

  it("flush() writes pending changes at once", async () => {
    const target = new Target();
    const mirror = await open(target, {});
    await mirror.writeFile(AND, "and");

    await mirror.flush();

    expect(target.files[AND]).toBe("and");
  });

  it("saves and reports when the mirror cannot be written", async () => {
    const target = new Target();
    const storage: Record<string, string> = {};
    const mirror = await open(target, storage);
    const errors: string[] = [];
    mirror.onError((message) => errors.push(message));
    target.full = true;

    await mirror.writeFile(AND, "and");
    await later();

    expect(storage[AND]).toBe("and");
    expect(errors).toEqual([`Could not mirror ${AND}: disk full`]);

    target.full = false;
    await open(target, storage);
    await later();
    expect(target.files[AND]).toBe("and");
  });

  it("leaves an unreadable mirror alone, also after fresh files were written", async () => {
    const target = new Target({ [AND]: "solution" });
    target.broken = true;
    const storage: Record<string, string> = {};
    const mirror = await open(target, storage);
    const errors: string[] = [];
    mirror.onError((message) => errors.push(message));
    vi.advanceTimersByTime(10);

    // The app finds no files and writes the templates.
    await mirror.writeFile(AND, "template");
    await later();

    expect(errors).toHaveLength(1);
    expect(storage[AND]).toBe("template");
    expect(target.files[AND]).toBe("solution");

    target.broken = false;
    await open(target, storage);
    expect(storage[AND]).toBe("solution");
  });

  it("does not overwrite any file after a partial restore into empty storage", async () => {
    const target = new Target({ [NOT]: "not", [AND]: "solution" });
    target.unreadable.add(NOT);
    const storage: Record<string, string> = {};
    const mirror = await open(target, storage);

    await mirror.writeFile(AND, "template");
    await mirror.writeFile(NOT, "template");
    await later();

    expect(target.files).toEqual({ [NOT]: "not", [AND]: "solution" });
    target.unreadable.clear();
    await open(target, storage);
    expect(storage).toEqual({ [NOT]: "not", [AND]: "solution" });
  });

  it("keeps mirroring the other files if one cannot be read", async () => {
    const target = new Target({ [NOT]: "binary", [AND]: "old" });
    target.unreadable.add(NOT);
    const storage: Record<string, string> = { [AND]: "old" };
    const mirror = await open(target, storage);

    await mirror.writeFile(AND, "new");
    await mirror.writeFile(NOT, "mine");
    await later();

    expect(target.files).toEqual({ [NOT]: "binary", [AND]: "new" });
  });
});
