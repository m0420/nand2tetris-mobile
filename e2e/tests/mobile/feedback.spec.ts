import { expect, type Page, test } from "@playwright/test";
import { docked, writeNot } from "../../src/write_not";

const RIGHT = "Nand(a=in, b=in, out=out);";
// Always 1, so the second line of the test differs.
const WRONG = "Nand(a=in, b=false, out=out);";

const card = (page: Page, name: string) => page.getByRole("dialog", { name });
const run = (page: Page) => docked(page, "Run");
const segment = (page: Page, name: string) =>
  page.locator(".segments").getByRole("tab", { name, exact: true });

test("Abschluss-Karte nach dem ersten grünen Not", async ({ page }) => {
  await writeNot(page, RIGHT);
  await run(page).tap();

  const built = card(page, "Not built");
  await expect(built).toContainText("From now on it plugs into Or, Xor, Mux");
  await expect(built.getByTestId("particles")).toHaveCount(1);
  await expect(page.locator("tr.diff-stagger")).toHaveCount(3);

  // The card does not block the page, and the badge follows it.
  await built.getByRole("button", { name: "Continue" }).tap();
  await expect(card(page, "Erstes Grün")).toBeVisible();
  await card(page, "Erstes Grün")
    .getByRole("button", { name: "Continue" })
    .tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Passing again is no news.
  await docked(page, "Reset").tap();
  await expect(page.locator("tr.diff-green")).toHaveCount(0);
  await run(page).tap();
  await expect(page.locator("tr.diff-green")).toHaveCount(3);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("reduzierte Bewegung: Karte ohne Partikel", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await writeNot(page, RIGHT);
  await run(page).tap();

  await expect(card(page, "Not built")).toBeVisible();
  await expect(page.getByTestId("particles")).toHaveCount(0);
  await expect(page.locator("tr.diff-green")).toHaveCount(3);
  await expect(page.locator("tr.diff-stagger")).toHaveCount(0);
});

test("Run aus HDL: Test kommt nach vorn, Tabelle grün", async ({ page }) => {
  await writeNot(page, RIGHT);
  await expect(segment(page, "HDL")).toHaveAttribute("aria-selected", "true");
  await run(page).tap();

  await expect(segment(page, "Test")).toHaveAttribute("aria-selected", "true");
  const green = page.locator("tr.diff-green");
  await expect(green).toHaveCount(3);
  await expect(green.first()).toBeInViewport();
});

test("Sprung zur erste Abweichung", async ({ page }) => {
  await writeNot(page, WRONG);
  await segment(page, "Pins").tap();
  await run(page).tap();
  await expect(segment(page, "Test")).toHaveAttribute("aria-selected", "true");

  const mismatch = page.locator("[data-diverged]");
  // Not 1: the edges may round to a fraction of a pixel.
  await expect(mismatch).toBeInViewport({ ratio: 0.99 });
  await expect(mismatch.locator("ins")).toHaveText("0");
  await expect(mismatch.locator("del")).toHaveText("1");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Schalter für Haptik und Animationen", async ({ page }) => {
  await page.goto("ich");
  const haptics = page.getByRole("switch", { name: "Haptics" });
  const animations = page.getByRole("switch", { name: "Animations" });
  await expect(haptics).toBeChecked();
  await animations.tap();

  await page.reload();
  await expect(haptics).toBeChecked();
  await expect(animations).not.toBeChecked();
});
