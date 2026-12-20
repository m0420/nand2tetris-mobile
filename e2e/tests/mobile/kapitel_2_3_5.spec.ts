import { expect, type Page, test } from "@playwright/test";

// H2: Die Platinen der Kapitel 2, 3 und 5 zeigen ihre Chips, und jeder Chip
// öffnet die Werkbank mit seinem Namen als Titel.

const chip = (page: Page, kapitel: string, name: RegExp) =>
  page
    .locator(`[data-schicht="platine/${kapitel}"]`)
    .getByRole("button", { name });

test("Platine Kapitel 3: PC öffnet die Werkbank mit Titel PC", async ({
  page,
}) => {
  await page.goto("bauen/platine/03");
  await chip(page, "03", /^PC, /).tap();
  await expect(page).toHaveURL(/\/bauen\/platine\/03\/werkbank\/PC/);
  await expect(page.locator("header").getByText("PC", { exact: true })).toBeVisible();
});
