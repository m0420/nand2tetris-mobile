import { expect, type Page, test } from "@playwright/test";

// App-Gerüst (K1): Tabs, Stapel, Zurück und die Hülle um die alten Werkzeuge.

const titel = (page: Page, name: string) =>
  page.locator("[data-oben] h1").getByText(name, { exact: true });
const tab = (page: Page, name: string) =>
  page.locator("nav[data-leiste]").getByRole("button", { name, exact: true });
/** Die Leiste bleibt montiert, liegt dann aber zugedeckt und ohne Bedienung. */
const ohneLeiste = (page: Page) =>
  expect(page.locator("[inert] > nav[data-leiste]")).toHaveCount(1);
const zurueck = (page: Page) =>
  page.locator("[data-oben] header button").first();

/** Ein Finger vom linken Rand nach rechts. */
async function wischeZurueck(page: Page) {
  // Erst, wenn der Bildschirm steht; unterwegs liegt sein Rand noch woanders.
  await page.waitForFunction(() => document.getAnimations().length === 0);
  await page.mouse.move(5, 400);
  await page.mouse.down();
  await page.mouse.move(300, 400, { steps: 10 });
  await page.mouse.up();
}

test("Navigation Kapitel 1: Bauplan, Platine, Werkbank und zurück", async ({
  page,
}) => {
  await page.goto("");
  // Der erste Start liegt auf der Platine von Kapitel 1.
  await expect(titel(page, "Chapter 1")).toBeVisible();
  for (const name of ["Build", "Learn", "Me"]) {
    await expect(tab(page, name)).toBeInViewport();
  }

  await zurueck(page).tap();
  await expect(titel(page, "Blueprint")).toBeVisible();
  await page.getByRole("button", { name: /^Chapter 1 ?Boolean/ }).tap();
  await expect(titel(page, "Chapter 1")).toBeVisible();

  await page.getByRole("button", { name: "Xor", exact: true }).tap();
  await expect(page).toHaveURL(/\/bauen\/platine\/01\/werkbank\/Xor$/);
  await expect(titel(page, "Xor")).toBeVisible();
  await ohneLeiste(page);

  await wischeZurueck(page);
  await expect(titel(page, "Chapter 1")).toBeVisible();
  await expect(page.locator("[inert] > nav[data-leiste]")).toHaveCount(0);
  await expect(page).toHaveURL(/\/bauen\/platine\/01$/);
});

test("Navigation Zustand bleibt: Tabwechsel und Zurück", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 500 });
  await page.goto("");
  const main = page.locator("[data-oben] main");
  await main.evaluate((e) => e.scrollTo(0, 200));
  await expect.poll(() => main.evaluate((e) => e.scrollTop)).toBe(200);

  await tab(page, "Me").tap();
  await expect(titel(page, "Me")).toBeVisible();
  await tab(page, "Build").tap();
  expect(await main.evaluate((e) => e.scrollTop)).toBe(200);

  // Im Bildschirm: Der Titel der Werkbank darüber ist auch ein Knopf „Mux16“.
  const mux16 = main.getByRole("button", { name: "Mux16", exact: true });
  await mux16.scrollIntoViewIfNeeded();
  const stand = await main.evaluate((e) => e.scrollTop);
  await mux16.tap();
  await expect(titel(page, "Mux16")).toBeVisible();
  await zurueck(page).tap();
  await expect(titel(page, "Chapter 1")).toBeVisible();
  expect(await main.evaluate((e) => e.scrollTop)).toBe(stand);
  // Der Fokus kehrt auf den Auslöser zurück.
  await expect(mux16).toBeFocused();
});

test("Navigation Zustand bleibt: Eingaben im Werkzeug darunter", async ({
  page,
}) => {
  await page.goto("bauen/werkzeug/asm");
  const quelle = page.locator('[data-oben] [data-testid="editor-asm"]').first();
  await quelle.tap();
  await page.keyboard.type("@17");
  await page.getByRole("tab", { name: "Result", exact: true }).tap();
  await page.locator('[data-tooltip="Load in CPU Emulator"]').tap();
  await expect(titel(page, "CPU Emulator")).toBeVisible();

  await zurueck(page).tap();
  await expect(titel(page, "Assembler")).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "Result", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(quelle).toContainText("@17");
});

test("Navigation Zustand bleibt: Zurück schließt erst das Blatt", async ({
  page,
}) => {
  await page.goto("bauen/werkzeug/chip");
  const hdl = page.locator('[data-oben] [data-testid="editor-hdl"]');
  await hdl.first().tap();
  await page.getByRole("button", { name: "Part +", exact: true }).tap();
  const blatt = page.getByRole("dialog");
  await expect(blatt).toBeVisible();
  // Das Blatt nimmt erst nach dem Einschieben Gesten an.
  await page.waitForTimeout(500);

  await wischeZurueck(page);
  await expect(blatt).toHaveCount(0);
  await expect(titel(page, "Hardware Simulator")).toBeVisible();

  await wischeZurueck(page);
  await expect(titel(page, "Blueprint")).toBeVisible();
});

const WERKZEUGE = [
  ["chip", "Hardware Simulator", ".ChipPage"],
  ["cpu", "CPU Emulator", ".CpuPage"],
  ["asm", "Assembler", ".AsmPage"],
  ["vm", "VM Emulator", ".VmPage"],
  ["compiler", "Jack Compiler", ".CompilerPage"],
  ["bitmap", "Bitmap Editor", ".BitmapPage"],
  ["util", "Converter", "#util_setBin"],
  ["about", "About", "[data-oben] main p"],
];

for (const [id, name, seite] of WERKZEUGE) {
  test(`Werkzeugkasten: ${name} steht in der Hülle`, async ({ page }) => {
    await page.goto(`bauen/werkzeug/${id}`);
    await expect(titel(page, name)).toBeVisible();
    await expect(page.locator(seite).first()).toBeAttached();
    await ohneLeiste(page);
    await zurueck(page).tap();
    await expect(titel(page, "Blueprint")).toBeVisible();
  });
}

test("Das Tracking-Banner verdeckt die Tab-Leiste nicht", async ({ page }) => {
  await page.goto("");
  await expect(page.locator("#trackingBanner")).toBeVisible();
  await tab(page, "Me").tap();
  await expect(titel(page, "Me")).toBeVisible();
});

test("Pico gilt nur für die alten Oberflächen", async ({ page }) => {
  await page.goto("");
  const pico = page.locator("link#pico");
  await expect(pico).toHaveAttribute("media", "not all");
  await tab(page, "Me").tap();
  await page.getByRole("button", { name: "Settings" }).tap();
  await expect(pico).toHaveAttribute("media", "all");
  // Es muss auch geladen sein, samt dem importierten Pico.
  await expect
    .poll(() =>
      pico.evaluate((link: HTMLLinkElement) => {
        const regel = link.sheet?.cssRules[0] as CSSImportRule | undefined;
        return regel?.styleSheet?.cssRules.length ?? 0;
      }),
    )
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "About" }).waitFor();
});
