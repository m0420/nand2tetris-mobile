// F2 (docs/aufgaben/f-feinschliff.md): Aus jedem Weg, auf dem Testen aufgeht,
// kommt man wieder heraus. Der Fehler: Beim Lauf rückte `scrollIntoView` die
// Zeile der Tabelle ins Bild und rollte dabei auch das Blatt, bis die Reiter
// über seinem Rand verschwanden.
// `CI=true npm test -w e2e -- --project=iphone15 --grep "Testmodus Wege"`.
import { expect, type Page, test } from "@playwright/test";

const hdl = (page: Page) => page.getByTestId("editor-hdl");
const line = (page: Page, text: string) =>
  hdl(page).locator(".cm-line").filter({ hasText: text });
const sheet = (page: Page) =>
  page.getByRole("region", { name: "Task, test and pins" });
const tabs = (page: Page) => sheet(page).getByRole("group", { name: "Sheet" });
const tab = (page: Page, name: string) =>
  tabs(page).getByRole("button", { name, exact: true });
const key = (page: Page, name: string) =>
  page
    .getByRole("toolbar", { name: "Keyboard row" })
    .getByRole("button", { name, exact: true });
const resize = (page: Page) =>
  sheet(page).getByRole("button", { name: "Resize sheet" });

async function open(page: Page, chip = "Xor", kapitel = "01") {
  await page.goto(`bauen/platine/${kapitel}/werkbank/${chip}`);
  await expect(line(page, `CHIP ${chip}`)).toBeVisible();
}

/** Das Blatt auf die Stufe bringen, wie es die Person mit dem Griff tut. */
async function stufe(page: Page, ziel: "klein" | "mittel" | "gross") {
  for (let i = 0; i < 3; i++) {
    if ((await sheet(page).getAttribute("data-stufe")) === ziel) return;
    await resize(page).tap();
    await page.waitForTimeout(350);
    // Trifft `tap` den Griff noch im Gleiten, rollt Playwright ihn selbst ins
    // Bild und verstellt damit das Blatt.
    await expect(page.locator("[data-art=dauer]")).not.toHaveAttribute(
      "data-bewegt",
    );
  }
  await expect(sheet(page)).toHaveAttribute("data-stufe", ziel);
}

/** Die Reiter stehen ganz im Blatt: Nichts hat sie unter den Kopf gerollt. */
async function reiterSichtbar(page: Page) {
  await page.waitForTimeout(600);
  expect(
    await sheet(page).evaluate((blatt) => {
        const kopf = blatt.querySelector("[role=status], output");
        const leiste = blatt.querySelector<HTMLElement>("fieldset");
        const roller = blatt.closest<HTMLElement>("[data-roller]");
        if (!kopf || !leiste || !roller) return "fehlt";
        const innen = kopf.getBoundingClientRect();
        const aussen = leiste.getBoundingClientRect();
        // Der Roller ist nur so weit gerollt, wie das Blatt offen steht.
        const offen = window.innerHeight - blatt.getBoundingClientRect().top;
        return aussen.top >= innen.bottom && offen >= aussen.bottom - innen.top
          ? "ok"
          : `gerollt um ${roller.scrollTop}`;
      }),
  ).toBe("ok");
}

