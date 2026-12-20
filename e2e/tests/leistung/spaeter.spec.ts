import { test } from "@playwright/test";

// Budgets of docs/architektur/qualitaet.md, section 8, that measure screens
// which do not exist yet. The tasks named here (docs/architektur/welle-0.md,
// section 3) write them.

// K3 for dragging the sheet, K6 for the staggered test lines.
test.fixme("L3 lange Frames: Übergang, Blatt-Ziehen, Staffelung", () => {});

// K3.
test.fixme("L4 Testlauf eines Kapitel-1-Chips bis 1 s", () => {});

// K6.
test.fixme("L5 Staffelung der Testzeilen bis 1,5 s", () => {});
