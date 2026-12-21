import { expect, type Locator, type Page, test } from "@playwright/test";

// Spickzettel (N4): Das Blatt des Grundsteins zeigt oben den Chip als Symbol.
// Eine Zeile der Tabelle setzt die Eingänge, ein Taster markiert die Zeile.

const chip = (page: Page, name: RegExp) =>
  page.locator('[data-schicht^="platine/"]').getByRole("button", { name });

async function oeffne(page: Page, kapitel: string, name: string) {
  await page.goto(`bauen/platine/${kapitel}`);
  await chip(page, new RegExp(`^${name}, built in`)).tap();
  return page.getByRole("dialog", { name, exact: true });
}

const aktuell = (blatt: Locator) => blatt.locator("tr[aria-current]");
const taster = (blatt: Locator, name: string) =>
  blatt.getByRole("button", { name, exact: true });
const lampe = (blatt: Locator, wert: number) =>
  blatt.getByRole("img", { name: `Output out, value ${wert}` });
const drahte = (blatt: Locator, wert: number) =>
  blatt.locator(`svg line[data-wert="${wert}"]`);

test("Spickzettel Zeile: ein Tipp setzt die Eingänge, ein Taster markiert die Zeile", async ({
  page,
}) => {
  const nand = await oeffne(page, "01", "Nand");
  // Zu Beginn sind beide Eingänge 0.
  await expect(aktuell(nand)).toHaveText("001");
  await expect(lampe(nand, 1)).toBeVisible();

  await nand.getByRole("button", { name: "Set a=1, b=1" }).tap();
  await expect(aktuell(nand)).toHaveText("110");
  await expect(taster(nand, "a")).toHaveAttribute("aria-pressed", "true");
  await expect(taster(nand, "b")).toHaveAttribute("aria-pressed", "true");
  await expect(lampe(nand, 0)).toBeVisible();
  // Die Leitungen am Eingang führen 1, die am Ausgang 0.
  await expect(drahte(nand, 1)).toHaveCount(2);
  await expect(drahte(nand, 0)).toHaveCount(1);

  await taster(nand, "a").tap();
  await expect(taster(nand, "a")).toHaveAttribute("aria-pressed", "false");
  await expect(aktuell(nand)).toHaveText("011");
  await expect(
    nand.getByRole("row").filter({
      has: page.getByRole("button", { name: "Set a=0, b=1" }),
    }),
  ).toHaveAttribute("aria-current", "true");
  await expect(lampe(nand, 1)).toBeVisible();
});

test("Spickzettel Zeile: das Signal läuft eine Stufe, 70 ms, vom Eingang zum Ausgang", async ({
  page,
}) => {
  const nand = await oeffne(page, "01", "Nand");
  const verzoegerungen = await nand
    .locator("svg line.draht, svg line[data-wert]")
    .evaluateAll((linien) =>
      linien.map((l) => getComputedStyle(l).transitionDelay),
    );
  expect(new Set(verzoegerungen)).toEqual(new Set(["0s", "0.07s"]));
});

test("Spickzettel Zeile: DFF hat einen Takt statt einer Tabelle", async ({
  page,
}) => {
  const dff = await oeffne(page, "03", "DFF");
  await expect(dff.getByRole("table")).toHaveCount(0);
  await taster(dff, "in").tap();
  await expect(taster(dff, "in")).toHaveAttribute("aria-pressed", "true");
  await expect(lampe(dff, 0)).toBeVisible();
  await dff.getByRole("button", { name: "Next clock cycle" }).tap();
  await expect(lampe(dff, 1)).toBeVisible();
});

