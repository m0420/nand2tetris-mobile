// Bilder für docs/mobil/uebergabe/f3-sicht.md (F3). Misst nichts: Mit
// N2T_F3=<vorher|nachher> schreibt der Test Bilder der Hauptbildschirme und der
// Karten- und Knopf-Zustände des Katalogs, hell und dunkel, nach
// docs/mobil/uebergabe/f3-sicht/<Wert>/. Ohne die Variable läuft er nicht.
//   N2T_F3=vorher CI=true npm test -w e2e -- --project=iphone15 --grep "F3 Bilder"
import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";

const ORDNER = process.env.N2T_F3;
const AUS = path.resolve(
  __dirname,
  "../../../docs/mobil/uebergabe/f3-sicht",
  ORDNER ?? "",
);

const titel = (page: Page, name: string) =>
  page.locator("[data-oben] h1").getByText(name, { exact: true });
const tab = (page: Page, name: string) =>
  page.locator("nav[data-leiste]").getByRole("button", { name, exact: true });
const zurueck = (page: Page) =>
  page.locator("[data-oben] header button").first();

async function steht(page: Page) {
  await page.waitForFunction(() => document.getAnimations().length === 0);
  await page.waitForTimeout(300);
}

const KATALOG = [
  "ui/karte/still",
  "ui/karte/betont",
  "ui/karte/hinweis",
  "ui/weiter_karte",
  "ui/liste",
  "ui/abzeichen",
  "ui/schicht",
  "ui/kartenraster",
  "ui/knopf",
];

test.describe("F3 Bilder", () => {
  test.skip(!ORDNER, "nur mit N2T_F3");
  test.describe.configure({ timeout: 180_000 });

  for (const theme of ["light", "dark"] as const) {
    test(`F3 Bilder App ${theme}`, async ({ page }) => {
      mkdirSync(AUS, { recursive: true });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      const bild = async (name: string) => {
        await steht(page);
        await page.screenshot({ path: path.join(AUS, `${theme}-${name}.png`) });
      };

      await page.goto("");
      await expect(titel(page, "Chapter 1")).toBeVisible();
      await bild("1-platine");
      await zurueck(page).tap();
      await expect(titel(page, "Blueprint")).toBeVisible();
      await bild("2-bauplan");
      await page.getByRole("button", { name: /^Chapter 1, Boolean/ }).tap();
      await expect(titel(page, "Chapter 1")).toBeVisible();
      await page.getByRole("button", { name: /^Xor, / }).tap();
      await expect(titel(page, "Xor")).toBeVisible();
      await bild("3-werkbank");
      await zurueck(page).tap();
      await expect(titel(page, "Chapter 1")).toBeVisible();
      await tab(page, "Learn").tap();
      await bild("4-lernen");
      await tab(page, "Me").tap();
      await bild("5-ich");
    });

    test(`F3 Bilder Blatt ${theme}`, async ({ page }) => {
      mkdirSync(AUS, { recursive: true });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.goto("bauen/platine/01/werkbank/Xor");
      await expect(page.getByText("CHIP Xor").first()).toBeVisible();
      await page.getByRole("button", { name: "More" }).tap();
      await steht(page);
      await page.screenshot({ path: path.join(AUS, `${theme}-6-blatt.png`) });
    });

    test(`F3 Bilder Katalog ${theme}`, async ({ page }) => {
      mkdirSync(AUS, { recursive: true });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.goto("katalog");
      await page.waitForFunction(() => window.__katalog);
      for (const id of KATALOG) {
        const gezeigt = await page.evaluate(
          ([id, theme]) => {
            const k = window.__katalog;
            if (!k) return false;
            const ids = k.zustaende();
            const ziel = ids.find((z) => z === id) ?? ids.find((z) => z.startsWith(id));
            if (!ziel) return false;
            k.zeige(ziel, { theme, schrift: 17, locale: "en", bewegung: "aus" });
            return true;
          },
          [id, theme] as const,
        );
        if (!gezeigt) continue;
        await steht(page);
        await page.screenshot({
          path: path.join(AUS, `${theme}-katalog-${id.replaceAll("/", "_")}.png`),
        });
      }
    });
  }
});
