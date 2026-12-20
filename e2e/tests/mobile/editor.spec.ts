import { expect, type Page, test } from "@playwright/test";
import { ChipPage } from "../../src/pages/ChipPage";

const hdl = (page: Page) => page.getByTestId("editor-hdl");
const row = (page: Page) =>
  page.getByRole("toolbar", { name: "Keyboard row" });
const key = (page: Page, name: string) =>
  row(page).getByRole("button", { name, exact: true });
// The run controls sit in the dock, outside of the panel they belong to.
const docked = (page: Page, tooltip: string) =>
  page.locator(`.dock-item:visible [data-tooltip="${tooltip}"]`);
const segment = (page: Page, name: string) =>
  page.locator(".segments").getByRole("tab", { name, exact: true });

/**
 * Open a new line below "PARTS:". The phone has no End key, so a tap behind the
 * text puts the cursor at the end of the line.
 */
async function newPartLine(page: Page): Promise<void> {
  await hdl(page)
    .locator(".cm-line")
    .filter({ hasText: "PARTS:" })
    .tap({ position: { x: 200, y: 10 } });
  await page.keyboard.press("Enter");
}

/** Open Not.hdl and put the cursor on a new line for a part. */
async function openNot(page: Page): Promise<ChipPage> {
  await page.goto("bauen/werkzeug/chip");
  const chipPage = new ChipPage(page);
  await chipPage.selectProject("01");
  await chipPage.selectChip("Not");
  await newPartLine(page);
  return chipPage;
}

const KEYS: Record<string, string> = {
  "(": "Parentheses",
  "=": "Equals sign",
  ",": "Comma",
  ";": "Semicolon",
};

/** Type words on the keyboard and tap the symbols on the keyboard row. */
async function enter(page: Page, code: string): Promise<void> {
  for (const part of code.split(/([(){};=,])/)) {
    if (part === "") continue;
    if (KEYS[part]) await key(page, KEYS[part]).tap();
    // A typed ")" steps over the one the row has put in.
    else await page.keyboard.type(part);
  }
}

test("Not über die Tastaturzeile fertigschreiben", async ({ page }) => {
  await openNot(page);

  await enter(page, "Nand(a=in, b=in, out=out);");
  await expect(hdl(page)).toContainText("Nand(a=in, b=in, out=out);");

  await docked(page, "Run").tap();
  await expect(page.locator("body")).toContainText("Simulation successful");
});

test("Teil + fügt leere Anschlüsse ein", async ({ page }) => {
  await openNot(page);

  await key(page, "Part +").tap();
  const picker = page.getByRole("dialog", { name: "Insert part" });
  const part = (name: string) =>
    picker.getByRole("button", { name: new RegExp(`^${name} `) });
  await expect(part("Nand")).toBeVisible();
  await expect(part("HalfAdder")).toHaveCount(0);
  await picker.getByRole("textbox", { name: "Search parts" }).fill("nan");
  await part("Nand").tap();

  // The first part takes the place of the template's placeholder line.
  await expect(hdl(page)).toContainText("Nand(a= , b= , out= );");
  await expect(hdl(page)).not.toContainText("Replace this comment");
  // The cursor waits at the first connection, and the row is back.
  await expect(row(page)).toBeVisible();
  await page.keyboard.type("in");
  await expect(hdl(page)).toContainText("Nand(a= in, b= , out= );");

  await key(page, "Undo").tap();
  await expect(hdl(page)).not.toContainText("a= in");
});

test("kein Monaco auf dem iPhone", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));

  for (const path of ["bauen/werkzeug/chip", "bauen/werkzeug/asm"]) {
    await page.goto(path);
    await expect(page.locator(".cm-editor").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
  }

  expect(requests.filter((url) => /monaco/i.test(url))).toEqual([]);
});

test("Hervorhebung von Testzeile und Fehlerzeile", async ({ page }) => {
  const chipPage = await openNot(page);
  const testPanel = page.locator("article._test_panel");

  await docked(page, "Step").tap();
  await segment(page, "Test").tap();
  await expect(
    testPanel.getByTestId("editor-tst").locator(".highlight").first(),
  ).toBeVisible();

  await segment(page, "HDL").tap();
  await newPartLine(page);
  await enter(page, "Nand(;");

  await expect(hdl(page).locator(".cm-errorLine")).toContainText("Nand(;");
  await expect(hdl(page).locator(".cm-margin-note")).toBeVisible();

  await segment(page, "Pins").tap();
  await chipPage.expectSyntaxError();
});
