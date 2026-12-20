// What replaces the keyboard shortcuts (task K7): the Hack keyboard sheet, the
// address field and the sheet for a 16 bit word.
// `npm test -w e2e -- --project=iphone15 --grep "Hack-Tastatur"`.
import { expect, type Locator, type Page, test } from "@playwright/test";

const KEYBOARD_ADDRESS = 24576;

/** Longer than a sheet takes to slide in. */
const settled = (page: Page) => page.waitForTimeout(400);

/** Jumps to the address in the RAM panel and returns its value cell. */
async function ramCell(page: Page, address: number) {
  await page.goto("cpu");
  await page.getByRole("tab", { name: "RAM", exact: true }).tap();
  const ram = page.locator("article.panel.memory.RAM");
  const field = ram.getByRole("textbox", { name: "Address" });
  await expect(field).toHaveAttribute("inputmode", "numeric");
  await expect(field).toHaveAttribute("enterkeyhint", "go");
  await field.fill(String(address));
  await ram.getByRole("button", { name: "Jump", exact: true }).tap();
  return ram
    .locator("code:first-child")
    .filter({ hasText: new RegExp(`^\\s*${address}\\s*$`) })
    .locator("xpath=following-sibling::code[1]");
}

/**
 * Controls of the sheet that are too small to hit, make iOS zoom or stick out
 * of the screen.
 */
const tooSmall = (sheet: Locator) =>
  sheet.locator("button, input").evaluateAll((controls) =>
    controls
      .filter((control) => {
        const { width, height, left, right } = control.getBoundingClientRect();
        return (
          left < 0 ||
          right > window.innerWidth ||
          width < 43.5 ||
          height < 43.5 ||
          (control instanceof HTMLInputElement &&
            parseFloat(getComputedStyle(control).fontSize) < 16)
        );
      })
      .map((control) => control.outerHTML.slice(0, 120)),
  );

test("Hack-Tastatur: halten schreibt 65, loslassen 0", async ({ page }) => {
  const value = await ramCell(page, KEYBOARD_ADDRESS);
  await expect(value).toHaveText(/^0\s*$/);
  await page.getByRole("tab", { name: "Screen", exact: true }).tap();
  await page.getByRole("button", { name: "Keyboard", exact: true }).tap();
  const sheet = page.getByRole("dialog");
  await settled(page);

  await sheet.getByRole("button", { name: "A", exact: true }).hover();
  await page.mouse.down();
  // The sheet locks the page and a hidden memory list starts over at 0, so
  // show the RAM panel again underneath, while the key stays down.
  await page.getByRole("tab", { name: "RAM", exact: true }).dispatchEvent("click");
  await page
    .locator("article.panel.memory.RAM button[type=submit]")
    .dispatchEvent("click");
  await expect(value).toHaveText(/^65\s*$/);
  await page.mouse.up();
  await expect(value).toHaveText(/^0\s*$/);

  for (const layer of ["ABC", "123", "More"]) {
    await sheet.getByRole("button", { name: layer, exact: true }).tap();
    expect(await tooSmall(sheet.locator(".hack-keys")), layer).toEqual([]);
  }
});

test("Ein 16-Bit-Wert: Bitzeile, Zahlenfeld, Fertig", async ({ page }) => {
  const value = await ramCell(page, 3);
  await value.locator("div").tap();
  const sheet = page.getByRole("dialog");
  await settled(page);
  expect(await tooSmall(sheet)).toEqual([]);

  await sheet.getByRole("button", { name: "Bit 2", exact: true }).tap();
  await expect(value).toHaveText(/^4\s*$/);

  const field = sheet.getByRole("textbox", { name: "Value" });
  await field.fill("42");
  await sheet.getByRole("button", { name: "Done" }).tap();
  await expect(sheet).toHaveCount(0);
  await expect(value).toHaveText(/^42\s*$/);
});