/** Aus dem Testmodus heraus: wechseln, zurück, Blatt zu, Werkbank bedienen. */
async function herauskommen(page: Page, imTest = true) {
  await expect(
    sheet(page).getByRole("button", { name: "Stop" }),
  ).toHaveCount(0);
  await stufe(page, "mittel");
  await reiterSichtbar(page);
  if (imTest) {
    await expect(tab(page, "Test")).toHaveAttribute("aria-pressed", "true");
  }

  for (const name of ["Pins", "Task", "Test"]) {
    await tab(page, name).tap();
    await expect(tab(page, name)).toHaveAttribute("aria-pressed", "true");
  }

  await stufe(page, "klein");
  await page.getByRole("button", { name: "Schematic" }).tap();
  await expect(page.getByRole("button", { name: "Schematic" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Text" }).tap();
  await line(page, "PARTS:").tap({ position: { x: 200, y: 10 } });
  await expect(
    page.getByRole("toolbar", { name: "Keyboard row" }),
  ).toBeVisible();
}

test.describe("Testmodus Wege", () => {
  test("Statuszeile", async ({ page }) => {
    await open(page);
    await sheet(page).getByRole("button", { name: "Test", exact: true }).tap();
    await herauskommen(page);
  });

  test("Taste der Tastaturzeile", async ({ page }) => {
    await open(page);
    await line(page, "PARTS:").tap({ position: { x: 200, y: 10 } });
    await key(page, "Test").tap();
    await herauskommen(page);
  });

  test("Taste der Tastaturzeile bei langem Test", async ({ page }) => {
    await open(page, "ALU", "02");
    await line(page, "PARTS:").tap({ position: { x: 200, y: 10 } });
    await key(page, "Test").tap();
    await herauskommen(page);
  });

  test("Fokus", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Focus mode" }).tap();
    await page.getByRole("button", { name: "Test", exact: true }).tap();
    await page.getByRole("button", { name: /rows differ/ }).tap();
    await page.getByRole("button", { name: "Leave focus mode" }).tap();
    // Im Fokus zeigt die Kapsel das Ergebnis; der Reiter bleibt, wo er war.
    await herauskommen(page, false);
  });

  test("Schaltplan", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Schematic" }).tap();
    await sheet(page).getByRole("button", { name: "Test", exact: true }).tap();
    await page.getByRole("button", { name: "Text" }).tap();
    await herauskommen(page);
  });

  test("Neustart mit offenem Test", async ({ page }) => {
    await open(page);
    await sheet(page).getByRole("button", { name: "Test", exact: true }).tap();
    await page.reload();
    await expect(line(page, "CHIP Xor")).toBeVisible();
    await herauskommen(page);
  });

  test("Querformat", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await open(page);
    await line(page, "PARTS:").tap({ position: { x: 200, y: 10 } });
    await key(page, "Test").tap();
    await herauskommen(page);
  });

  test("Laufende Zeile bleibt im mittleren Blatt zu sehen", async ({ page }) => {
    // Eingebaut läuft der Test durch alle Zeilen, ohne Abweichung.
    await open(page, "ALU", "02");
    const eingebaut = page
      .getByRole("dialog")
      .getByRole("button", { name: "Try the built-in ALU" });
    await expect(async () => {
      if (!(await eingebaut.isVisible())) {
        await page.getByRole("button", { name: "More" }).tap();
      }
      await eingebaut.tap({ timeout: 1000 });
      await expect(eingebaut).toBeHidden({ timeout: 1000 });
    }).toPass();
    await sheet(page).getByRole("button", { name: "Test", exact: true }).tap();
    await expect(sheet(page)).toHaveAttribute("data-stufe", "mittel");
    const { zeilen, verdeckt } = await sheet(page).evaluate(async (blatt) => {
        // Je Zeile, wie sie zuletzt stand: React rückt sie ein, zwei Bilder
        // nach dem Wechsel.
        const zeilen = new Map<number, string>();
        for (let i = 0; i < 200; i++) {
          // Nach dem Zeichnen: Erst dann hat React die Zeile gerückt.
          await new Promise((r) => requestAnimationFrame(r));
          await new Promise((r) => setTimeout(r));
          const zeile = blatt.querySelector<HTMLTableRowElement>(
            "tr[data-zustand=laeuft]",
          );
          // Solange das Blatt noch steigt, steht nichts an seinem Platz.
          if (!zeile || blatt.getAnimations().length > 0) continue;
          const { top, bottom } = zeile.getBoundingClientRect();
          // Die letzten Zeilen stehen im Feld ganz unten; weiter rollt es nicht.
          const feld = zeile.closest("[data-rollfeld]") as HTMLElement;
          const amEnde =
            feld.scrollTop + feld.clientHeight >= feld.scrollHeight - 1;
          const weg = top < 0 || (!amEnde && bottom > window.innerHeight + 1);
          zeilen.set(zeile.rowIndex, weg ? `${top} bis ${bottom}` : "");
        }
        const verdeckt = [...zeilen].filter(([, lage]) => lage !== "");
        return { zeilen: zeilen.size, verdeckt };
      });
    expect(zeilen).toBeGreaterThan(5);
    expect(verdeckt).toEqual([]);
    await expect(sheet(page)).toHaveAttribute("data-stufe", "mittel");
    await reiterSichtbar(page);
  });
});
