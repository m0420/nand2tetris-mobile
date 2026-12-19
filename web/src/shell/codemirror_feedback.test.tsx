import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { render, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CodeMirror from "./CodeMirror";
import { signal } from "./feedback";

vi.mock("./feedback", () => ({ signal: vi.fn() }));

const error = {
  message: "Line 1: expected )",
  span: { start: 0, end: 1, line: 1 },
};

const editor = (value: string, withError: boolean) => (
  <CodeMirror
    value={value}
    path="01/Not.hdl"
    language="hdl"
    onChange={vi.fn()}
    error={withError ? error : undefined}
  />
);

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>{children}</I18nProvider>
);

describe("translation errors", () => {
  beforeEach(() => {
    vi.mocked(signal).mockClear();
    // jsdom lays nothing out, which would read as a hidden editor.
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
      {},
    ] as unknown as DOMRectList);
  });
  afterEach(() => vi.restoreAllMocks());

  it("are reported once for text that is not being edited", () => {
    const { rerender } = render(editor("Nand(;", true), { wrapper });
    rerender(editor("Nand(;", true));
    expect(vi.mocked(signal).mock.calls).toEqual([[{ type: "compileError" }]]);
  });

  it("wait until the learner stops editing", async () => {
    const { container, rerender } = render(editor("", false), {
      wrapper,
    });
    const content = container.querySelector<HTMLElement>(".cm-content");
    content?.focus();
    await new Promise((resolve) => setTimeout(resolve, 50));

    rerender(editor("Nand(;", true));
    expect(signal).not.toHaveBeenCalled();

    content?.blur();
    await waitFor(() => expect(signal).toHaveBeenCalledTimes(1));
  });
});
