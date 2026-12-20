// Die Werkbank (docs/design/umsetzung.md K3, kapitel-1.md 2 und 3).
// `npm test -w e2e -- --project=iphone15 --grep "Werkbank"`.
import { expect, type Page, test } from "@playwright/test";

const hdl = (page: Page) => page.getByTestId("editor-hdl");
const line = (page: Page, text: string) =>
  hdl(page).locator(".cm-line").filter({ hasText: text });
const key = (page: Page, name: string) =>
  page
    .getByRole("toolbar", { name: "Keyboard row" })
    .getByRole("button", { name, exact: true });
const sheet = (page: Page) =>
  page.getByRole("region", { name: "Task, test and pins" });
const tab = (page: Page, name: string) =>
  sheet(page)
    .getByRole("group", { name: "Sheet" })
    .getByRole("button", { name, exact: true });
const status = (page: Page) => sheet(page).getByRole("status");

async function openXor(page: Page) {
  await page.goto("bauen/platine/01/werkbank/Xor");
  await expect(line(page, "CHIP Xor")).toBeVisible();
}

/** Ein Teil auf eine neue Zeile unter „PARTS:“. */
async function writePart(page: Page, code: string) {
  await line(page, "PARTS:").tap({ position: { x: 200, y: 10 } });
  await page.keyboard.press("Enter");
  await page.keyboard.type(code);
}

test("Werkbank erste Abweichung", async ({ page }) => {
  await openXor(page);
  await writePart(page, "Nand(a=a, b=b, out=out);");
  await key(page, "Test").tap();

  await expect(status(page)).toHaveText("Row 1 differs");
  await expect(sheet(page)).toHaveAttribute("data-stufe", "mittel");
  await expect(tab(page, "Test")).toHaveAttribute("aria-pressed", "true");
  const first = sheet(page).getByRole("row").nth(1);
  await expect(first).toBeInViewport({ ratio: 1 });
  await expect(first.locator('td[data-rolle="soll"]')).toHaveText(/0$/);
  await expect(first.locator('td[data-rolle="ist"]')).toHaveText(/1$/);
});

test("Werkbank Syntaxfehler", async ({ page }) => {
  await openXor(page);
  await line(page, "Replace this comment").selectText();
  await page.keyboard.type("    Nand(a=a, b=b, out=out)");

  await expect(hdl(page).locator(".cm-margin-note")).toBeVisible();
  // Die Leiste mit den Nummern steht neben dem Textfeld, nicht darin.
  await expect(page.locator(".cm-errorGutter")).toHaveText("14");

  await key(page, "Test").tap();
  await expect(status(page)).toContainText("Line 14:");
  await expect(sheet(page)).toHaveAttribute("data-stufe", "klein");
  await expect(
    sheet(page).getByRole("button", { name: "Go to the error" }),
  ).toBeVisible();
  await expect(sheet(page).locator('tr[data-zustand="rot"]')).toHaveCount(0);
});

test("Werkbank Pins", async ({ page }) => {
  await openXor(page);
  await writePart(page, "Or(a=a, b=b, out=out);");
  await key(page, "Hide keyboard").tap();
  await sheet(page).getByRole("button", { name: "Resize sheet" }).tap();
  await tab(page, "Pins").tap();

  const a = sheet(page).getByRole("button", { name: /^a(, latched)?$/ });
  const out = (value: number) =>
    sheet(page).getByRole("img", { name: `out: ${value}` });
  await expect(out(0)).toBeVisible();

  // Halten: 1, solange der Finger liegt, auch über den Puls hinaus.
  const box = await a.boundingBox();
  if (!box) throw new Error("Der Taster a ist nicht zu sehen");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(out(1)).toBeVisible();
  await page.waitForTimeout(900);
  await expect(out(1)).toBeVisible();
  await page.mouse.up();
  await expect(out(0)).toBeVisible({ timeout: 400 });

  // Doppeltipp: festgestellt.
  await a.tap();
  await a.tap();
  await expect(a).toHaveAccessibleName("a, latched");
  await expect(a).toHaveAttribute("data-fest", "true");
  await page.waitForTimeout(900);
  await expect(out(1)).toBeVisible();

  // Die Datei merkt es sich über einen Neustart hinaus.
  await page.reload();
  await sheet(page).getByRole("button", { name: "Resize sheet" }).tap();
  await expect(a).toHaveAccessibleName("a, latched");
  await expect(out(1)).toBeVisible();

  await sheet(page)
    .getByRole("button", { name: "↺ Release inputs 1" })
    .tap();
  await expect(a).toHaveAccessibleName("a");
  await expect(out(0)).toBeVisible();
});

test("Werkbank Fokus: nur das Werk, die Kapsel und das Ergebnis", async ({
  page,
}) => {
  await openXor(page);
  await page.getByRole("button", { name: "Focus mode" }).tap();
  await expect(page.getByRole("heading", { name: "Xor" })).toHaveCount(0);
  await expect(sheet(page)).toHaveCount(0);

  await page.getByRole("button", { name: "Test", exact: true }).tap();
  const result = page.getByRole("button", { name: /rows differ/ });
  await expect(result).toBeVisible();
  await result.tap();
  await expect(sheet(page)).toHaveAttribute("data-stufe", "klein");

  await page.getByRole("button", { name: "Leave focus mode" }).tap();
  await expect(page.getByRole("heading", { name: "Xor" })).toBeVisible();
});

test("Werkbank Menü: auf Vorlage zurücksetzen", async ({ page }) => {
  await openXor(page);
  await writePart(page, "Or(a=a, b=b, out=out);");
  await key(page, "Hide keyboard").tap();

  await page.getByRole("button", { name: "More" }).tap();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Reset to template …" })
    .tap();
  await page
    .getByRole("dialog", { name: "Reset to template" })
    .getByRole("button", { name: "Reset", exact: true })
    .tap();

  await expect(line(page, "Replace this comment")).toHaveCount(1);
  await expect(line(page, "Or(a=a")).toHaveCount(0);
});
