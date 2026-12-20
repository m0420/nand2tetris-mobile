import type { Page } from "@playwright/test";
import { ChipPage } from "./pages/ChipPage";

/** Schreibt `code` als Rumpf von Not in den Hardware-Simulator. */
export async function writeNot(page: Page, code: string): Promise<void> {
  await page.goto("bauen/werkzeug/chip");
  const chipPage = new ChipPage(page);
  await chipPage.selectProject("01");
  await chipPage.selectChip("Not");
  const hdl = page.getByTestId("editor-hdl");
  // The phone has no End key: a tap behind the text puts the cursor at the end.
  await hdl
    .locator(".cm-line")
    .filter({ hasText: "PARTS:" })
    .tap({ position: { x: 200, y: 10 } });
  await page.keyboard.press("Enter");
  await page.keyboard.type(code);
}

// The run controls sit in the dock, outside of the panel they belong to.
export const docked = (page: Page, tooltip: string) =>
  page.locator(`.dock-item:visible [data-tooltip="${tooltip}"]`);
