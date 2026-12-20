import { expect, type Page, test } from "@playwright/test";
import { blatt, testen, writeNot } from "../../src/write_not";

const RIGHT = "Nand(a=in, b=in, out=out);";
// Always 1, so the second line of the test differs.
const WRONG = "Nand(a=in, b=false, out=out);";

const card = (page: Page, name: string) => page.getByRole("dialog", { name });
const status = (page: Page) => blatt(page).getByRole("status");

test("Abschluss-Karte nach dem ersten grünen Not", async ({ page }) => {
  await writeNot(page, RIGHT);
  await testen(page);

  const built = card(page, "Not built");
  await expect(built).toContainText("From now on it plugs into Or, Xor, Mux");
  await expect(built.getByTestId("particles")).toHaveCount(1);

  // The card does not block the page, and the badge follows it.
  await built.getByRole("button", { name: "Continue" }).tap();
  await expect(card(page, "Erstes Grün")).toBeVisible();
  await card(page, "Erstes Grün")
    .getByRole("button", { name: "Continue" })
    .tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Passing again is no news.
  await blatt(page).getByRole("button", { name: "Run all tests" }).tap();
  await expect(status(page)).toContainText("All 2 rows match");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("reduzierte Bewegung: Karte ohne Partikel", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await writeNot(page, RIGHT);
  await testen(page);

  await expect(card(page, "Not built")).toBeVisible();
  await expect(page.getByTestId("particles")).toHaveCount(0);
  await expect(status(page)).toContainText("All 2 rows match");
});

test("Test aus dem HDL: Blatt zeigt das Ergebnis", async ({ page }) => {
  await writeNot(page, RIGHT);
  await testen(page);

  await expect(status(page)).toContainText("All 2 rows match");
  await expect(
    blatt(page)
      .getByRole("group", { name: "Sheet" })
      .getByRole("button", { name: "Test", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(blatt(page).getByRole("row").nth(1)).toBeInViewport();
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
