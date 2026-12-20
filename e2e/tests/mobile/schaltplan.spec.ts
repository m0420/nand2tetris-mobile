// Der Schaltplan-Editor (docs/design/umsetzung.md K4).
// `npm test -w e2e -- --project=iphone15 --grep "Schaltplan"`.
import { expect, type Locator, type Page, test } from "@playwright/test";

const flaeche = (page: Page) => page.getByTestId("schaltplan");
const anschluss = (page: Page, name: string) =>
  flaeche(page).getByRole("button", { name, exact: true });

async function openXor(page: Page) {
  await page.goto("bauen/platine/01/werkbank/Xor");
  await expect(page.getByTestId("editor-hdl")).toContainText("CHIP Xor");
  await page.getByRole("button", { name: "Schematic", exact: true }).tap();
  await expect(anschluss(page, "Input a, connection")).toBeVisible();
}

async function addPart(page: Page, name: string) {
  await page.getByRole("button", { name: "Add part" }).tap();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: new RegExp(`^${name}\\b`) })
    .first()
    .tap();
}

async function center(target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error("not visible");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function drag(page: Page, from: Locator, to: Locator) {
  const start = await center(from);
  const end = await center(to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 8 });
  await page.mouse.up();
}

test("Schaltplan verbinden", async ({ page }) => {
  await openXor(page);
  await addPart(page, "Nand");

  await anschluss(page, "Input a, connection").tap();
  await expect(page.getByText("Tap the target")).toBeVisible();
  await anschluss(page, "Nand.a").tap();
  await expect(page.getByText("Tap the target")).toBeHidden();
  await anschluss(page, "Input b, connection").tap();
  await anschluss(page, "Nand.b").tap();
  await expect(page.getByText("Tap the target")).toBeHidden();
  await drag(
    page,
    anschluss(page, "Nand.out"),
    anschluss(page, "Output out, connection"),
  );

  await page.getByRole("button", { name: "Text", exact: true }).tap();
  await expect(page.getByTestId("editor-hdl")).toContainText(
    "Nand(a=a, b=b, out=out);",
  );
});

const hdl = (page: Page) => page.getByTestId("editor-hdl");
const view = (page: Page, name: "Text" | "Schematic") =>
  page.getByRole("button", { name, exact: true }).tap();
const part = (page: Page, name: string) =>
  flaeche(page).getByRole("button", { name: `Part ${name}`, exact: true });

/** Schreibt statt des Platzhalters der Vorlage. */
async function write(page: Page, code: string) {
  await page.goto("bauen/platine/01/werkbank/Xor");
  await hdl(page)
    .locator(".cm-line")
    .filter({ hasText: "Replace this comment" })
    .selectText();
  await page.keyboard.type(code);
  await view(page, "Schematic");
}

async function longPress(page: Page, target: Locator) {
  const at = await center(target);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
}

test("Schaltplan Draht und Baustein ändern", async ({ page }) => {
  await write(page, "Nand(a=a, b=b, out=out);");
  // Die Taster liegen neben der Wischkante, nicht darunter.
  const taster = flaeche(page).locator("xpath=..").getByRole("button", {
    name: "a",
    exact: true,
  });
  expect((await taster.boundingBox())?.x).toBeGreaterThanOrEqual(16);

  // Ein Tipp auf den Draht zum Ausgang bietet an, ihn zu entfernen.
  // Kurz vor dem Ausgang läuft er auf dessen Höhe.
  const from = await center(anschluss(page, "Nand.out"));
  const to = await center(anschluss(page, "Output out, connection"));
  await page.touchscreen.tap((from.x + to.x) / 2, to.y);
  await page.getByRole("button", { name: "Remove wire to out" }).tap();
  await view(page, "Text");
  await expect(hdl(page)).toContainText(/Nand\(a=a, b=b, out= ?\);/);

  // Rückgängig gilt für Text und Schaltplan gemeinsam.
  await view(page, "Schematic");
  await page.getByRole("button", { name: "Undo" }).tap();
  await view(page, "Text");
  await expect(hdl(page)).toContainText("Nand(a=a, b=b, out=out);");

  // Ein Baustein bewegt sich, der Text bleibt.
  await view(page, "Schematic");
  const before = await center(part(page, "Nand"));
  await page.mouse.move(before.x, before.y);
  await page.mouse.down();
  await page.mouse.move(before.x, before.y + 80, { steps: 8 });
  await page.mouse.up();
  await expect
    .poll(async () => (await center(part(page, "Nand"))).y)
    .toBeGreaterThan(before.y + 40);
  await view(page, "Text");
  await expect(hdl(page)).toContainText("Nand(a=a, b=b, out=out);");

  // Verdoppeln ergibt leere Pins.
  await view(page, "Schematic");
  await longPress(page, part(page, "Nand"));
  await page.getByRole("button", { name: "Duplicate" }).tap();
  await expect(part(page, "Nand 2")).toBeVisible();

  // Entfernen und Rückgängig: Beide liegen wieder, wo sie lagen.
  // „Fit“ macht den Ausschnitt vergleichbar.
  const lage = async () => {
    await page.getByRole("button", { name: "Fit" }).tap();
    return Promise.all(
      ["Nand 1", "Nand 2"].map((name) => center(part(page, name))),
    );
  };
  const vorher = await lage();
  await longPress(page, part(page, "Nand 1"));
  await page.getByRole("button", { name: "Remove" }).tap();
  await expect(part(page, "Nand 2")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).tap();
  await expect(part(page, "Nand 2")).toBeVisible();
  await expect.poll(lage).toEqual(vorher);
  await view(page, "Text");
  await expect(hdl(page)).toContainText(/Nand\(a= , b= , out= \);/);
});

