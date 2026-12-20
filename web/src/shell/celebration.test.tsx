import {
  FileSystem,
  ObjectFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { progressStore } from "@nand2tetris/components/stores/progress.store.js";
import { CHIP_PROJECTS } from "@nand2tetris/projects/base.js";
import { act, render, screen } from "@testing-library/react";
import { ComponentProps, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Celebration, CelebrationCard, CHIP_USES } from "./celebration";

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>{children}</I18nProvider>
);

const card = (props: ComponentProps<typeof CelebrationCard>["card"]) =>
  render(<CelebrationCard card={props} onClose={vi.fn()} />, { wrapper });

describe("CelebrationCard", () => {
  it("names where Not lives on, without pins or wiring", () => {
    card({ kind: "built", project: "01", file: "Not" });

    const dialog = screen.getByRole("dialog", { name: "Not built" });
    expect(dialog).toHaveTextContent("From now on it plugs into Or, Xor, Mux");
    expect(dialog.textContent).not.toMatch(/[()=;]|\bin\b|\bout\b/);
  });

  it("only says that a program passed", () => {
    card({ kind: "built", project: "04", file: "Mult" });

    const dialog = screen.getByRole("dialog", { name: "Mult passed" });
    expect(dialog).not.toHaveTextContent("plugs into");
  });

  it("names only chips that come later", () => {
    const order = Object.values(CHIP_PROJECTS).flat();
    // Projects list their chips in course order, except for these two.
    const late = ["PC", "Or8Way"];
    for (const [chip, uses] of Object.entries(CHIP_USES)) {
      expect(order).toContain(chip);
      for (const use of uses) {
        expect(order).toContain(use);
        if (!late.includes(chip)) {
          expect(order.indexOf(use)).toBeGreaterThan(order.indexOf(chip));
        }
      }
    }
  });
});

describe("Celebration", () => {
  const setup = () => {
    const fs = new FileSystem(new ObjectFileSystemAdapter({}));
    render(
      <BaseContext.Provider
        value={{ fs } as ComponentProps<typeof BaseContext.Provider>["value"]}
      >
        <Celebration />
      </BaseContext.Provider>,
      { wrapper },
    );
    return (own: boolean) =>
      act(() =>
        progressStore(fs).testRun({
          project: "01",
          file: "Not",
          passed: true,
          run: { own },
        }),
      );
  };

  it("shows the built chip, then the badge, once", async () => {
    const run = setup();
    await run(true);

    act(() => screen.getByRole("button", { name: "Continue" }).click());
    expect(
      screen.getByRole("dialog", { name: "Erstes Grün" }),
    ).toBeInTheDocument();
    act(() => screen.getByRole("button", { name: "Continue" }).click());
    await run(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("stays away after a practice run", async () => {
    const run = setup();
    await run(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
