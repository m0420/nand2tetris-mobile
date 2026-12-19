import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Editor } from "./editor";

vi.mock("./CodeMirror", () => ({
  default: () => <div data-testid="codemirror" />,
}));
vi.mock("./Monaco", () => ({
  default: () => <div data-testid="monaco" />,
}));

const renderWithPointer = (coarse: boolean) => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: coarse && query === "(pointer: coarse)",
  }));
  render(<Editor value="" path="a.hdl" language="hdl" onChange={vi.fn()} />);
};

describe("Editor", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses CodeMirror for a coarse pointer", async () => {
    renderWithPointer(true);
    expect(await screen.findByTestId("codemirror")).toBeInTheDocument();
    expect(screen.queryByTestId("monaco")).not.toBeInTheDocument();
  });

  it("uses Monaco otherwise", async () => {
    renderWithPointer(false);
    expect(await screen.findByTestId("monaco")).toBeInTheDocument();
    expect(screen.queryByTestId("codemirror")).not.toBeInTheDocument();
  });
});
