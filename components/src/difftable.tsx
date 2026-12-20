import { display } from "@davidsouther/jiffies/display.ts";
import { range } from "@davidsouther/jiffies/range.ts";
import { Err, isErr, Ok } from "@davidsouther/jiffies/result.ts";
import { CMP } from "@nand2tetris/simulator/languages/cmp.js";
import {
  CSSProperties,
  ReactElement,
  ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cellMatches } from "./compare.js";

/** Delay between two rows turning green. */
export const STAGGER_STEP_MS = 30;
/** How long one row takes to turn green. */
export const STAGGER_FADE_MS = 150;
const STAGGER_TOTAL_MS = 1500;
/** More rows than this would not finish turning green in time. */
export const STAGGER_ROWS =
  Math.floor((STAGGER_TOTAL_MS - STAGGER_FADE_MS) / STAGGER_STEP_MS) + 1;

/** The number of rows up to the last one above the bottom of the view. */
function rowsAboveFold(table: HTMLTableElement): number {
  const scroller = table.closest("main")?.getBoundingClientRect().bottom;
  const bottom = Math.min(window.innerHeight, scroller || window.innerHeight);
  let count = table.rows.length;
  while (
    count > 0 &&
    table.rows[count - 1].getBoundingClientRect().top >= bottom
  )
    count -= 1;
  // None is in view, so which ones animate does not matter.
  return count || table.rows.length;
}

/**
 * The compare file, with the actual output next to every value it misses.
 * `green` colors a passed table, row after row if `stagger` is set. `onDiverge`
 * is called when a run shows its first mismatch, which then scrolls into view.
 */
export const DiffTable = ({
  className = "",
  out,
  cmp,
  zeroState,
  summary,
  green = false,
  stagger = false,
  onDiverge,
}: {
  out: string;
  cmp: string;
  className?: string;
  zeroState?: ReactElement;
  summary?: (failures: number) => ReactNode;
  green?: boolean;
  stagger?: boolean;
  onDiverge?: () => void;
}) => {
  const output = useMemo(() => CMP.parse(out), [out]);
  const compare = useMemo(() => CMP.parse(cmp), [cmp]);

  const cmpData = isErr(compare) ? [] : Ok(compare);
  const outData = isErr(output) ? [] : Ok(output);
  let failures = 0;
  const table = range(0, Math.min(cmpData.length, outData.length)).map((i) => {
    const cmpI = cmpData[i] ?? [];
    const outI = outData[i] ?? [];
    return range(0, Math.max(cmpI.length, outI.length)).map((j) => {
      const cell = { cmp: cmpI[j] ?? "", out: outI[j] ?? "" };
      const pass = cellMatches(cell.cmp, cell.out);
      if (!pass) {
        failures += 1;
      }
      return { ...cell, pass };
    });
  });
  const diverged = table.findIndex((row) => row.some(({ pass }) => !pass));

  const tableRef = useRef<HTMLTableElement>(null);

  // Only new output can diverge: a table shown again, or a compare file loaded
  // next to old output, is not news.
  const wasDiverged = useRef(diverged >= 0);
  const [jump, setJump] = useState(0);
  useLayoutEffect(() => {
    if (onDiverge && diverged >= 0 && !wasDiverged.current) {
      setJump((n) => n + 1);
      onDiverge();
    }
    wasDiverged.current = diverged >= 0;
  }, [out]);
  // A render later, when the caller has brought the table on screen.
  useLayoutEffect(() => {
    if (jump === 0) return;
    tableRef.current
      ?.querySelector("[data-diverged]")
      ?.scrollIntoView?.({ block: "center", inline: "nearest" });
  }, [jump]);

  // The rows that turn green one after the other end here.
  const [end, setEnd] = useState(0);
  useLayoutEffect(() => {
    setEnd(
      green && stagger && tableRef.current
        ? rowsAboveFold(tableRef.current)
        : 0,
    );
  }, [green, stagger, table.length]);
  const start = Math.max(0, end - STAGGER_ROWS);

  if (isErr(output)) {
    return (
      <details>
        <summary>Failed to parse output</summary>
        <pre>{display(Err(output))}</pre>
        <code>
          <pre>{out}</pre>
        </code>
      </details>
    );
  }

  if (isErr(compare)) {
    return (
      <details>
        <summary>Failed to parse compare</summary>
        <code>
          <pre>{display(Err(compare))}</pre>
          <pre>{cmp}</pre>
        </code>
      </details>
    );
  }

  return (
    <div className={"scroll-x " + className}>
      {failures > 0 &&
        (summary?.(failures) ?? (
          <p>
            {failures} failure{failures === 1 ? "" : "s"}
          </p>
        ))}
      {table.length > 0 ? (
        <table
          ref={tableRef}
          className="DiffTable"
          style={{
            fontFamily: "var(--font-family-monospace)",
            marginBottom: "none",
          }}
        >
          <tbody>
            {table.map((row, i) => {
              const failed = row.some(({ pass }) => !pass);
              const animated = green && i >= start && i < end;
              return (
                <tr
                  key={i}
                  className={[
                    failed ? "diff-fail" : "",
                    green ? "diff-green" : "",
                    animated ? "diff-stagger" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={
                    animated
                      ? ({
                          "--delay": `${(i - start) * STAGGER_STEP_MS}ms`,
                          "--fade": `${STAGGER_FADE_MS}ms`,
                        } as CSSProperties)
                      : undefined
                  }
                >
                  {row.map(({ cmp, out, pass }, j) =>
                    pass ? (
                      <td key={j}>{cmp}</td>
                    ) : (
                      // Expected and actual side by side.
                      <td
                        key={j}
                        className="diff-cell"
                        data-diverged={
                          i === diverged &&
                          j === row.findIndex(({ pass }) => !pass)
                            ? true
                            : undefined
                        }
                        style={{ whiteSpace: "nowrap" }}
                      >
                        <ins>{cmp}</ins> <del>{out}</del>
                      </td>
                    ),
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        (zeroState ?? <p>Execute test script to compare output.</p>)
      )}
    </div>
  );
};
