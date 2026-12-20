// Freier Simulator und „Alle Chips testen“ (docs/aufgaben/h-hardware-simulator.md, H6).
// `npm test -w e2e -- --project=iphone15 --grep "Freier Simulator"`.
import { expect, type Page, test } from "@playwright/test";

const titel = (page: Page, name: string) =>
  page.locator("[data-oben] h1").getByText(name, { exact: true });
const zurueck = (page: Page) =>
  page.locator("[data-oben] header button").first();
const editor = (page: Page) =>
  page.getByTestId("editor-hdl").locator(".cm-line").first();

/** Bauen › Werkzeugkasten › Hardware-Simulator, wie ein Finger dorthin kommt. */
async function zurListe(page: Page) {
  await page.goto("");
  await zurueck(page).tap();
  await expect(titel(page, "Blueprint")).toBeVisible();
  await page.getByRole("button", { name: /^Hardware Simulator/ }).tap();
  await expect(titel(page, "Hardware Simulator")).toBeVisible();
}

test("Freier Simulator: Werkzeugkasten zeigt die Ordner, 02 › HalfAdder öffnet die Werkbank", async ({
  page,
}) => {
  await zurListe(page);
  // Die alte Chipseite ist aus der App nicht erreichbar.
  await expect(page.locator(".ChipPage")).toHaveCount(0);
  for (const ordner of [/^01 · /, /^02 · /, /^03 · /, /^05 · /, /^Own$/]) {
    await expect(
      page.getByRole("heading", { name: ordner }).first(),
    ).toBeVisible();
  }
  await page.getByRole("button", { name: /^HalfAdder/ }).tap();
  await expect(editor(page)).toBeVisible();
  await expect(page.locator(".ChipPage")).toHaveCount(0);
  await expect(page.getByTestId("editor-hdl")).toContainText("CHIP HalfAdder");
});

test("Freier Simulator: Neuer Chip legt den Rumpf an und lehnt Namen mit Grund ab", async ({
  page,
}) => {
  await zurListe(page);
  await page.getByRole("button", { name: "New chip" }).tap();
  // Ein Tipp kurz nach dem Öffnen gilt als zweiter eines Doppeltipps.
  await page.waitForTimeout(500);
  const feld = page.getByRole("textbox", { name: "Name of the chip" });
  const anlegen = page.getByRole("button", { name: "Create", exact: true });

  // Ungültig und vergeben werden mit Grund abgelehnt, nichts wird angelegt.
  await feld.fill("1x");
  await anlegen.tap();
  await expect(page.getByRole("alert")).toContainText("Start with a letter");
  await feld.fill("HalfAdder");
  await anlegen.tap();
  await expect(page.getByRole("alert")).toContainText("exists already");

  await feld.fill("Mehrheit");
  await anlegen.tap();
  await expect(editor(page)).toBeVisible();
  await expect(page.getByTestId("editor-hdl")).toContainText("CHIP Mehrheit");
  await expect(page.getByTestId("editor-hdl")).toContainText("PARTS:");

  // Nach einem Neustart steht die Werkbank wieder da; der Chip bleibt in „Eigene“.
  await page.reload();
  await expect(page.getByTestId("editor-hdl")).toContainText("CHIP Mehrheit");
  await zurueck(page).tap();
  await expect(titel(page, "Hardware Simulator")).toBeVisible();
  await expect(
    page.locator("[data-oben] main").getByRole("button", { name: /^Mehrheit/ }),
  ).toBeVisible();
});

test("Freier Simulator: Alle Chips testen zeigt eine Übersicht ohne Abschluss", async ({
  page,
}) => {
  await page.goto("bauen/platine/01");
  await page.getByRole("button", { name: "More" }).tap();
  await page.getByRole("button", { name: "Test all chips" }).tap();
  const status = page.getByRole("status").filter({ hasText: /chips pass\./ });
  await expect(status).toBeVisible({ timeout: 60_000 });
  // Nur die Übersicht, keine Abschlusskarte darüber.
  await expect(page.getByRole("dialog")).toHaveCount(1);
});