test("Schaltplan Drahtname und Fehler", async ({ page }) => {
  await write(
    page,
    "Nand(a=a, b=b, out= );\nNot(in= , out= );",
  );
  await page.getByRole("button", { name: "Fit" }).tap();
  // Unter 75 % zoomt der erste Tipp nur heran.
  const zoom = Number(await flaeche(page).getAttribute("data-zoom"));
  if (zoom < 75) await anschluss(page, "Nand.out").tap();
  await anschluss(page, "Nand.out").tap();
  await anschluss(page, "Not.in").tap();
  await page.getByRole("button", { name: "Connect", exact: true }).tap();
  await view(page, "Text");
  await expect(hdl(page)).toContainText("Nand(a=a, b=b, out=w1);");
  await expect(hdl(page)).toContainText("Not(in=w1, out= );");

  // Die Auswahl einer Zeile nimmt ihren Umbruch mit, daher die Klammer.
  const ersetze = async (alt: string, neu: string) => {
    await hdl(page).locator(".cm-line").filter({ hasText: alt }).selectText();
    await page.keyboard.type(`${neu}\n}`);
    await view(page, "Schematic");
    // Der letzte gültige Stand bleibt stehen, gesperrt.
    await expect(flaeche(page)).toHaveAttribute("data-gesperrt", "true");
    await expect(part(page, "Not")).toBeVisible();
  };

  // Ein Pin, den es nicht gibt: Die Meldung nennt ihn.
  await view(page, "Schematic");
  await view(page, "Text");
  await ersetze("Not(in=w1", "Not(x=w1, out=);");
  await expect(page.getByText("x is not a pin of Not.")).toBeVisible();

  await view(page, "Text");
  await ersetze("Not(x=w1", "Not(in=w1 out=);");
  await expect(page.getByText(/error in line \d+/)).toBeVisible();
  await page.getByRole("button", { name: "Go to error" }).tap();
  await expect(hdl(page)).toBeVisible();
});

test("Schaltplan als Liste nennt, warum nichts verbunden wird", async ({
  page,
}) => {
  await write(page, "Nand(a=a, b=b, out= );");
  await page.getByRole("button", { name: "More" }).tap();
  await page.getByRole("button", { name: "As list" }).tap();
  const liste = page.getByRole("dialog", { name: "Parts and connections" });
  await liste.getByRole("button", { name: /^Input a/ }).tap();
  await liste.getByRole("button", { name: /^Input b/ }).tap();
  await expect(liste.getByText("Both ends send a signal.")).toBeVisible();
});

test("Schaltplan Takt nur bei getakteten Chips", async ({ page }) => {
  const takt = page.getByRole("button", { name: /^Clock, time/ });
  await page.goto("bauen/platine/03/werkbank/Bit");
  await expect(page.getByTestId("editor-hdl")).toContainText("CHIP Bit");
  await page.getByRole("button", { name: "Schematic", exact: true }).tap();
  await expect(takt).toHaveAccessibleName("Clock, time 0");
  await takt.tap();
  await expect(takt).toHaveAccessibleName("Clock, time 0+");
  await takt.tap();
  await expect(takt).toHaveAccessibleName("Clock, time 1");

  await openXor(page);
  await expect(takt).toHaveCount(0);
});
