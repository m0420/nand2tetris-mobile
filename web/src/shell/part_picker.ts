import { isOk, Ok } from "@davidsouther/jiffies/result.ts";
import {
  BUILTIN_CHIP_PROJECTS,
  CHIP_PROJECTS,
} from "@nand2tetris/projects/base.js";
import {
  getBuiltinChip,
  hasBuiltinChip,
} from "@nand2tetris/simulator/chip/builtins/index.js";
import { HdlSignatures } from "../languages/hdl";

/**
 * The chips a project may use: the built in chips and the course chips of this
 * and earlier projects, followed by the user's own chips. In course order, and
 * never ranked by what might fit.
 */
export function allowedParts(project: string, current?: string): string[] {
  const number = Number.parseInt(project.replace(/\D/g, ""), 10);
  const course = (Object.keys(CHIP_PROJECTS) as (keyof typeof CHIP_PROJECTS)[])
    .filter((key) => Number.isNaN(number) || Number(key) <= number)
    .sort()
    .flatMap((key) => [...BUILTIN_CHIP_PROJECTS[key], ...CHIP_PROJECTS[key]]);
  // The HDL page registers the chips it finds in the project folder.
  const custom = Object.keys(HdlSignatures).filter(
    (name) => !hasBuiltinChip(name),
  );
  return [...course, ...custom].filter((name) => name !== current);
}

/** The chapter a course chip belongs to, a built in chip, or the user's own. */
export function partGroup(name: string): number | "builtin" | "own" {
  if (
    Object.values(BUILTIN_CHIP_PROJECTS).some((list) => list.includes(name))
  ) {
    return "builtin";
  }
  const project = Object.entries(CHIP_PROJECTS).find(([, list]) =>
    list.includes(name),
  );
  return project ? Number(project[0]) : "own";
}

/** The chip's interface with every connection left empty. */
export async function partSignature(name: string): Promise<string> {
  if (!hasBuiltinChip(name)) return HdlSignatures[name];
  const result = await getBuiltinChip(name);
  if (!isOk(result)) return HdlSignatures[name];
  const chip = Ok(result);
  const pins = [...chip.ins.entries(), ...chip.outs.entries()];
  chip.remove();
  return `${name}(${pins.map((pin) => `${pin.name}= `).join(", ")});`;
}
