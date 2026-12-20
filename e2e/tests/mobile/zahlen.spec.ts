// Zahlen und Innenleben (docs/aufgaben/h-hardware-simulator.md, H4).
// `npm test -w e2e -- --project=iphone15 --grep "Zahlenblock Not16|Bauteile"`.
import { expect, type Page, test } from "@playwright/test";

const zeile = (page: Page, text: string) =>
  page.getByTestId("editor-hdl").locator(".cm-line").filter({ hasText: text });
const blatt = (page: Page) =>
  page.getByRole("region", { name: "Task, test and pins" });

async function oeffne(page: Page, chip: string) {
  await page.goto(`bauen/platine/01/werkbank/${chip}`);
  await expect(zeile(page, `CHIP ${chip}`)).toBeVisible();
}

async function zeigePins(page: Page) {
  await blatt(page).getByRole("button", { name: "Resize sheet" }).tap();
  await blatt(page)
    .getByRole("group", { name: "Sheet" })
    .getByRole("button", { name: "Pins", exact: true })
    .tap();
}

test("Zahlenblock Not16", async ({ page }) => {
  await oeffne(page, "Not16");
  // Mit leerer Datei bliebe der Ausgang immer 0.
  await page.getByRole("button", { name: "More" }).tap();
  await page.getByRole("button", { name: "Try the built-in Not16" }).tap();
  await zeigePins(page);
  const pins = blatt(page);
  const bit = (name: string, i: number) =>
    pins.getByRole("button", { name: `${name}[${i}]`, exact: true });
  const wert = (text: string) =>
    pins.getByRole("button", { name: `in = ${text}`, exact: true });

  // Not16.tst gibt in und out binär aus: Das Format des Chips folgt ihm.
  await expect(wert("0000000000000000")).toBeVisible();
  await bit("in", 0).tap();
  await expect(wert("0000000000000001")).toBeVisible();
  await pins
    .getByRole("group", { name: "Number format" })
    .getByRole("button", { name: "Hex" })
    .tap();
  await expect(wert("0x0001")).toBeVisible();

  await wert("0x0001").tap();
  const block = page.getByRole("dialog", { name: "in[16]" });
  for (let i = 0; i < 4; i++) {
    await block.getByRole("button", { name: "F", exact: true }).tap();
  }
  // Eigene Tasten: Kein Feld hat den Fokus, das die iOS-Tastatur holte.
  await expect(block.locator("input, textarea")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      document.activeElement?.matches("input, textarea, [contenteditable]"),
    ),
  ).toBe(false);
  await block.getByRole("button", { name: "Done", exact: true }).tap();

  await expect(block).toBeHidden();
  await expect(wert("0xFFFF")).toBeVisible();
  for (let i = 0; i < 16; i++) {
    await expect(bit("in", i)).toHaveAttribute("aria-pressed", "true");
  }
  await expect(
    pins.getByRole("img", { name: "out = 0x0000", exact: true }),
  ).toBeVisible();

  // Die Testtabelle folgt demselben Format.
  await pins
    .getByRole("group", { name: "Sheet" })
    .getByRole("button", { name: "Test", exact: true })
    .tap();
  await expect(pins.getByRole("cell", { name: "0xFFFF" }).first()).toBeVisible();

  // Die Datei merkt sich das Format je Chip.
  await page.reload();
  await zeigePins(page);
  await expect(wert("0xFFFF")).toBeVisible();
});

test("Bauteile Liste", async ({ page }) => {
  await oeffne(page, "Xor");
  // Kein Xor: nur zwei Teile. Nach Datenfluss käme And zuerst, im Text Not.
  await zeile(page, "PARTS:").tap({ position: { x: 200, y: 10 } });
  await page.keyboard.press("Enter");
  await page.keyboard.type("Not(in=w, out=out);");
  await page.keyboard.press("Enter");
  await page.keyboard.type("And(a=a, b=b, out=w);");
  await page
    .getByRole("toolbar", { name: "Keyboard row" })
    .getByRole("button", { name: "Hide keyboard" })
    .tap();
  await zeigePins(page);
  const pins = blatt(page);
  // Doppeltipp stellt fest: And liegt an 1 und 1.
  for (const name of ["a", "b"]) {
    const taste = pins.getByRole("button", {
      name: new RegExp(`^${name}(, latched)?$`),
    });
    // Unter Last kommt der zweite Tipp sonst zu spät für den Doppeltipp.
    await expect(async () => {
      await taste.tap();
      await taste.tap();
      await expect(taste).toHaveAttribute("data-fest", "true", {
        timeout: 500,
      });
    }).toPass();
  }

  await pins.getByRole("button", { name: "Show internal wires" }).tap();
  await expect(pins.getByRole("img", { name: "w: 1" })).toBeVisible();

  await pins.getByRole("button", { name: "Show parts" }).tap();
  const reihen = pins.getByRole("listitem");
  await expect(reihen).toHaveText([/^Not.*Built in/, /^And.*Built in/]);

  await reihen.nth(0).getByRole("button").tap();
  const nicht = page.getByRole("dialog", { name: "Not" });
  await expect(nicht.getByRole("img", { name: "in: 1" })).toBeVisible();
  await expect(nicht.getByRole("img", { name: "out: 0" })).toBeVisible();
  await nicht.getByRole("button", { name: "Done" }).tap();

  await reihen.nth(1).getByRole("button").tap();
  const und = page.getByRole("dialog", { name: "And" });
  for (const pin of ["a: 1", "b: 1", "out: 1"]) {
    await expect(und.getByRole("img", { name: pin })).toBeVisible();
  }
  await und.getByRole("button", { name: "Show in text" }).tap();
  await expect(
    page.getByTestId("editor-hdl").locator(".highlight"),
  ).toHaveText("And(a=a, b=b, out=w);");
  await expect(blatt(page)).toHaveAttribute("data-stufe", "klein");
});
