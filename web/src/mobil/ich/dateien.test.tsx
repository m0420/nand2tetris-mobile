import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import JSZip from "jszip";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageContext } from "../../Page.context";
import { pickFiles, share } from "../../platform";
import { EbenenWurzel } from "../ebenen/ebenen_wurzel";
import { Dateien } from "./dateien";

vi.mock("../../platform", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../platform")>()),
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
      <EbenenWurzel>
        <BaseContext.Provider value={{ fs, backupFiles } as never}>
          <PageContext.Provider value={{ stores } as never}>
            <Dateien />
          </PageContext.Provider>
        </BaseContext.Provider>
      </EbenenWurzel>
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

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Ich: Import", () => {
  it("asks before overwriting a file", async () => {
    const files = { [AND]: "mine" };
    setup(files);
    await pick(textFile("theirs", "And.hdl"));

    const dialog = await importDialog();
    expect(dialog).toHaveTextContent(AND);
    expect(dialog).toHaveTextContent("(replaces your file)");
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
    // Only the report is open, nothing asks to choose or overwrite.
    expect(screen.queryByRole("button", { name: "Overwrite" })).toBeNull();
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

describe("Ich: Teilen", () => {
  it("shares the project files as a ZIP named after the day", async () => {
    setup({ [AND]: "and" });
    fireEvent.click(
      screen.getByRole("button", { name: "Share projects as ZIP" }),
    );
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(vi.mocked(share).mock.calls[0][0].name).toMatch(
      /^nand2tetris-\d{4}-\d\d-\d\d\.zip$/,
    );
  });
});

describe("Ich: Zurücksetzen", () => {
  const reset = () => {
    fireEvent.click(
      screen.getByRole("button", { name: "Reset files to templates" }),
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
