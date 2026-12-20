import { expect, type Page, test } from "@playwright/test";
import { docked, writeNot } from "../../src/write_not";

// Platine und Ich (K5): Der Fortschritt aus den Werkzeugen kommt an.

const dialog = (page: Page, name: string) =>
  page.getByRole("dialog", { name, exact: true });
const tab = (page: Page, name: string) =>
  page.locator("nav[data-leiste]").getByRole("button", { name, exact: true });
const chip = (page: Page, name: RegExp) =>
  page.locator('[data-schicht="platine/01"]').getByRole("button", { name });

test("Platine nach Not: grün, Abzeichen Erstes Grün und Serie 1", async ({
  page,
}) => {
  await writeNot(page, "Nand(a=in, b=in, out=out);");
  await docked(page, "Run").tap();
  for (const name of ["Not built", "Erstes Grün"]) {
    await dialog(page, name).getByRole("button", { name: "Continue" }).tap();
  }

  await page.goto("bauen/platine/01");
  await expect(chip(page, /Not, built/)).toBeVisible();
  // Weiter geht es mit dem nächsten offenen Chip.
  await expect(chip(page, /^And, next/)).toBeVisible();
  await expect(chip(page, /^Continue with And$/)).toBeVisible();

  await tab(page, "Me").tap();
  await expect(
    page.getByRole("img", { name: "Erstes Grün, earned" }),
  ).toBeVisible();
  await expect(page.getByText("1 day in a row", { exact: true })).toBeVisible();
});

test("Platine: Nand ausprobieren, langer Druck zeigt die Vorschau", async ({
  page,
}) => {
  await page.goto("bauen/platine/01");
  await chip(page, /^Nand, built in/).tap();
  const nand = dialog(page, "Nand");
  const aktuell = nand.locator("tr[aria-current]");
  await expect(aktuell).toHaveText("001");
  for (const eingang of ["a", "b"]) {
    await nand.getByRole("button", { name: eingang, exact: true }).tap();
  }
  await expect(aktuell).toHaveText("110");
  await nand.getByRole("button", { name: "Done" }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await chip(page, /^Xor, /).scrollIntoViewIfNeeded();
  const mitte = await chip(page, /^Xor, /).boundingBox();
  if (!mitte) throw new Error("Xor hat keinen Platz");
  await page.mouse.move(mitte.x + mitte.width / 2, mitte.y + mitte.height / 2);
  await page.mouse.down();
  await expect(dialog(page, "Xor")).toBeVisible();
  await page.mouse.up();
  await expect(dialog(page, "Xor")).toContainText("Test runs");
  // Der lange Druck öffnet die Werkbank nicht.
  await expect(page).toHaveURL(/\/bauen\/platine\/01$/);
  await dialog(page, "Xor").getByRole("button", { name: "Open" }).tap();
  await expect(page).toHaveURL(/\/bauen\/platine\/01\/werkbank\/Xor$/);
});

test("Hervorhebung: Code-Namen und Fachbegriffe ohne sichtbare Marken", async ({
  page,
}) => {
  await page.goto("bauen/platine/01");
  await chip(page, /^Nand, built in/).tap();
  const nand = dialog(page, "Nand");
  await expect(nand.locator("code", { hasText: /^Nand$/ }).first()).toBeVisible();
  await expect(nand.locator("b", { hasText: /^gates$/ }).first()).toBeAttached();
  await expect(nand).not.toContainText(/[`*]/);
  // Ein Code-Name ist so groß wie sein Satz, nicht wie Picos `code`.
  const groesse = (el: Element) => getComputedStyle(el).fontSize;
  const name = nand.locator("code").first();
  expect(await name.evaluate(groesse)).toBe(
    await name.locator("..").evaluate(groesse),
  );
});
