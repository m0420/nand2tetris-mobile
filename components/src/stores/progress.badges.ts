import { CHIP_PROJECTS, VM_PROJECTS } from "@nand2tetris/projects/base.js";
import type { ProgressData } from "./progress.store.js";

/**
 * The files that make up each project, keyed by two digit project number.
 * Projects 9 to 11 have no fixed set of tests, so they are not listed.
 */
export const PROJECT_FILES: Record<string, string[]> = {
  "01": CHIP_PROJECTS["01"],
  "02": CHIP_PROJECTS["02"],
  "03": CHIP_PROJECTS["03"],
  "04": ["Mult", "FillAutomatic"],
  "05": CHIP_PROJECTS["05"],
  "06": ["Add", "Max", "Rect", "Pong"],
  "07": VM_PROJECTS["07"],
  "08": VM_PROJECTS["08"],
  "12": ["ArrayTest", "MathTest", "MemoryTest"],
};

export type FileStatus = "open" | "red" | "green";

export function fileStatus(
  progress: ProgressData,
  project: string,
  file: string,
): FileStatus {
  const entry = progress.files[`${project}/${file}`];
  if (!entry) return "open";
  return entry.passed ? "green" : "red";
}

/** True when every file of the project is green. */
export function projectComplete(
  progress: ProgressData,
  project: string,
): boolean {
  return (
    PROJECT_FILES[project]?.every(
      (file) => fileStatus(progress, project, file) === "green",
    ) ?? false
  );
}

export interface Badge {
  /** The interface names each badge after its id, in its own language. */
  id: string;
  earned: (progress: ProgressData, bestStreak: number) => boolean;
}

const isGreen = (project: string, file: string) => (progress: ProgressData) =>
  fileStatus(progress, project, file) === "green";

const isComplete = (project: string) => (progress: ProgressData) =>
  projectComplete(progress, project);

const anyGreenIn = (project: string) => (progress: ProgressData) =>
  Object.entries(progress.files).some(
    ([key, entry]) => key.startsWith(`${project}/`) && entry.passed,
  );

/** In the order of the course. */
export const BADGES: Badge[] = [
  {
    id: "first-green",
    earned: (progress) =>
      Object.values(progress.files).some((entry) => entry.passed),
  },
  {
    id: "gates",
    earned: isComplete("01"),
  },
  { id: "alu", earned: isGreen("02", "ALU") },
  { id: "ram16k", earned: isGreen("03", "RAM16K") },
  {
    id: "hack-program",
    earned: (progress) =>
      isGreen("04", "Mult")(progress) ||
      isGreen("04", "FillAutomatic")(progress),
  },
  { id: "cpu", earned: isGreen("05", "CPU") },
  { id: "computer", earned: isGreen("05", "Computer") },
  { id: "assembler", earned: isComplete("06") },
  { id: "vm-1", earned: isComplete("07") },
  { id: "vm-2", earned: isComplete("08") },
  { id: "compiler-1", earned: anyGreenIn("10") },
  { id: "compiler-2", earned: anyGreenIn("11") },
  { id: "os", earned: isComplete("12") },
  {
    id: "streak-7",
    earned: (_progress, bestStreak) => bestStreak >= 7,
  },
];
