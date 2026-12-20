import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { progressStore } from "@nand2tetris/components/stores/progress.store.js";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Geruest } from "./geruest";

function zeige() {
  const fs = new FileSystem(new RecordFileSystemAdapter({}));
  const ansicht = render(
    <I18nProvider i18n={i18n}>
      <BaseContext.Provider value={{ fs } as never}>
        <Geruest
          werkzeug={(id) => <p>altes Werkzeug {id}</p>}
          onEinstellungen={() => undefined}
        />
      </BaseContext.Provider>
    </I18nProvider>,
  );
  return { fs, ...ansicht };
}

const titel = () => document.querySelector("[data-oben] h1")?.textContent ?? "";
const knopf = (name: string) => screen.getByRole("button", { name });

function sichtbarkeit(wert: "hidden" | "visible") {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(wert);
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

describe("Gerüst", () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, "", "/");
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute("style");
  });

  it("startet die Schrift und räumt sie wieder ab", () => {
    const getrennt = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn();
        disconnect = getrennt;
      },
    );
    const { unmount } = zeige();
    expect(document.documentElement.style.fontSize).toBe("17px");

    unmount();
    expect(getrennt).toHaveBeenCalled();
  });

  it("führt von der Platine in die Werkbank und merkt den Chip", async () => {
    const { fs } = zeige();
    expect(titel()).toBe("Chapter 1");

    fireEvent.click(knopf("Xor"));
    expect(titel()).toBe("Xor");
    expect(window.location.pathname).toBe("/bauen/platine/01/werkbank/Xor");
    await waitFor(async () => {
      expect((await progressStore(fs).load()).last).toMatchObject({
        project: "01",
        file: "Xor",
      });
    });
  });

  it("merkt sich je Tab den Bildschirm", () => {
    zeige();
    fireEvent.click(knopf("Me"));
    fireEvent.click(knopf("About"));
    expect(titel()).toBe("About");
    expect(screen.getByText("altes Werkzeug about")).toBeInTheDocument();
  });

  it("beginnt nach 31 Minuten im Hintergrund auf der Platine", () => {
    const jetzt = vi.spyOn(Date, "now").mockReturnValue(0);
    zeige();
    fireEvent.click(knopf("Xor"));

    sichtbarkeit("hidden");
    jetzt.mockReturnValue(29 * 60_000);
    sichtbarkeit("visible");
    expect(titel()).toBe("Xor");

    sichtbarkeit("hidden");
    jetzt.mockReturnValue(60 * 60_000);
    sichtbarkeit("visible");
    expect(titel()).toBe("Chapter 1");
  });
});
