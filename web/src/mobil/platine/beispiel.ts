// Feste Fortschrittsstände für die Katalogzustände der Bildschirme.
import {
  emptyProgress,
  type ProgressData,
} from "@nand2tetris/components/stores/progress.store.js";
import { CHIP_PROJECTS } from "@nand2tetris/projects/base.js";

export const HEUTE = "2026-03-20";

const gruen = { passed: true, runs: 3, firstGreen: "2026-03-18" };

export const UNTERWEGS: ProgressData = {
  files: {
    "01/Not": gruen,
    "01/And": gruen,
    "01/Or": { passed: false, runs: 5 },
  },
  days: { "2026-03-11": 4, "2026-03-18": 2, "2026-03-19": 1, [HEUTE]: 3 },
  badges: { "first-green": "2026-03-18" },
  last: { project: "01", file: CHIP_PROJECTS["01"][2], at: 1 },
};

/** Lange nicht geübt. */
export const PAUSIERT: ProgressData = {
  ...UNTERWEGS,
  days: { "2026-03-01": 1, "2026-03-02": 1 },
};

export const KOMPLETT: ProgressData = {
  ...emptyProgress(),
  files: Object.fromEntries(
    CHIP_PROJECTS["01"].map((chip) => [`01/${chip}`, gruen]),
  ),
  days: { [HEUTE]: 1 },
  badges: { "first-green": "2026-03-18", gates: HEUTE },
};
