import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import JSZip from "jszip";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppContext } from "../App.context";
import { PageContext } from "../Page.context";
import { pickFiles, share } from "../platform";
import { planImport, writeImport, zipProjects } from "./project_files";
import { Settings } from "./settings";

vi.mock("../platform", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../platform")>()),
  pickFiles: vi.fn(),
  share: vi.fn(),
}));

const AND = "/projects/01/And.hdl";

const stores = {
  cpu: { actions: { clear: vi.fn() } },
  asm: { actions: { clear: vi.fn() } },
  vm: { actions: { initialize: vi.fn() } },
  compiler: { actions: { reset: vi.fn() } },
};

function setup(
  files: Record<string, string>,
  backupFiles = vi.fn(async () => undefined),
) {
  const fs = new FileSystem(new RecordFileSystemAdapter(files));
  render(
    <I18nProvider i18n={i18n}>
      <BaseContext.Provider
        value={
          {
            fs,
            setStatus: vi.fn(),
            backupFiles,
            permissionPrompt: { isOpen: false },
          } as never
        }
      >
        <AppContext.Provider
          value={
            {
              settings: { isOpen: true },
              monaco: {},
              theme: "light",
            } as never
          }
        >
          <PageContext.Provider value={{ stores } as never}>
            <Settings />
          </PageContext.Provider>
        </AppContext.Provider>
      </BaseContext.Provider>
    </I18nProvider>,
  );
  return fs;
}

// jsdom's File has no text().
const textFile = (content: string, name: string) =>
  Object.assign(new File([content], name), { text: async () => content });

async function pick(...files: File[]) {
  vi.mocked(pickFiles).mockResolvedValue(files);
  fireEvent.click(screen.getByRole("button", { name: "Import files" }));
}

const importDialog = () =>
  screen.findByRole("dialog", { name: "Import files" });

describe("settings: import", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("asks before overwriting a file", async () => {
    const files = { [AND]: "mine" };
    setup(files);
    await pick(textFile("theirs", "And.hdl"));

    const dialog = await importDialog();
    expect(dialog).toHaveTextContent(`${AND} (replaces your file)`);
    expect(files[AND]).toBe("mine");

    fireEvent.click(within(dialog).getByRole("button", { name: "Overwrite" }));

    expect(await screen.findByText("Imported files: 1")).toBeInTheDocument();
    expect(files[AND]).toBe("theirs");
  });

  it("keeps the file when cancelled", async () => {
    const files = { [AND]: "mine" };
    setup(files);
    await pick(textFile("theirs", "And.hdl"));

    fireEvent.click(
      within(await importDialog()).getByRole("button", { name: "Cancel" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Import files" })).toBeNull(),
    );
    expect(files[AND]).toBe("mine");
  });

  it("does not ask when nothing is overwritten", async () => {
    const files: Record<string, string> = { [AND]: "same" };
    setup(files);
    const zip = new JSZip();
    zip.file("projects/1/And.hdl", "same");
    zip.file("projects/9/Game/Main.jack", "class Main {}");
    await pick(
      new File([await zip.generateAsync({ type: "blob" })], "backup.zip"),
    );

    expect(await screen.findByText("Imported files: 1")).toBeInTheDocument();
    expect(files["/projects/09/Game/Main.jack"]).toBe("class Main {}");
    expect(screen.queryByRole("dialog", { name: "Import files" })).toBeNull();
  });

  it("lets the user choose the folder of an unknown file", async () => {
    const files = {
      "/projects/07/NestedCall/Sys.vm": "nested",
      "/projects/08/StaticsTest/Sys.vm": "statics",
    };
    setup(files);
    await pick(textFile("mine", "Sys.vm"));

    const dialog = await importDialog();
    const submit = within(dialog).getByRole("button", { name: "Import" });
    expect(submit).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText("Folder for Sys.vm"), {
      target: { value: "/projects/08/StaticsTest" },
    });
    expect(dialog).toHaveTextContent("(replaces your file)");
    fireEvent.click(within(dialog).getByRole("button", { name: "Overwrite" }));

    expect(await screen.findByText("Imported files: 1")).toBeInTheDocument();
    expect(files).toMatchObject({
      "/projects/07/NestedCall/Sys.vm": "nested",
      "/projects/08/StaticsTest/Sys.vm": "mine",
    });
  });
});

describe("settings: project files", () => {
  it("shares all project files as a ZIP that can be imported again", async () => {
    const source = {
      [AND]: "and",
      "/projects/01/And.tst": "tst",
      "/projects/07/SimpleAdd/SimpleAdd.vm": "vm",
      "/projects/.version": "13",
      "/progress.json": "{}",
    };
    setup(source);
    fireEvent.click(
      screen.getByRole("button", { name: "Share projects as ZIP" }),
    );
    await waitFor(() => expect(share).toHaveBeenCalled());
    const { name, data } = vi.mocked(share).mock.calls[0][0];
    expect(name).toMatch(/^nand2tetris-\d{4}-\d\d-\d\d\.zip$/);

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

describe("settings: reset", () => {
  const reset = () => {
    fireEvent.click(
      screen.getByRole("button", { name: "Reset browser storage files" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  };

  it("backs up the files before replacing them", async () => {
    const files = { [AND]: "mine" };
    let backedUp: string | undefined;
    setup(
      files,
      vi.fn(async () => {
        backedUp = files[AND];
      }),
    );
    reset();

    // The reset loads all templates first, which takes a while under load.
    await waitFor(() => expect(files[AND]).not.toBe("mine"), {
      timeout: 4000,
    });
    expect(backedUp).toBe("mine");
  });

  it("resets nothing if the backup fails", async () => {
    const files = { [AND]: "mine" };
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    setup(files, vi.fn().mockRejectedValue(new Error("disk full")));
    reset();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "nothing was reset",
    );
    expect(files[AND]).toBe("mine");
    vi.restoreAllMocks();
  });
});
