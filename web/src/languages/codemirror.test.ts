import { classHighlighter, highlightTree } from "@lezer/highlight";
import { describe, expect, it } from "vitest";
import { CODEMIRROR_LANGUAGES } from "./codemirror";

const highlight = (language: string, code: string) => {
  const tokens: [string, string][] = [];
  const tree = CODEMIRROR_LANGUAGES[language]?.parser.parse(code);
  if (tree) {
    highlightTree(tree, classHighlighter, (from, to, classes) => {
      tokens.push([code.slice(from, to), classes.replace("tok-", "")]);
    });
  }
  return tokens;
};

describe("CodeMirror languages", () => {
  it("tells HDL keywords from chips, nested comments and unknown characters", () => {
    expect(highlight("hdl", "CHIP x { Nand(a=b); /* /* */ PARTS */ ?")).toEqual(
      [
        ["CHIP", "keyword"],
        ["Nand", "typeName"],
        ["=", "operator"],
        ["/* /* */ PARTS */", "comment"],
        ["?", "invalid"],
      ],
    );
  });

  it("does not mark the last character of a line still being typed", () => {
    expect(highlight("hdl", "Nand(a=b); /")).toEqual([
      ["Nand", "typeName"],
      ["=", "operator"],
    ]);
    expect(highlight("hdl", 'Nand(a=b); "')).toEqual([
      ["Nand", "typeName"],
      ["=", "operator"],
    ]);
    // What can never be valid stays marked.
    expect(highlight("hdl", "Nand(a=b); /x")).toContainEqual(["/", "invalid"]);
    expect(highlight("hdl", "Nand(a=b); ?")).toContainEqual(["?", "invalid"]);
  });

  it("colors TST", () => {
    expect(highlight("tst", "set in %B01, // x")).toEqual([
      ["set", "keyword"],
      ["%B01", "number"],
      ["// x", "comment"],
    ]);
  });

  it("colors ASM symbols", () => {
    expect(highlight("asm", "(LOOP) @LOOP // back")).toEqual([
      ["(", "operator"],
      ["LOOP", "keyword"],
      [")", "operator"],
      ["@", "operator"],
      ["LOOP", "keyword"],
      ["// back", "comment"],
    ]);
  });

  it("colors VM and Jack", () => {
    expect(highlight("vm", "if-goto END push 7")).toEqual([
      ["if-goto", "keyword"],
      ["push", "keyword"],
      ["7", "number"],
    ]);
    expect(highlight("jack", 'let s = "do";')).toEqual([
      ["let", "keyword"],
      ['"do"', "string"],
    ]);
  });
});
