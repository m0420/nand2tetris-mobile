import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DiffTable, STAGGER_ROWS } from "./difftable";

const table = (rows: number, value = "0") =>
  Array.from({ length: rows }, () => `| ${value} |`).join("\n");

describe("DiffTable", () => {
  it("reports the first mismatch of a run once", () => {
    const onDiverge = vi.fn();
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const cmp = table(3);
    const view = (out: string) => (
      <DiffTable cmp={cmp} out={out} onDiverge={onDiverge} />
    );

    const { rerender } = render(view(table(1)));
    expect(onDiverge).not.toHaveBeenCalled();
    rerender(view(`${table(1)}\n${table(1, "1")}`));
    rerender(view(`${table(1)}\n${table(2, "1")}`));

    expect(onDiverge).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("does not report a mismatch that was there before it appeared", () => {
    const onDiverge = vi.fn();
    render(
      <DiffTable cmp={table(1)} out={table(1, "1")} onDiverge={onDiverge} />,
    );
    expect(onDiverge).not.toHaveBeenCalled();
  });

  it("staggers no more rows than finish in time", () => {
    const rows = STAGGER_ROWS + 5;
    const { container } = render(
      <DiffTable cmp={table(rows)} out={table(rows)} green stagger />,
    );

    expect(container.querySelectorAll("tr.diff-green")).toHaveLength(rows);
    const staggered =
      container.querySelectorAll<HTMLTableRowElement>("tr.diff-stagger");
    expect(staggered).toHaveLength(STAGGER_ROWS);
    const last = staggered[staggered.length - 1].style;
    expect(
      parseInt(last.getPropertyValue("--delay"), 10) +
        parseInt(last.getPropertyValue("--fade"), 10),
    ).toBeLessThanOrEqual(1500);
  });
});
