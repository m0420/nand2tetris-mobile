import { isErr, Ok } from "@davidsouther/jiffies/result.ts";
import { CMP, Cmp } from "@nand2tetris/simulator/languages/cmp.js";

interface Diff {
  row: number;
  col: number;
  expected: string;
  given: string;
}

/** Whether an output cell satisfies its compare cell; `*` accepts anything. */
export function cellMatches(cmp: string, out: string): boolean {
  return cmp.trim().match(/^\*+$/) !== null || out === cmp;
}

function getDiffs(cmpData: Cmp, outData: Cmp): Diff[] {
  const diffs: Diff[] = [];

  for (let i = 0; i < Math.min(cmpData.length, outData.length); i++) {
    const cmpI = cmpData[i] ?? [];
    const outI = outData[i] ?? [];

    for (let j = 0; j < Math.max(cmpI.length, outI.length); j++) {
      const cmpJ = cmpI[j] ?? "";
      const outJ = outI[j] ?? "";
      if (!cellMatches(cmpJ, outJ)) {
        diffs.push({ row: i, col: j, expected: cmpJ, given: outJ });
      }
    }
  }
  return diffs;
}

export function compare(cmp: string, out: string) {
  const cmpResult = CMP.parse(cmp);
  const outResult = CMP.parse(out);

  if (isErr(cmpResult) || isErr(outResult)) {
    return false;
  }

  const cmpData = Ok(cmpResult);
  const outData = Ok(outResult);

  return getDiffs(cmpData, outData).length == 0;
}
