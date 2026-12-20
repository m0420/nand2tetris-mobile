import { expect, type Page } from "@playwright/test";

/** Schreibt `code` als Rumpf von Not in die Werkbank von Kapitel 1. */
export async function writeNot(page: Page, code: string): Promise<void> {
  await page.goto("bauen/platine/01/werkbank/Not");
  const hdl = page.getByTestId("editor-hdl");
  const parts = hdl.locator(".cm-line").filter({ hasText: "PARTS:" });
  await expect(parts).toBeVisible();
  // The phone has no End key: a tap behind the text puts the cursor at the end.
  await parts.tap({ position: { x: 200, y: 10 } });
  await page.keyboard.press("Enter");
  await page.keyboard.type(code);
}

/** Die Taste „Test“ der Tastaturzeile: übersetzt und lässt den Test laufen. */
export const testen = (page: Page) =>
  page
    .getByRole("toolbar", { name: "Keyboard row" })
    .getByRole("button", { name: "Test", exact: true })
    .tap();

/** Das Blatt mit Aufgabe, Test und Pins. */
export const blatt = (page: Page) =>
  page.getByRole("region", { name: "Task, test and pins" });
