import {
  BUILTIN_CHIP_PROJECTS,
  CHIP_PROJECTS,
} from "@nand2tetris/projects/base.js";
import { describe, expect, it } from "vitest";
import { registerCustomChip, resetCustomChips } from "../languages/hdl";
import { allowedParts, partSignature } from "./part_picker";

describe("part picker", () => {
  it("leaves every connection empty", async () => {
    expect(await partSignature("Nand")).toBe("Nand(a= , b= , out= );");
    expect(await partSignature("Mux16")).toBe("Mux16(a= , b= , sel= , out= );");
  });

  it("offers no chips from later projects", () => {
    const parts = allowedParts("01");
    expect(parts).toContain("Nand");
    for (const project of ["02", "03", "05"] as const) {
      for (const name of [
        ...BUILTIN_CHIP_PROJECTS[project],
        ...CHIP_PROJECTS[project],
      ]) {
        expect(parts).not.toContain(name);
      }
    }
  });

  it("offers chips of earlier projects, but not the one being built", () => {
    const parts = allowedParts("02", "FullAdder");
    expect(parts).toContain("Xor");
    expect(parts).toContain("HalfAdder");
    expect(parts).not.toContain("FullAdder");
  });

  it("offers the user's own chips", async () => {
    registerCustomChip("Mine", "Mine(x= , y= );");
    expect(allowedParts("01")).toContain("Mine");
    expect(await partSignature("Mine")).toBe("Mine(x= , y= );");
    resetCustomChips();
  });
});
