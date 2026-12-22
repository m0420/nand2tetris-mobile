import { expect, type Page, test } from "@playwright/test";

// Seitentitel (U2, A6): Der große Titel rollt mit, die Haarlinie steht nur,
// wenn Inhalt unter der Leiste liegt.

const oben = (page: Page) => page.locator("[data-oben]");
const main = (page: Page) => oben(page).locator("main");
const leiste = (page: Page) => oben(page).locator("header [data-leiste]");
/** Deckkraft der Haarlinie unter der Leiste. */
const linie = (page: Page) =>
  oben(page)
    .locator("header")
    .evaluate((kopf) => getComputedStyle(kopf, "::after").opacity);
/** Deckkraft, mit der der kleine Titel zu sehen ist. */
const klein = (page: Page) =>
  leiste(page).evaluate((element) => {
    const titel = element.querySelector("[aria-hidden]") as HTMLElement;
    return (
      Number(getComputedStyle(element).opacity) *
      Number(getComputedStyle(titel).opacity)
    );
  });
/**
 * Playwrights WebKit verwirft gelegentlich einen Sprung kurz nach dem vorigen
 * und hält sich dann schon für angekommen: erst daneben, dann ans Ziel.
 */
const rolle = (page: Page, nach: number) =>
  expect
    .poll(() =>
      main(page).evaluate((element, nach) => {
        element.scrollTo(0, nach + 1);
        element.scrollTo(0, nach);
        const ende = element.scrollHeight - element.clientHeight;
        return element.scrollTop === Math.min(nach, ende);
      }, nach),
    )
    .toBe(true);
/** Oberkante des großen Titels: Rollt er mit, wandert sie nach oben. */
const hoehe = async (page: Page) =>
  (await oben(page).locator("h1").boundingBox())?.y ?? Number.NaN;

for (const [name, adresse] of [
  ["Blueprint", "bauen"],
  ["Me", "ich"],
  ["Learn", "lernen"],
]) {
  test(`Seitentitel: ${name} rollt den großen Titel hinaus`, async ({
    page,
  }) => {
    // Niedrig, damit auch die kurze Liste in „Learn“ weit genug rollt.
    await page.setViewportSize({ width: 393, height: 260 });
    await page.goto(adresse);
    const gross = oben(page).locator("h1");
    await expect(gross).toHaveText(name);
    // Nur eine Überschrift: VoiceOver liest den Titel nicht doppelt.
    await expect(oben(page).getByRole("heading", { name })).toHaveCount(1);

    // „Blueprint“ rollt von selbst zum aktuellen Kapitel.
    await rolle(page, 0);
    // In Ruhe: nichts über dem großen Titel, keine Linie, kein kleiner Titel.
    const flaeche = await main(page).boundingBox();
    const bild = await oben(page).boundingBox();
    expect(flaeche?.y).toBe(bild?.y);
    await expect.poll(() => linie(page)).toBe("0");
    expect(await klein(page)).toBe(0);

    // Angerollt: Die Linie steht, der große Titel ist noch da.
    await rolle(page, 8);
    await expect.poll(() => linie(page)).toBe("1");
    expect(await klein(page)).toBe(0);

    const ruhe = await hoehe(page);
    // Hinaus: Der kleine Titel steht mittig in der Leiste, über dem großen.
    await rolle(page, 80);
    await expect.poll(() => klein(page)).toBe(1);
    const balken = await leiste(page).boundingBox();
    const wort = await leiste(page)
      .getByText(name, { exact: true })
      .boundingBox();
    expect(wort && wort.x + wort.width / 2).toBeCloseTo(393 / 2, 0);
    expect(wort?.y).toBeGreaterThanOrEqual(balken?.y ?? 0);
    const titel = await gross.boundingBox();
    expect(titel?.y).toBeLessThan(ruhe);
    expect((titel?.y ?? 0) + (titel?.height ?? 0)).toBeLessThanOrEqual(
      (balken?.y ?? 0) + (balken?.height ?? 0),
    );
    expect(await linie(page)).toBe("1");

    await rolle(page, 0);
    await expect.poll(() => linie(page)).toBe("0");
    expect(await klein(page)).toBe(0);
  });
}

