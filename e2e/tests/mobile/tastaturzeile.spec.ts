// Die Tastaturzeile und der HDL-Editor der Werkbank (kapitel-1.md 2).
// `npm test -w e2e -- --project=iphone15 --grep "Tastaturzeile"`.
import { expect, type Locator, type Page, test } from "@playwright/test";

const hdl = (page: Page) => page.getByTestId("editor-hdl");
const row = (page: Page) =>
  page.getByRole("toolbar", { name: "Keyboard row" });
const key = (page: Page, name: string) =>
  row(page).getByRole("button", { name, exact: true });
const line = (page: Page, text: string | RegExp) =>
  hdl(page).locator(".cm-line").filter({ hasText: text });
const lineNumber = (page: Page, number: string) =>
  page
    .locator(".cm-lineNumbers .cm-gutterElement:visible")
    .filter({ hasText: new RegExp(`^${number}$`) });

async function openXor(page: Page) {
  await page.goto("bauen/platine/01/werkbank/Xor");
  await expect(line(page, "CHIP Xor")).toBeVisible();
}

/** Ein Finger, der länger als ein langer Druck liegen bleibt. */
async function holdDown(page: Page, element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error("Das Element ist nicht zu sehen");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
}

test("Tastaturzeile: erscheint beim Tippen, schreibt und schließt", async ({
  page,
}) => {
  await openXor(page);
  await expect(row(page)).toHaveCount(0);

  // Ein Tipp hinter den Text setzt den Cursor ans Zeilenende.
  await line(page, "PARTS:").tap({ position: { x: 200, y: 10 } });
  await expect(row(page)).toBeVisible();
  const keys = row(page).getByRole("button");
  await expect(keys.first()).toHaveAccessibleName("Part +");
  await expect(keys.last()).toHaveAccessibleName("Hide keyboard");
  await expect(key(page, "Test")).toHaveCount(1);

  await page.keyboard.press("Enter");
  await key(page, "a").tap();
  await expect(line(page, /^\s*a$/)).toHaveCount(1);
  await expect(hdl(page)).toBeFocused();

  await key(page, "Hide keyboard").tap();
  await expect(row(page)).toHaveCount(0);
  await expect(hdl(page)).not.toBeFocused();
});

test("Tastaturzeile: Kopfkommentar, Bauteile und Randnotiz", async ({
  page,
}) => {
  await openXor(page);

  // Eingeklappt bis zur echten Zeile 9.
  const header = page.locator(".cm-header-comment");
  await expect(header).toHaveText("1–8 ▸ Header comment: Exclusive-or gate");
  await expect(line(page, "File name")).toHaveCount(0);
  await expect(lineNumber(page, "9")).toBeVisible();

  await line(page, "PARTS:").tap();
  for (const part of ["Nand", "Not"]) {
    await key(page, "Part +").tap();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: new RegExp(`^${part} `) })
      .tap();
  }
  await expect(line(page, "Replace this comment")).toHaveCount(0);
  await expect(line(page, "Nand(a= , b= , out= );")).toHaveCount(1);
  await expect(line(page, "Not(in= , out= );")).toHaveCount(1);
  await expect(page.locator(".cm-margin-note")).toBeVisible();

  await header.tap();
  await expect(line(page, "File name")).toHaveCount(1);
});

test("Tastaturzeile: Zeilenmenü über die Zeilennummer", async ({ page }) => {
  await openXor(page);

  await holdDown(page, lineNumber(page, "10"));
  const menu = page.getByRole("dialog", { name: "Line 10" });
  await expect(menu).toBeVisible();
  // Länger als ein Doppeltipp, in dem das Blatt noch keine Tipps annimmt.
  await page.waitForTimeout(400);
  await menu.getByRole("button", { name: "Duplicate" }).tap();

  await expect(menu).toHaveCount(0);
  await expect(line(page, "IN a, b;")).toHaveCount(2);
});

test("Tastaturzeile: die Zeilennummer antippen lässt die Tastatur offen", async ({
  page,
}) => {
  await openXor(page);
  await line(page, "PARTS:").tap({ position: { x: 200, y: 10 } });
  await expect(row(page)).toBeVisible();

  await lineNumber(page, "10").tap();

  await expect(hdl(page)).toBeFocused();
  await expect(row(page)).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => getSelection()?.toString().trim()))
    .toBe("IN a, b;");
});

test("Tastaturzeile: Alles auswählen auch mit Randnotiz am Ende", async ({
  page,
}) => {
  await openXor(page);
  await line(page, "PARTS:").tap({ position: { x: 200, y: 10 } });
  await page.keyboard.press("Enter");
  // Ohne „;“ steht die Notiz unter der letzten Zeile.
  await page.keyboard.type("Not(in=a, out=out)");
  await expect(page.locator(".cm-margin-note")).toBeVisible();

  const gewaehlt = await page.evaluate(() => {
    document.execCommand("selectAll");
    return getSelection()?.toString() ?? "";
  });

  expect(gewaehlt).toContain("CHIP Xor");
  expect(gewaehlt).toContain("Not(in=a, out=out)");
});

for (const [art, start] of [
  ["die Taste ▶", (page: Page) => key(page, "Test").tap()],
  [
    "ein langer Druck auf ⌄",
    (page: Page) => holdDown(page, key(page, "Hide keyboard")),
  ],
] as const) {
  test(`Tastaturzeile: ${art} testet und schließt`, async ({ page }) => {
    await openXor(page);
    await line(page, "PARTS:").tap({ position: { x: 200, y: 10 } });

    await start(page);

    await expect(row(page)).toHaveCount(0);
    await expect(hdl(page)).not.toBeFocused();
    await expect(page.getByRole("status")).toContainText("rows differ");
  });
}
