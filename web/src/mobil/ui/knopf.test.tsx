import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { signal } from "../../shell/feedback";
import { Knopf } from "./knopf";

vi.mock("../../shell/feedback", () => ({ signal: vi.fn() }));

function offen() {
  let loesen!: () => void;
  let ablehnen!: (grund: Error) => void;
  const promise = new Promise<void>((ja, nein) => {
    loesen = ja;
    ablehnen = nein;
  });
  return { promise, loesen, ablehnen };
}

describe("Knopf", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it("ignoriert den zweiten Druck, solange das Promise läuft", async () => {
    const lauf = offen();
    const onDruck = vi.fn(() => lauf.promise);
    render(<Knopf onDruck={onDruck}>Test</Knopf>);
    const knopf = screen.getByRole("button", { name: "Test" });

    fireEvent.click(knopf);
    fireEvent.click(knopf);

    expect(onDruck).toHaveBeenCalledTimes(1);
    expect(signal).toHaveBeenCalledTimes(1);
    expect(knopf).toHaveAttribute("aria-busy", "true");

    await act(async () => lauf.loesen());

    expect(knopf).not.toHaveAttribute("aria-busy");
    fireEvent.click(knopf);
    expect(onDruck).toHaveBeenCalledTimes(2);
  });

  it("nimmt nach einem gescheiterten Promise wieder an", async () => {
    const fehler = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const lauf = offen();
    const onDruck = vi.fn(() => lauf.promise);
    render(<Knopf onDruck={onDruck}>Test</Knopf>);
    const knopf = screen.getByRole("button");

    fireEvent.click(knopf);
    await act(async () => lauf.ablehnen(new Error("kaputt")));

    expect(fehler).toHaveBeenCalled();
    expect(knopf).not.toHaveAttribute("aria-busy");
    fireEvent.click(knopf);
    expect(onDruck).toHaveBeenCalledTimes(2);
  });

  it("sperrt nach einer Aktion ohne Promise nicht", () => {
    const onDruck = vi.fn();
    render(<Knopf onDruck={onDruck}>Test</Knopf>);
    const knopf = screen.getByRole("button");

    fireEvent.click(knopf);
    fireEvent.click(knopf);

    expect(onDruck).toHaveBeenCalledTimes(2);
    expect(knopf).not.toHaveAttribute("aria-busy");
  });

  it("tut nichts, wenn er deaktiviert ist", () => {
    const onDruck = vi.fn();
    render(
      <Knopf deaktiviert onDruck={onDruck}>
        Test
      </Knopf>,
    );

    fireEvent.click(screen.getByRole("button"));

    expect(onDruck).not.toHaveBeenCalled();
    expect(signal).not.toHaveBeenCalled();
  });

  it("trägt als Symbolknopf das label als Namen", () => {
    render(
      <Knopf nurSymbol symbol="▶" label="Run" onDruck={() => undefined} />,
    );

    expect(screen.getByRole("button", { name: "Run" })).toBeInTheDocument();
  });
});