test("Seitentitel: Umkehrprobe, ein stehender Titel fällt auf", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 500 });
  await page.goto("ich");
  await expect(oben(page).locator("h1")).toHaveText("Me");
  // Wie vor U2: Der Titel steht über der Rollfläche statt darin.
  await oben(page)
    .locator("h1")
    .evaluate((titel) => {
      const block = titel.parentElement as HTMLElement;
      block.parentElement?.before(block);
    });
  const ruhe = await hoehe(page);
  await rolle(page, 120);
  expect(await hoehe(page)).toBe(ruhe);
});

test("Seitentitel: Haarlinie auch ohne großen Titel und nach der Rückkehr", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 500 });
  await page.goto("");
  await expect(oben(page).locator("h1")).toHaveText("Chapter 1");
  expect(await linie(page)).toBe("0");
  await rolle(page, 100);
  await expect.poll(() => linie(page)).toBe("1");

  // Der gemerkte Stand gilt auch nach einem Neustart.
  await page.reload();
  await expect.poll(() => linie(page)).toBe("1");
  await rolle(page, 0);
  await expect.poll(() => linie(page)).toBe("0");
});

test("Seitentitel: zu langer Zurück-Text lässt nur den Pfeil", async ({
  page,
}) => {
  const lage = async (name: string) => {
    const knopf = oben(page).locator("header button").first();
    await expect(knopf).toHaveAccessibleName(name);
    const flaeche = await knopf.boundingBox();
    const text = await knopf.locator("span").last().boundingBox();
    return { flaeche, text };
  };

  // „Chapter 1“ neben „Xor“ passt: Er steht sichtbar neben dem Pfeil.
  await page.goto("bauen/platine/01/werkbank/Xor");
  expect((await lage("Chapter 1")).text?.width).toBeGreaterThan(40);

  // Neben „Hardware Simulator“ nicht: Es bleibt der Pfeil, der Name bleibt.
  await page.goto("bauen/werkzeug/chip");
  const lang = await lage("Blueprint");
  await expect.poll(async () => (await lage("Blueprint")).text?.width).toBeLessThan(2);
  expect(lang.flaeche?.width).toBeCloseTo(44, 0);
});

test("Seitentitel: abgebrochenes Zurück-Wischen gleitet zurück", async ({
  page,
}) => {
  await page.goto("bauen/platine/01/werkbank/Xor");
  await expect(oben(page).locator("h1")).toHaveText("Xor");
  await page.waitForFunction(() => document.getAnimations().length === 0);
  await page.mouse.move(5, 400);
  await page.mouse.down();
  await page.mouse.move(100, 400, { steps: 10 });
  // Anhalten: Ohne Schwung und unter 35 % der Breite bleibt der Bildschirm.
  await page.waitForTimeout(150);
  await page.mouse.move(100, 400);
  const lagen = page.evaluate(
    () =>
      new Promise<number[]>((fertig) => {
        const element = document.querySelector("[data-oben]") as HTMLElement;
        const lagen: number[] = [];
        const miss = () => {
          lagen.push(element.getBoundingClientRect().x);
          if (lagen.length < 40) requestAnimationFrame(miss);
          else fertig(lagen);
        };
        miss();
      }),
  );
  await page.mouse.up();
  const x = await lagen;
  expect(x[0]).toBeCloseTo(95, 0);
  expect(x.at(-1)).toBe(0);
  expect(new Set(x).size).toBeGreaterThan(5);
  await expect(oben(page).locator("h1")).toHaveText("Xor");
  // Der untere Bildschirm ist wieder verdeckt, nichts hält ihn verschoben.
  await expect(page.locator("[data-gezogen]")).toHaveCount(0);
  await page.waitForFunction(() => document.getAnimations().length === 0);
});
