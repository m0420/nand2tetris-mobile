import { expect, type Page, test } from "@playwright/test";
import { ChipPage } from "../../src/pages/ChipPage";

const hdl = (page: Page) => page.getByTestId("editor-hdl");
const symbols = (page: Page) =>
  page.getByRole("toolbar", { name: "Symbols" });
const symbol = (page: Page, name: string) =>
  symbols(page).getByRole("button", { name, exact: true });
// The run controls sit in the dock, outside of the panel they belong to.
const docked = (page: Page, tooltip: string) =>
  page.locator(`.dock-item:visible [data-tooltip="${tooltip}"]`);
const segment = (page: Page, name: string) =>
  page.locator(".segments").getByRole("tab", { name, exact: true });

/** Open Not.hdl and put the cursor on a new line below the placeholder. */
async function openNot(page: Page): Promise<ChipPage> {
  await page.goto("chip");
  const chipPage = new ChipPage(page);
  await chipPage.selectProject("01");
  await chipPage.selectChip("Not");
  await hdl(page).getByText("Replace this comment").tap();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  return chipPage;
}

/** Type words on the keyboard and tap every symbol on the bar. */
async function enter(page: Page, code: string): Promise<void> {
  for (const part of code.split(/([(){};=,])/)) {
    if (part === "") continue;
    if (/^[(){};=,]$/.test(part)) await symbol(page, part).tap();
    else await page.keyboard.type(part);
  }
}

test("Not über Symbolleiste fertigschreiben", async ({ page }) => {
  await openNot(page);

  await enter(page, "Nand(a=in, b=in, out=out);");
  await expect(hdl(page)).toContainText("Nand(a=in, b=in, out=out);");

  await docked(page, "Run").tap();
  await expect(page.locator("body")).toContainText("Simulation successful");
});

test("Teil + fügt leere Anschlüsse ein", async ({ page }) => {
  await openNot(page);

  await symbols(page).getByRole("button", { name: "Part +" }).tap();
  const picker = page.getByRole("dialog");
  await expect(picker.getByRole("button", { name: "Nand" })).toBeVisible();
  await expect(picker.getByRole("button", { name: "HalfAdder" })).toHaveCount(0);
  await picker.getByRole("searchbox").fill("nan");
  await picker.getByRole("button", { name: "Nand" }).tap();

  await expect(hdl(page)).toContainText("Nand(a= , b= , out= );");
  // The cursor waits at the first connection, and the bar is back.
  await expect(symbols(page)).toBeVisible();
  await page.keyboard.type("in");
  await expect(hdl(page)).toContainText("Nand(a= in, b= , out= );");

  await symbol(page, "Undo").tap();
  await expect(hdl(page)).not.toContainText("a= in");
});

test("kein Monaco auf dem iPhone", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));

  for (const path of ["chip", "asm"]) {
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
  await hdl(page).getByText("Replace this comment").tap();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await enter(page, "Nand(;");

  await expect(hdl(page).locator(".cm-errorLine")).toContainText("Nand(;");
  await expect(page.locator(".ErrorPanel")).toContainText("Line");

  await segment(page, "Pins").tap();
  await chipPage.expectSyntaxError();
});
