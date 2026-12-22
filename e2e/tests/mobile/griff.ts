import { expect, type Page } from "@playwright/test";

/**
 * Tippt den Griff des Werkbank-Blatts und wartet, bis es in `stufe` ruht. Wer im
 * Gleiten weitertippt, trifft ein bewegtes Ziel: Playwright rollt dann bei jedem
 * neuen Versuch selbst am Blatt und verstellt dessen Stufe.
 */
export async function tippeGriff(page: Page, stufe: "mittel" | "gross") {
  await page.getByRole("button", { name: "Resize sheet" }).tap();
  await expect(
    page.locator(`[data-art="dauer"][data-stufe="${stufe}"]`),
  ).not.toHaveAttribute("data-bewegt");
}
