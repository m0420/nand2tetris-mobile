import { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  appFiles,
  haptic,
  isNative,
  keyboard,
  pickFiles,
  setKeyboardAccessoryBarVisible,
  share,
} from "./platform";

const file = { name: "Not.hdl", data: new Blob(["CHIP Not {}"]) };

function stubDownload() {
  URL.createObjectURL = vi.fn(() => "blob:not");
  URL.revokeObjectURL = vi.fn();
  return vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => undefined);
}

function stubShare(share: unknown, canShare: unknown) {
  Object.assign(navigator, { share, canShare });
}

describe("platform on the web", () => {
  afterEach(() => {
    stubShare(undefined, undefined);
    vi.restoreAllMocks();
  });

  it("is not native and has no app folder", () => {
    expect(isNative).toBe(false);
    expect(appFiles).toBeUndefined();
  });

  it("ignores haptics and the keyboard bar", async () => {
    for (const kind of ["light", "success", "warning", "error"] as const) {
      await expect(haptic(kind)).resolves.toBeUndefined();
    }
    await expect(
      setKeyboardAccessoryBarVisible(false),
    ).resolves.toBeUndefined();
  });

  it("reports no keyboard height on the web", () => {
    expect(keyboard.height()).toBe(0);
    const listener = vi.fn();
    keyboard.subscribe(listener)();
    expect(listener).not.toHaveBeenCalled();
  });

  it("downloads when navigator.share is missing", async () => {
    const click = stubDownload();

    await share(file);

    expect(URL.createObjectURL).toHaveBeenCalledWith(file.data);
    expect(click).toHaveBeenCalledOnce();
  });

  it("uses navigator.share when it accepts files", async () => {
    const click = stubDownload();
    const nativeShare = vi.fn().mockResolvedValue(undefined);
    stubShare(nativeShare, () => true);

    await share(file);

    expect(nativeShare.mock.calls[0][0].files[0].name).toBe("Not.hdl");
    expect(click).not.toHaveBeenCalled();
  });

  it("does not download after the share sheet was dismissed", async () => {
    const click = stubDownload();
    const abort = new DOMException("dismissed", "AbortError");
    stubShare(vi.fn().mockRejectedValue(abort), () => true);

    await share(file);

    expect(click).not.toHaveBeenCalled();
  });

  it("picks files through a temporary file input", async () => {
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (
      this: HTMLInputElement,
    ) {
      expect(this.accept).toBe(".hdl,.tst");
      this.dispatchEvent(new Event("cancel"));
    });

    await expect(pickFiles([".hdl", ".tst"])).resolves.toEqual([]);
    expect(document.querySelector("input[type=file]")).toBeNull();
  });
});

describe("platform in the app", () => {
  async function loadNative() {
    const Filesystem = {
      mkdir: vi.fn().mockRejectedValue(new Error("exists")),
      stat: vi.fn().mockResolvedValue({ type: "directory", mtime: 7 }),
      writeFile: vi.fn().mockResolvedValue({ uri: "file:///doc" }),
    };
    vi.resetModules();
    vi.doMock("@capacitor/core", () => ({
      Capacitor: { isNativePlatform: () => true },
      registerPlugin: () => ({}),
    }));
    vi.doMock("@capacitor/filesystem", () => ({
      Filesystem,
      Directory: { Documents: "DOCUMENTS" },
      Encoding: { UTF8: "utf8" },
    }));
    const platform = await import("./platform");
    const fs = new FileSystem(platform.appFiles);
    return { fs, Filesystem };
  }

  afterEach(() => {
    vi.doUnmock("@capacitor/core");
    vi.doUnmock("@capacitor/filesystem");
    vi.resetModules();
  });

  it("maps paths into the app folder below Documents", async () => {
    const { fs, Filesystem } = await loadNative();

    await fs.writeFile("/projects/01/Not.hdl", "CHIP Not {}");

    expect(Filesystem.writeFile).toHaveBeenCalledWith({
      path: "nand2tetris/projects/01/Not.hdl",
      directory: "DOCUMENTS",
      data: "CHIP Not {}",
      encoding: "utf8",
      recursive: true,
    });
  });

  it("accepts an existing directory and reports modification times", async () => {
    const { fs } = await loadNative();

    await expect(fs.mkdir("/projects")).resolves.toBeUndefined();
    await expect(fs.stat("/projects")).resolves.toMatchObject({
      name: "projects",
      mtime: 7,
    });
  });
});
