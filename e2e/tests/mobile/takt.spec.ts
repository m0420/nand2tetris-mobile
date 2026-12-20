// Takt und Testlauf (docs/aufgaben/h-hardware-simulator.md, H3).
// `npm test -w e2e -- --project=iphone15 --grep "Takt|Test CPU Skript|Tempo sichtbar"`.
import { expect, type Page, test } from "@playwright/test";

const blatt = (page: Page) =>
  page.getByRole("region", { name: "Task, test and pins" });
const status = (page: Page) => blatt(page).getByRole("status");

async function oeffne(page: Page, kapitel: string, chip: string, tab: string) {
  await page.goto(`bauen/platine/${kapitel}/werkbank/${chip}`);
  await expect(
    page.getByTestId("editor-hdl").locator(".cm-line").first(),
  ).toBeVisible();
  await blatt(page).getByRole("button", { name: "Resize sheet" }).tap();
  await blatt(page)
    .getByRole("group", { name: "Sheet" })
    .getByRole("button", { name: tab, exact: true })
    .tap();
}

test("Takt Bit", async ({ page }) => {
  await oeffne(page, "03", "Bit", "Pins");
  const takt = blatt(page).getByRole("button", { name: /^Clock, time/ });
  const zeit = (wert: string) =>
    expect(takt).toHaveAccessibleName(`Clock, time ${wert}`);

  await zeit("0");
  const box = await takt.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);

  // Ein festgestellter Eingang übersteht das Zurücksetzen.
  const load = blatt(page).getByRole("button", { name: /^load(, latched)?$/ });
  await load.tap();
  await load.tap();
  await expect(load).toHaveAccessibleName("load, latched");

  await takt.tap();
  await zeit("0+");
  await expect(takt).toContainText("0+");
  await takt.tap();
  await zeit("1");
  await expect(status(page)).toContainText("Time 1");

  await blatt(page).getByRole("button", { name: "Reset", exact: true }).tap();
  await zeit("0");
  await expect(load).toHaveAccessibleName("load, latched");
});

test("Takt fehlt ohne getakteten Chip", async ({ page }) => {
  await oeffne(page, "01", "Not", "Pins");
  await expect(status(page)).toHaveText("Not tested yet");
  await expect(
    blatt(page).getByRole("button", { name: /^Clock, time/ }),
  ).toHaveCount(0);
});

test("Test CPU Skript ohne compare-to", async ({ page }) => {
  await oeffne(page, "05", "CPU", "Test");
  await page.getByRole("button", { name: "More" }).tap();
  await page.getByRole("button", { name: "Try the built-in CPU" }).tap();
  await blatt(page)
    .getByRole("combobox", { name: "Test" })
    .selectOption("CPU-external");
  await expect(blatt(page).getByRole("row").nth(1)).toBeAttached();
  await blatt(page).getByRole("button", { name: "Run all tests" }).tap();
  await expect(status(page)).toContainText("rows match", { timeout: 20_000 });
});

test("Takt Haltepunkt", async ({ page }) => {
  await oeffne(page, "03", "Bit", "Test");
  await blatt(page).getByRole("button", { name: "Breakpoints" }).tap();
  const liste = page.getByRole("dialog", { name: "Breakpoints" });
  await liste.getByRole("combobox", { name: "Variable" }).selectOption("time");
  await liste.getByRole("button", { name: "Enter value" }).tap();

  // Der Zahlenblock liegt über der Liste; sie bleibt darunter offen.
  const block = page.getByRole("dialog", { name: "time" });
  const drei = block.getByRole("button", { name: "3", exact: true });
  await expect(async () => {
    await drei.tap();
    await expect(block.getByRole("status")).toHaveText(/^3/);
  }).toPass();
  await block.getByRole("button", { name: "Done", exact: true }).tap();
  await expect(liste.getByText("time = 3")).toBeVisible();
  await expect(async () => {
    await liste.getByRole("button", { name: "Done", exact: true }).tap();
    await expect(liste).toBeHidden({ timeout: 500 });
  }).toPass();

  await blatt(page).getByRole("button", { name: "Run all tests" }).tap();
  await expect(status(page)).toHaveText("Breakpoint: time = 3");
  await blatt(page).getByRole("button", { name: "Resume" }).tap();
  // Die 214 Zeilen laufen im schnellsten Tempo einige Sekunden.
  await expect(status(page)).toContainText("rows differ", { timeout: 20_000 });
});

test("Test CPU Skript", async ({ page }) => {
  await oeffne(page, "05", "CPU", "Test");
  const wahl = blatt(page).getByRole("combobox", { name: "Test" });
  await expect(wahl.getByRole("option")).toHaveText(["CPU", "CPU-external"]);

  await blatt(page)
    .getByRole("group", { name: "Test files" })
    .getByRole("button", { name: "Script" })
    .tap();
  const zeile = blatt(page).locator('code [aria-current="step"]');
  await expect(zeile).toHaveCount(0);
  await blatt(page).getByRole("button", { name: "Step", exact: true }).tap();
  await expect(zeile).toHaveCount(1);
  await expect(zeile).toBeInViewport();
  const erste = await zeile.textContent();
  await blatt(page).getByRole("button", { name: "Step", exact: true }).tap();
  await expect(zeile).not.toHaveText(erste ?? "", { useInnerText: false });

  await wahl.selectOption("CPU-external");
  await expect(blatt(page).locator("code")).toContainText("CPU-external.tst");
  await expect(zeile).toHaveCount(0);
});

test("Tempo sichtbar", async ({ page }) => {
  const tempo = () => blatt(page).getByRole("combobox", { name: "Speed" });
  const zeilen = () => blatt(page).getByRole("row");

  await oeffne(page, "03", "RAM16K", "Test");
  await expect(zeilen().nth(1)).toBeAttached();
  await expect(tempo()).toBeVisible();
  await expect(tempo().getByRole("option")).toHaveCount(5);

  await oeffne(page, "01", "Not", "Test");
  await expect(zeilen().nth(1)).toBeAttached();
  await expect(tempo()).toHaveCount(0);
});
