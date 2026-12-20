import { expect, type Page, test } from "@playwright/test";
import { ChipPage } from "../../src/pages/ChipPage";

const RIGHT = "Nand(a=in, b=in, out=out);";
// Always 1, so the second line of the test differs.
const WRONG = "Nand(a=in, b=false, out=out);";

const card = (page: Page, name: string) => page.getByRole("dialog", { name });
const run = (page: Page) =>
  page.locator('article._test_panel [data-tooltip="Run"]');

async function writeNot(page: Page, code: string): Promise<ChipPage> {
  await page.goto("chip");
  const chipPage = new ChipPage(page);
  await chipPage.selectProject("01");
  await chipPage.selectChip("Not");
  const hdl = page.getByTestId("editor-hdl");
  await hdl.getByText("Replace this comment").tap();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.type(code);
  return chipPage;
}

test("Abschluss-Karte nach dem ersten grünen Not", async ({ page }) => {
  const chipPage = await writeNot(page, RIGHT);
  await chipPage.testPanel.runTest();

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
  await chipPage.testPanel.reset();
  await chipPage.testPanel.runTest();
  await expect(page.locator("tr.diff-green")).toHaveCount(3);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("reduzierte Bewegung: Karte ohne Partikel", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const chipPage = await writeNot(page, RIGHT);
  await chipPage.testPanel.runTest();

  await expect(card(page, "Not built")).toBeVisible();
  await expect(page.getByTestId("particles")).toHaveCount(0);
  await expect(page.locator("tr.diff-green")).toHaveCount(3);
  await expect(page.locator("tr.diff-stagger")).toHaveCount(0);
});

test("Sprung zur erste Abweichung", async ({ page }) => {
  await writeNot(page, WRONG);
  await run(page).tap();

  const mismatch = page.locator("[data-diverged]");
  // The panel is too short to show the second row unless it is scrolled there.
  // Not 1: the edges may round to a fraction of a pixel.
  await expect(mismatch).toBeInViewport({ ratio: 0.99 });
  await expect(mismatch.locator("ins")).toHaveText("0");
  await expect(mismatch.locator("del")).toHaveText("1");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Schalter für Haptik und Animationen", async ({ page }) => {
  await page.goto("chip");
  await page.locator('[data-tooltip="Settings"]').first().tap();
  const haptics = page.getByRole("switch", { name: "Haptics" });
  const animations = page.getByRole("switch", { name: "Animations" });
  await expect(haptics).toBeChecked();
  await animations.tap();

  await page.reload();
  await page.locator('[data-tooltip="Settings"]').first().tap();
  await expect(haptics).toBeChecked();
  await expect(animations).not.toBeChecked();
});