/** Alles, was zum Symbol gehört, liegt ganz in der Fläche und im Bild. */
async function pruefeSymbol(page: Page, blatt: Locator, ausgang: string) {
  const flaeche = blatt.getByTestId("schaltplan");
  await expect(flaeche).toBeVisible();
  // Das Blatt gleitet ein: erst messen, wenn die Fläche ruht.
  let vorher = "";
  await expect
    .poll(async () => {
      const jetzt = JSON.stringify(await flaeche.boundingBox());
      const ruht = jetzt === vorher;
      vorher = jetzt;
      return ruht;
    })
    .toBe(true);
  const f = await flaeche.boundingBox();
  if (!f) throw new Error("Das Symbol hat keine Fläche");
  const ansicht = page.viewportSize();
  const teile = [
    blatt.locator("svg rect[data-teil]"),
    blatt.getByRole("img", { name: new RegExp(`^Output ${ausgang}`) }),
    blatt.locator("[data-eigen]").first(),
  ];
  for (const teil of teile) {
    const b = await teil.boundingBox();
    if (!b) throw new Error("Ein Teil des Symbols hat keine Lage");
    expect(b.x, "links in der Fläche").toBeGreaterThanOrEqual(f.x - 0.5);
    expect(b.y, "oben in der Fläche").toBeGreaterThanOrEqual(f.y - 0.5);
    expect(b.x + b.width, "rechts in der Fläche").toBeLessThanOrEqual(
      f.x + f.width + 0.5,
    );
    expect(b.y + b.height, "unten in der Fläche").toBeLessThanOrEqual(
      f.y + f.height + 0.5,
    );
  }
  // Auch die Fläche selbst liegt ganz im Bild.
  expect(f.y).toBeGreaterThanOrEqual(0);
  expect(f.y + f.height).toBeLessThanOrEqual(ansicht?.height ?? 0);
  expect(f.x + f.width).toBeLessThanOrEqual(ansicht?.width ?? 0);
  // Keine Leitung ragt in den Baustein: Ihre x-Spanne liegt links oder rechts.
  const ueberlappt = await blatt.evaluate((wurzel) => {
    const rect = wurzel.querySelector<SVGRectElement>("rect[data-teil]");
    if (!rect) return ["kein Baustein"];
    const x0 = rect.x.baseVal.value;
    const x1 = x0 + rect.width.baseVal.value;
    return [...wurzel.querySelectorAll<SVGLineElement>("svg line")]
      .filter((l) => {
        const [a, b] = [l.x1.baseVal.value, l.x2.baseVal.value];
        return Math.max(a, b) > x0 + 0.5 && Math.min(a, b) < x1 - 0.5;
      })
      .map((l) => `${l.x1.baseVal.value}→${l.x2.baseVal.value}`);
  });
  expect(ueberlappt, "Leitungen im Baustein").toEqual([]);
  // Am Ausgang liegt genau ein Punkt, nicht zwei hintereinander.
  const punkte = await blatt.evaluate((wurzel) => {
    const rect = wurzel.querySelector<SVGRectElement>("rect[data-teil]");
    if (!rect) return [];
    const rechts = rect.x.baseVal.value + rect.width.baseVal.value;
    const lage = [...wurzel.querySelectorAll<SVGCircleElement>("svg circle[data-belegt]")]
      .filter((c) => c.cx.baseVal.value > rechts - 0.5)
      .map((c) => `${c.cx.baseVal.value},${c.cy.baseVal.value}`);
    return [...new Set(lage)];
  });
  expect(punkte, "Punkte am Ausgang").toHaveLength(1);
  // Bedienbar sind nur die Eingangstaster: Bauteil und Pins sind keine Knöpfe.
  const rollen = await blatt.getByTestId("schaltplan").evaluate((flaeche) =>
    [
      ...flaeche.querySelectorAll(
        "button, [role='button'], [role='switch']",
      ),
    ]
      .filter((e) => e.closest("[data-eigen]") === null)
      .map((e) => e.getAttribute("aria-label") ?? e.tagName),
  );
  expect(rollen, "Knöpfe im Symbol außer den Tastern").toEqual([]);
  // Die Taster sind da: je Eingang einer.
  const taster = await blatt
    .getByTestId("schaltplan")
    .locator("[data-eigen] button, [data-eigen] [role='button'], [data-eigen] [role='switch']")
    .count();
  expect(taster, "Eingangstaster").toBeGreaterThan(0);
}

for (const [format, groesse] of [
  ["hoch", { width: 393, height: 852 }],
  ["quer", { width: 852, height: 393 }],
] as const) {
  test(`Spickzettel Symbol: ${format} ganz sichtbar, keine Leitung im Baustein`, async ({
    page,
  }) => {
    await page.setViewportSize(groesse);
    const nand = await oeffne(page, "01", "Nand");
    await pruefeSymbol(page, nand, "out");
    // Auch nach dem Setzen einer Zeile.
    await nand.getByRole("button", { name: "Set a=1, b=0" }).tap();
    await pruefeSymbol(page, nand, "out");
  });
}

test("Spickzettel Tabelle: gleiche Spalten, die Ziffern mittig unter dem Kopf", async ({
  page,
}) => {
  const nand = await oeffne(page, "01", "Nand");
  const mitten = await nand.getByRole("table").evaluate((tabelle) => {
    const mitte = (e: Element) => {
      const r = e.getBoundingClientRect();
      return r.x + r.width / 2;
    };
    const kopf = [...tabelle.querySelectorAll("thead th")].map(mitte);
    const ziffern = [...tabelle.querySelectorAll("tbody tr")].map((zeile) =>
      [...zeile.querySelectorAll("[data-wert]")].map(mitte),
    );
    return { kopf, ziffern };
  });
  expect(mitten.kopf).toHaveLength(3);
  const abstaende = [
    mitten.kopf[1] - mitten.kopf[0],
    mitten.kopf[2] - mitten.kopf[1],
  ];
  expect(Math.abs(abstaende[0] - abstaende[1]), "gleiche Abstände").toBeLessThanOrEqual(4);
  for (const zeile of mitten.ziffern) {
    zeile.forEach((x, i) =>
      expect(Math.abs(x - mitten.kopf[i]), "Ziffer unter dem Kopf").toBeLessThanOrEqual(4),
    );
  }
});
