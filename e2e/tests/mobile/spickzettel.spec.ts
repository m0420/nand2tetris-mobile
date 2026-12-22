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
  blatt.locator(`svg path[data-wert="${wert}"]`);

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
    .locator("svg path[data-wert]")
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
    blatt.locator("button[data-kachel]").first(),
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
  // Keine Leitung ragt in den Baustein.
  const ueberlappt = await blatt.evaluate((wurzel) => {
    const rect = wurzel.querySelector("rect[data-teil]");
    if (!rect) return ["kein Baustein"];
    const r = rect.getBoundingClientRect();
    return [...wurzel.querySelectorAll<SVGPathElement>("path[data-wert]")]
      .filter((l) => {
        const b = l.getBoundingClientRect();
        return b.right > r.left + 1 && b.left < r.right - 1;
      })
      .map((l) => l.getAttribute("d"));
  });
  expect(ueberlappt, "Leitungen im Baustein").toEqual([]);
  // Bedienbar sind nur die Eingangstaster: Bauteil und Pins sind keine Knöpfe.
  const rollen = await blatt.getByTestId("schaltplan").evaluate((flaeche) =>
    [
      ...flaeche.querySelectorAll(
        "button, [role='button'], [role='switch']",
      ),
    ]
      .filter((e) => !e.matches("button[data-kachel]"))
      .map((e) => e.getAttribute("aria-label") ?? e.tagName),
  );
  expect(rollen, "Knöpfe im Symbol außer den Eingängen").toEqual([]);
  const taster = await blatt.locator("button[data-kachel]").count();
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

/** Luft zwischen Kachelrand und Schalter, oben und unten, in pt. */
const luft = (blatt: Locator) =>
  blatt.locator("button[data-kachel]").evaluateAll((kacheln) =>
    Math.min(
      ...kacheln.flatMap((kachel) => {
        const rand = kachel.getBoundingClientRect();
        const [name, schalter] = [...kachel.children].map((kind) =>
          kind.getBoundingClientRect(),
        );
        return [name.top - rand.top, rand.bottom - schalter.bottom];
      }),
    ),
  );

test("Spickzettel Kachel: Schalter mit Luft zum Rand, Raster ohne Seitenstreifen", async ({
  page,
}) => {
  const nand = await oeffne(page, "01", "Nand");
  expect(await luft(nand)).toBeGreaterThanOrEqual(3);
  const schienen = nand.locator('[data-testid="schaltplan"] > [data-seite]');
  for (const schiene of await schienen.filter({ hasNotText: /./ }).all()) {
    await expect(schiene).toBeHidden();
  }
  // Umkehrprobe: Mit der Zeilenhöhe des Editors stößt der Schalter an.
  await page.addStyleTag({
    content: "button[data-kachel] * { line-height: 24px !important }",
  });
  expect(await luft(nand)).toBeLessThan(3);
});

test("Platine Grundstein: der Satz steht mittig zur Kachel", async ({
  page,
}) => {
  await page.goto("bauen/platine/01");
  const versatz = () =>
    chip(page, /^Nand, built in/).evaluate((knopf) => {
      const [kachel, satz] = [...knopf.children].map((kind) => {
        const r = kind.getBoundingClientRect();
        return r.top + r.height / 2;
      });
      return Math.abs(kachel - satz);
    });
  expect(await versatz()).toBeLessThanOrEqual(1);
  // Umkehrprobe: Mittig zu Kachel und Name zusammen läge er tiefer.
  await page.addStyleTag({
    content:
      '[data-schicht^="platine/"] button > :nth-child(2) { grid-row: span 2 }',
  });
  expect(await versatz()).toBeGreaterThan(4);
});
