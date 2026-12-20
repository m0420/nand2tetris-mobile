// Regression tests for nand2tetris/web-ide#592 (stored directory handle permission),
// and for the file mirror.
import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
let resolvePermission: (v: PermissionState) => void = () => undefined;
const handle = {
  name: "projects",
  kind: "directory",
  queryPermission: vi.fn(async () => "prompt" as PermissionState),
  requestPermission: vi.fn(
    () =>
      new Promise<PermissionState>((res) => {
        calls.push("requestPermission:start");
        resolvePermission = (v) => {
          calls.push("requestPermission:end");
          res(v);
        };
      }),
  ),
};

vi.mock("./base/indexDb.js", () => ({
  attemptLoadAdapterFromIndexedDb: vi.fn(async () => handle),
  createAndStoreLocalAdapterInIndexedDB: vi.fn(async (h: unknown) => h),
  removeLocalAdapterFromIndexedDB: vi.fn(async () => undefined),
}));

import { useBaseContext } from "./base.context.js";
import { MirrorFileSystemAdapter } from "./mirror.js";

describe("#592 stored handle permission flow", () => {
  beforeEach(() => {
    calls.length = 0;
    (window as unknown as Record<string, unknown>).showDirectoryPicker =
      vi.fn();
  });

  it("requestPermission() should not resolve until the browser prompt resolves", async () => {
    const { result } = renderHook(() => useBaseContext());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    let settled = false;
    const p = result.current.requestPermission().then(() => {
      settled = true;
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    // The caller must wait for the prompt before calling loadFs().
    expect(settled).toBe(false);
    resolvePermission("granted");
    await p;
  });

  it("loadFs() must not install the handle as fs when permission was denied", async () => {
    const { result } = renderHook(() => useBaseContext());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    await act(async () => {
      const pending = result.current.requestPermission();
      await new Promise((r) => setTimeout(r, 20));
      resolvePermission("denied");
      await pending;
      result.current.loadFs();
      await new Promise((r) => setTimeout(r, 20));
    });
    // An ungranted handle must not become fs (getDirectoryHandle would throw).
    expect(result.current.localFsRoot).toBeUndefined();
  });
});

describe("file mirror", () => {
  const path = "/projects/01/And.hdl";

  beforeEach(() => {
    delete (window as unknown as Record<string, unknown>).showDirectoryPicker;
    localStorage.clear();
  });

  it("without a mirror target, only localStorage is used", async () => {
    const { result } = renderHook(() => useBaseContext());

    await act(() => result.current.fs.writeFile(path, "and"));

    expect({ ...localStorage }).toEqual({ [path]: "and" });
    expect(result.current.status.message).toBe("");
  });

  it("with a mirror, restores, writes on hide and reports errors", async () => {
    const files: Record<string, string> = { [path]: "mirrored" };
    const target = new RecordFileSystemAdapter(files);
    const mirror = await MirrorFileSystemAdapter.open(new FileSystem(target));
    const { result } = renderHook(() => useBaseContext(mirror));
    const hide = () =>
      act(async () => {
        vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
        document.dispatchEvent(new Event("visibilitychange"));
      });

    expect(await result.current.fs.readFile(path)).toBe("mirrored");
    await act(() => result.current.fs.writeFile(path, "changed"));
    await hide();
    expect(files[path]).toBe("changed");

    // Capacitor's event for entering the background, while still "visible".
    await act(() => result.current.fs.writeFile(path, "paused"));
    await act(async () => {
      document.dispatchEvent(new Event("pause"));
    });
    expect(files[path]).toBe("paused");

    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(target, "writeFile").mockRejectedValue(new Error("disk full"));
    await act(() => result.current.fs.writeFile(path, "again"));
    await hide();
    expect(result.current.status).toEqual({
      message: `Could not mirror ${path}: disk full`,
      severity: "ERROR",
    });
    expect(localStorage.getItem(path)).toBe("again");
    vi.restoreAllMocks();
  });
});
