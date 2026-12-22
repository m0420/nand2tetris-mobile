// Geräte (docs/aufgaben/h-hardware-simulator.md, H5).
// `npm test -w e2e -- --project=iphone15 --grep "Geräte"`.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { tippeGriff } from "./griff";

const blatt = (page: Page) =>
  page.getByRole("region", { name: "Task, test and pins" });
const status = (page: Page) => blatt(page).getByRole("status");

/** Öffnet die Werkbank, schaltet auf den eingebauten Chip und zeigt einen Reiter. */
async function oeffne(page: Page, kapitel: string, chip: string, reiter: string) {
  await page.goto(`bauen/platine/${kapitel}/werkbank/${chip}`);
  await expect(
    page.getByTestId("editor-hdl").locator(".cm-line").first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "More" }).tap();
  // Ein Menü nimmt kurz nach dem Öffnen noch keinen Tipp an (Doppeltipp).
  const eingebaut = page.getByRole("button", {
    name: `Try the built-in ${chip}`,
  });
  await expect(async () => {
    if (await eingebaut.isVisible()) await eingebaut.tap({ timeout: 1000 });
    await expect(eingebaut).toBeHidden({ timeout: 1000 });
  }).toPass();
  await tippeGriff(page, "mittel");
  await blatt(page)
    .getByRole("group", { name: "Sheet" })
    .getByRole("button", { name: reiter, exact: true })
    .tap();
}

/** Setzt einen Pin mit dem Zahlenblock auf eine Dezimalzahl. */
async function setze(page: Page, pin: string, breite: number, wert: string) {
  await blatt(page)
    .getByRole("button", { name: new RegExp(`^${pin} = `) })
    .tap();
  const block = page.getByRole("dialog", { name: `${pin}[${breite}]` });
  for (const ziffer of wert) {
    await block.getByRole("button", { name: ziffer, exact: true }).tap();
  }
  await block.getByRole("button", { name: "Done", exact: true }).tap();
  await expect(block).toBeHidden();
}

const reiter = (page: Page, name: string) =>
  blatt(page)
    .getByRole("group", { name: "Sheet" })
    .getByRole("button", { name, exact: true });

/** Ob die Zeile ganz im Ausschnitt der Liste liegt. */
async function sichtbarIn(zeile: Locator, liste: Locator) {
  const [z, l] = await Promise.all([zeile.boundingBox(), liste.boundingBox()]);
  if (!z || !l) return false;
  return z.y >= l.y - 0.5 && z.y + z.height <= l.y + l.height + 0.5;
}

test("Geräte RAM8", async ({ page }) => {
  await oeffne(page, "03", "RAM8", "Pins");
  await setze(page, "address", 3, "5");
  await setze(page, "in", 16, "42");
  const load = blatt(page).getByRole("button", { name: "load", exact: true });
  await load.tap();
  await expect(load).toHaveAttribute("aria-pressed", "true");
  const takt = blatt(page).getByRole("button", { name: /^Clock, time/ });
  await takt.tap();
  await takt.tap();

  await reiter(page, "Devices").tap();
  const liste = blatt(page).getByRole("group", { name: "RAM8", exact: true });
  const fuenf = liste.getByRole("button", { name: "Address 5, value 42" });
  await expect(fuenf).toBeVisible();
  await expect(fuenf).toHaveAttribute("aria-current", "true");
  expect(await sichtbarIn(fuenf, liste)).toBe(true);

  await blatt(page).getByRole("button", { name: "Jump", exact: true }).tap();
  const block = page.getByRole("dialog", { name: "Jump in RAM8" });
  await block.getByRole("button", { name: "7", exact: true }).tap();
  await block.getByRole("button", { name: "Done", exact: true }).tap();
  const sieben = liste.getByRole("button", { name: /^Address 7, / });
  await expect(sieben).toBeVisible();
  await expect.poll(() => sichtbarIn(sieben, liste)).toBe(true);
});

const FORMATE = {
  hochkant: { width: 393, height: 852 },
  quer: { width: 852, height: 393 },
};

for (const [name, groesse] of Object.entries(FORMATE)) {
  test(`Geräte Bildschirm ${name}`, async ({ page }) => {
    await page.setViewportSize(groesse);
    await oeffne(page, "05", "Memory", "Devices");
    const karte = blatt(page).getByRole("button", {
      name: "Open the screen full size",
    });
    await karte.scrollIntoViewIfNeeded();
    await expect(karte).toBeVisible();

    // Ganz im Bild und nichts, das quer rollt.
    const box = await karte.boundingBox();
    if (!box) throw new Error("Der Bildschirm ist nicht zu sehen");
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(groesse.width);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);

    // Antippen öffnet das Vollbild.
    await karte.tap();
    const voll = page.getByRole("dialog", { name: "Screen" });
    await expect(voll).toBeVisible();
    await expect(voll.getByRole("img", { name: "Screen" })).toBeVisible();
    await voll.getByRole("button", { name: "2×", exact: true }).tap();
    await expect(
      voll.getByRole("button", { name: "2×", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  });
}

test("Geräte ROM laden", async ({ page }) => {
  await oeffne(page, "05", "Computer", "Devices");
  const programm = "0000000000000010\n1110110000010000\n";
  const dialog = page.waitForEvent("filechooser");
  await blatt(page)
    .getByRole("button", { name: "Load program …", exact: true })
    .tap();
  await (await dialog).setFiles({
    name: "Add.hack",
    mimeType: "text/plain",
    buffer: Buffer.from(programm),
  });

  const erste = blatt(page).getByRole("button", {
    name: "Address 0, value 0000000000000010",
  });
  await expect(erste).toBeVisible();
  await expect(blatt(page).getByRole("group", { name: "ROM32K", exact: true })).toBeVisible();
});

test("Geräte Tastatur: Memory.tst läuft mit gehaltenen Tasten durch", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await oeffne(page, "05", "Memory", "Test");
  await blatt(page).getByRole("button", { name: "Run all tests" }).tap();
  await reiter(page, "Devices").tap();
  await blatt(page)
    .getByRole("button", { name: "Open keyboard", exact: true })
    .tap();
  const tasten = page.getByRole("dialog", { name: "Hack keyboard" });

  // Der Test wartet erst auf ein K, dann auf ein Y, jeweils gehalten.
  for (const taste of ["K", "Y"]) {
    // Das Blatt der Tastatur deckt die Statuszeile zu: Es zeigt selbst, was der Test erwartet.
    await expect(tasten.getByText(`'${taste}'`)).toBeVisible({
      timeout: 60_000,
    });
    const knopf = tasten.getByRole("button", { name: taste, exact: true });
    // hover wartet, bis die Taste still steht (das Blatt wächst mit der Meldung).
    await knopf.hover();
    await page.mouse.down();
    // Wie der Text sagt: halten, bis die nächste Meldung kommt.
    await expect(tasten.getByText(`'${taste}'`)).toBeHidden({
      timeout: 60_000,
    });
    await page.mouse.up();
  }

  await tasten.getByRole("button", { name: "Done" }).tap();
  await reiter(page, "Test").tap();
  await expect(blatt(page).getByRole("status")).toContainText("rows match", {
    timeout: 60_000,
  });
});
