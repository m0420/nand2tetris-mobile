import { expect, type Page, test } from "@playwright/test";
import { richteEin } from "./waechter";

// Die Einheiten im Tab „Lernen“ (docs/aufgaben/l1-lektionen.md).

const oben = (page: Page) => page.locator("[data-oben]");
const titel = (page: Page, name: string) =>
  oben(page).locator("h1").getByText(name, { exact: true });
const tab = (page: Page, name: string) =>
  page.locator("nav[data-leiste]").getByRole("button", { name, exact: true });
const knopf = (page: Page, name: string) =>
  oben(page).getByRole("button", { name, exact: true });
const text = (page: Page, inhalt: string) =>
  oben(page).getByText(inhalt, { exact: true });
const einheit = (page: Page, nummer: string) =>
  oben(page).getByRole("button", {
    name: new RegExp(`^${nummer.replace(".", "\\.")} `),
  });
/** Die Zellen der Ergebnisspalte, je Zeile ein Knopf. */
const zellen = (page: Page) =>
  oben(page).getByRole("button", { name: /(Set out|Change it)$/ });

async function weiter(page: Page, mal: number) {
  for (let i = 0; i < mal; i++) await knopf(page, "Next").tap();
}

test("Lektion 1.1: Karten, falsche Antwort, Haken nach dem Neustart", async ({
  page,
}) => {
  await page.goto("");
  await tab(page, "Learn").tap();
  await expect(einheit(page, "1.1")).not.toHaveAccessibleName(/Done/);
  await einheit(page, "1.1").tap();
  await expect(page).toHaveURL(/\/lernen\/einheit\/1~1(\?|$)/);
  await expect(text(page, "1 of 4")).toBeVisible();
  await expect(knopf(page, "Back one card")).toBeDisabled();

  // Schalter: Nand wird erst bei zwei Einsen 0.
  await weiter(page, 1);
  await expect(oben(page).getByRole("img", { name: "out: 1" })).toBeVisible();
  await knopf(page, "a").tap();
  await knopf(page, "b").tap();
  await expect(oben(page).getByRole("img", { name: "out: 0" })).toBeVisible();

  // Tabelle: erst wenn alles gesetzt ist, wird Falsches markiert.
  await weiter(page, 1);
  for (let i = 0; i < 3; i++) await zellen(page).nth(i).tap();
  await expect(oben(page).locator("td[data-falsch]")).toHaveCount(0);
  await zellen(page).nth(3).tap();
  await expect(text(page, "Rows that differ: 3")).toBeVisible();
  await expect(oben(page).locator("td[data-falsch]")).toHaveText([
    /0$/,
    /0$/,
    /0$/,
  ]);
  for (let i = 0; i < 3; i++) await zellen(page).nth(i).tap();
  await expect(text(page, "All rows match.")).toBeVisible();

  await weiter(page, 1);
  await expect(text(page, "4 of 4")).toBeVisible();
  await knopf(page, "Back one card").tap();
  await expect(text(page, "3 of 4")).toBeVisible();
  await weiter(page, 2);

  // Falsche Antwort: zur Karte und zurück zur selben Frage.
  await expect(text(page, "Question 1 of 2")).toBeVisible();
  await expect(knopf(page, "Next")).toBeDisabled();
  await knopf(page, "8").tap();
  await expect(text(page, "Not quite.")).toBeVisible();
  await expect(knopf(page, "Next")).toBeDisabled();
  await knopf(page, "To card 4").tap();
  await expect(text(page, "4 of 4")).toBeVisible();
  await knopf(page, "To question").tap();
  await expect(text(page, "Question 1 of 2")).toBeVisible();
  await knopf(page, "16").tap();
  await expect(text(page, "Right.")).toBeVisible();
  await knopf(page, "Next").tap();

  await expect(text(page, "Question 2 of 2")).toBeVisible();
  await expect(knopf(page, "Finish")).toBeDisabled();
  await knopf(page, "1").tap();
  await knopf(page, "Finish").tap();
  await expect(text(page, "Unit done.")).toBeVisible();
  await knopf(page, "Done").tap();

  await expect(titel(page, "Learn")).toBeVisible();
  await expect(einheit(page, "1.1")).toHaveAccessibleName(/Done/);
  await expect(einheit(page, "1.2")).not.toHaveAccessibleName(/Done/);

  await page.reload();
  await expect(einheit(page, "1.1")).toHaveAccessibleName(/Done/);
  // Wieder geöffnet, beginnt die Einheit von vorn.
  await einheit(page, "1.1").tap();
  await expect(text(page, "1 of 4")).toBeVisible();
});

test("Lektion: der Stand in einer Einheit übersteht einen Neustart", async ({
  page,
}) => {
  await page.goto("");
  await tab(page, "Learn").tap();
  await einheit(page, "1.2").tap();
  await weiter(page, 2);
  await expect(text(page, "3 of 7")).toBeVisible();
  await page.reload();
  await expect(text(page, "3 of 7")).toBeVisible();
});

test("Lektion 1.3: der Knopf am Ende führt zur Platine", async ({ page }) => {
  await page.goto("");
  await tab(page, "Learn").tap();
  await einheit(page, "1.3").tap();
  await weiter(page, 7);
  await knopf(page, "Your wire").tap();
  await weiter(page, 1);
  await knopf(page, "No").tap();
  await knopf(page, "Finish").tap();
  await knopf(page, "Build Not, And, Or").tap();

  await expect(page).toHaveURL(/\/bauen\/platine\/01$/);
  await expect(titel(page, "Chapter 1")).toBeVisible();
  // In „Lernen“ wartet die Liste, nicht das Ende der Einheit.
  await tab(page, "Learn").tap();
  await expect(einheit(page, "1.3")).toHaveAccessibleName(/Done/);
});

test("Lektion: jede der 18 Karten passt ohne Scrollen", async ({
  page,
}) => {
  // Der Bildschirm, wie die App ihn auf dem iPhone 15 sieht.
  await richteEin(page, "hoch");
  await page.goto("");
  await tab(page, "Learn").tap();
  const zuHoch: string[] = [];
  let gesehen = 0;
  for (const [nummer, anzahl] of [
    ["1.1", 4],
    ["1.2", 7],
    ["1.3", 7],
  ] as const) {
    await einheit(page, nummer).tap();
    for (let karte = 1; karte <= anzahl; karte++) {
      await expect(text(page, `${karte} of ${anzahl}`)).toBeVisible();
      // Die ausgefüllte Tabelle bekommt noch eine Zeile darunter.
      if ((await zellen(page).count()) > 0) {
        for (const zelle of await zellen(page).all()) await zelle.tap();
        await expect(oben(page).getByRole("status")).not.toBeEmpty();
      }
      const ueber = await oben(page)
        .locator("main")
        .evaluate((e) => e.scrollHeight - e.clientHeight);
      if (ueber > 0) zuHoch.push(`${nummer} Karte ${karte}: ${ueber}`);
      // Auch quer: Keine Code-Zeile endet hinter dem Rand der Karte.
      for (const code of await oben(page).locator("main code").all()) {
        const breiter = await code.evaluate(
          (e) => e.scrollWidth - e.clientWidth,
        );
        if (breiter > 0)
          zuHoch.push(`${nummer} Karte ${karte}: Code ${breiter} zu breit`);
      }
      gesehen++;
      await weiter(page, karte < anzahl ? 1 : 0);
    }
    await oben(page).locator("header button").first().tap();
    await expect(titel(page, "Learn")).toBeVisible();
  }
  expect(gesehen).toBe(18);
  expect(zuHoch).toEqual([]);
});
