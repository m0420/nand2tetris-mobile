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
async function write(page: Page, code: string, chip = "Xor") {
  await page.goto(`bauen/platine/01/werkbank/${chip}`);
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

  // Entfernen und Rückgängig: Beide liegen wieder, wo sie lagen, in der Welt
  // des Schaltplans. Schilder dürfen sich verschieben, also auch „Fit“.
  const lage = () =>
    Promise.all(
      ["Nand 1", "Nand 2"].map(async (name) => {
        const r = part(page, name);
        return [await r.getAttribute("x"), await r.getAttribute("y")];
      }),
    );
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

  // Nimmt die Auswahl einer Zeile ihren Umbruch mit, fehlt danach die Klammer.
  const ersetze = async (alt: string, neu: string) => {
    await hdl(page).locator(".cm-line").filter({ hasText: alt }).selectText();
    await page.keyboard.type(neu);
    if (!/\}\s*$/.test(await hdl(page).innerText())) {
      await page.keyboard.type("\n}");
    }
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

// --- N1: stabil, griffig, nativ ---------------------------------------------

const MUX = [
  "Not(in=sel, out=nsel);",
  "And(a=a, b=nsel, out=x);",
  "And(a=b, b=sel, out=y);",
  "Or(a=x, b=y, out=out);",
].join("\n");

/** Bei 50 % Zoom ist Mux breiter als der Bildschirm; `Not` liegt sichtbar links. */
async function openMux(page: Page) {
  await write(page, MUX, "Mux");
  await expect(part(page, "Or")).toBeVisible();
}

const sicht = (page: Page) => flaeche(page).getAttribute("data-sicht");

/** Alle Bausteine: Weltlage (SVG-Attribute) und Kasten auf dem Bildschirm. */
async function bausteine(page: Page) {
  const rects = flaeche(page).locator("rect[data-teil]");
  const n = await rects.count();
  return Promise.all(
    Array.from({ length: n }, async (_, i) => {
      const r = rects.nth(i);
      const [id, x, y, box] = await Promise.all([
        r.getAttribute("data-teil"),
        r.getAttribute("x"),
        r.getAttribute("y"),
        r.boundingBox(),
      ]);
      if (!box) throw new Error(`${id} not visible`);
      return { id: id ?? "", x: Number(x), y: Number(y), box };
    }),
  );
}

type Box = { x: number; y: number; width: number; height: number };
const ueberlappt = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

test("Schaltplan stabil", async ({ page }) => {
  await openMux(page);
  // Die Sicht steht, sobald das erste Bild eingepasst ist.
  await expect.poll(() => sicht(page)).not.toBeNull();
  const sichtVorher = await sicht(page);
  const vorher = await bausteine(page);
  const andere = (liste: typeof vorher) =>
    liste
      .filter((b) => b.id !== "Not#0")
      .map((b) => ({ id: b.id, x: b.box.x, y: b.box.y }));

  // Not ein Stück zur Mitte der Fläche ziehen und loslassen.
  const von = await center(part(page, "Not"));
  const mitte = await center(flaeche(page));
  const weg = Math.hypot(mitte.x - von.x, mitte.y - von.y) || 1;
  const nach = {
    x: von.x + ((mitte.x - von.x) / weg) * 64,
    y: von.y + ((mitte.y - von.y) / weg) * 64 + 32,
  };
  await page.mouse.move(von.x, von.y);
  await page.mouse.down();
  await page.mouse.move(nach.x, nach.y, { steps: 10 });
  await page.mouse.up();

  await expect
    .poll(async () => (await bausteine(page)).find((b) => b.id === "Not#0"))
    .not.toMatchObject({ x: vorher.find((b) => b.id === "Not#0")?.x });
  // Sicht und alle anderen Teile stehen still, auch etwas später noch.
  await page.waitForTimeout(500);
  expect(await sicht(page)).toBe(sichtVorher);
  expect(andere(await bausteine(page))).toEqual(andere(vorher));
});

test("Schaltplan neues Teil", async ({ page }) => {
  await openMux(page);
  await expect.poll(() => sicht(page)).not.toBeNull();
  const flaechenBox = await flaeche(page).boundingBox();
  if (!flaechenBox) throw new Error("no schematic");
  let alle = await bausteine(page);
  for (let runde = 1; runde <= 3; runde++) {
    const vorher = alle;
    await addPart(page, "Nand");
    await expect
      .poll(async () => (await bausteine(page)).length)
      .toBe(vorher.length + 1);
    // Rückt die Sicht sanft nach, ist sie danach fertig.
    await page.waitForTimeout(500);
    alle = await bausteine(page);
    const neu = alle.find((b) => !vorher.some((v) => v.id === b.id));
    if (!neu) throw new Error("no new part");
    // Ganz sichtbar …
    expect(neu.box.x).toBeGreaterThanOrEqual(flaechenBox.x);
    expect(neu.box.y).toBeGreaterThanOrEqual(flaechenBox.y);
    expect(neu.box.x + neu.box.width).toBeLessThanOrEqual(
      flaechenBox.x + flaechenBox.width,
    );
    expect(neu.box.y + neu.box.height).toBeLessThanOrEqual(
      flaechenBox.y + flaechenBox.height,
    );
    // … überdeckt nichts …
    for (const b of alle) {
      if (b !== neu) expect(ueberlappt(neu.box, b.box)).toBe(false);
    }
    // … und kein bestehendes Teil bewegt sich.
    for (const v of vorher) {
      expect(alle.find((b) => b.id === v.id)).toMatchObject({
        x: v.x,
        y: v.y,
      });
    }
  }
});

const ring = (page: Page) =>
  page.getByRole("toolbar", { name: /^Actions for / });
/** Ein Rahmenpin: der Taster eines Eingangs, die Lampe eines Ausgangs. */
const rahmenpin = (page: Page, schluessel: string) =>
  flaeche(page).locator(
    `${schluessel.startsWith("ein:") ? "div" : "g"}[data-zug="${schluessel}"]`,
  );

test("Schaltplan Tippen Löschen", async ({ page }) => {
  await openMux(page);
  await part(page, "Not").tap();
  // Die Aktionen liegen im Ring um das Teil, kein Blatt geht auf.
  const loeschen = ring(page).getByRole("button", {
    name: "Delete",
    exact: true,
  });
  await expect(loeschen).toBeVisible();
  await expect(
    ring(page).getByRole("button", { name: "Duplicate", exact: true }),
  ).toBeVisible();
  await expect(
    ring(page).getByRole("button", { name: "Show in text", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await loeschen.tap();
  await expect(part(page, "Not")).toHaveCount(0);
  await view(page, "Text");
  await expect(hdl(page)).not.toContainText("Not(");

  await view(page, "Schematic");
  await page.getByRole("button", { name: "Undo" }).tap();
  await expect(part(page, "Not")).toBeVisible();
  await view(page, "Text");
  await expect(hdl(page)).toContainText("Not(in=sel, out=nsel);");
});

test("Schaltplan keine Auswahl", async ({ page }) => {
  await openMux(page);
  const auswahl = () =>
    page.evaluate(() => window.getSelection()?.toString() ?? "");

  // Tippen
  await part(page, "Not").tap();
  expect(await auswahl()).toBe("");

  // Lang drücken: Beim Loslassen öffnet das Menü.
  await longPress(page, part(page, "Not"));
  expect(await auswahl()).toBe("");
  await expect(page.getByRole("button", { name: "Remove" })).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Done", exact: true })
    .tap();
  await expect(page.getByRole("button", { name: "Remove" })).toBeHidden();

  // Halten und dann ziehen zieht den Baustein, über Hinweis und Leiste hinweg.
  const von = await center(part(page, "Not"));
  const xVorher = await part(page, "Not").getAttribute("x");
  await page.mouse.move(von.x, von.y);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.move(von.x + 48, von.y + 48, { steps: 6 });
  expect(await auswahl()).toBe("");
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Remove" })).toBeHidden();
  await expect.poll(() => part(page, "Not").getAttribute("x")).not.toBe(xVorher);
  expect(await auswahl()).toBe("");

  // Ziehen von der Fläche bis in die Leiste wählt auch dort keinen Text.
  const leiste = await center(page.getByRole("button", { name: "Undo" }));
  const leer = await flaeche(page).boundingBox();
  if (!leer) throw new Error("no schematic");
  await page.mouse.move(leer.x + 8, leer.y + 8);
  await page.mouse.down();
  await page.mouse.move(leiste.x, leiste.y, { steps: 8 });
  await page.mouse.up();
  expect(await auswahl()).toBe("");
});

// --- F1: Aktionsring, Rahmenpins, flüssiges Ziehen --------------------------

test("Schaltplan Aktionsring", async ({ page }) => {
  await openMux(page);
  await part(page, "And 1").tap();
  // Vier Aktionen um das Teil, kein Blatt.
  const aktionen = ring(page).getByRole("button");
  await expect(aktionen).toHaveCount(4);
  for (const [i, name] of [
    "Delete",
    "Duplicate",
    "Show in text",
    "Details",
  ].entries()) {
    await expect(aktionen.nth(i)).toHaveAccessibleName(name);
    await expect(ring(page)).toContainText(name);
  }
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Löschen und zurückholen.
  const und = flaeche(page).getByRole("button", { name: /^Part And/ });
  await expect(und).toHaveCount(2);
  await ring(page).getByRole("button", { name: "Delete" }).tap();
  await expect(und).toHaveCount(1);
  await expect(ring(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).tap();
  await expect(und).toHaveCount(2);

  // Am rechten Rand dreht sich der Ring, bis jede Aktion zu sehen ist.
  const feld = await flaeche(page).boundingBox();
  if (!feld) throw new Error("no schematic");
  const or = await center(part(page, "Or"));
  const leer = { x: feld.x + 24, y: feld.y + 24 };
  await page.mouse.move(leer.x, leer.y);
  await page.mouse.down();
  await page.mouse.move(leer.x + (feld.x + feld.width - 24 - or.x), leer.y, {
    steps: 8,
  });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await part(page, "Or").tap();
  const knoepfe = ring(page).getByRole("button");
  await expect(knoepfe).toHaveCount(4);
  await page.waitForTimeout(400);
  for (const k of await knoepfe.all()) {
    const box = await k.boundingBox();
    if (!box) throw new Error("action not visible");
    expect(box.x).toBeGreaterThanOrEqual(feld.x);
    expect(box.y).toBeGreaterThanOrEqual(feld.y);
    expect(box.x + box.width).toBeLessThanOrEqual(feld.x + feld.width);
    expect(box.y + box.height).toBeLessThanOrEqual(feld.y + feld.height);
  }

  // Ein Tipp daneben schließt ihn.
  await page.mouse.click(leer.x, leer.y);
  await expect(ring(page)).toHaveCount(0);
});

test("Schaltplan Rahmenpin", async ({ page }) => {
  // `Not` passt ganz auf den Schirm: `in` links, `out` rechts.
  await write(page, "Nand(a=in, b=in, out=out);", "Not");
  await expect(part(page, "Nand")).toBeVisible();
  await expect.poll(() => sicht(page)).not.toBeNull();
  await page.waitForTimeout(400);
  const teile = async () =>
    (await bausteine(page)).map((b) => ({ id: b.id, x: b.x, y: b.y }));
  const lagen = await teile();

  // `in` entlang des linken Rands ziehen: Er wandert, das Teil nicht.
  const ein = rahmenpin(page, "ein:in");
  const von = await center(ein);
  await page.mouse.move(von.x, von.y);
  await page.mouse.down();
  await page.mouse.move(von.x, von.y + 96, { steps: 10 });
  await page.mouse.up();
  await expect
    .poll(async () => (await center(ein)).y)
    .toBeGreaterThan(von.y + 32);
  await page.waitForTimeout(400);
  expect(await teile()).toEqual(lagen);

  // Das Teil auf `out` zu: `out` weicht aus und liegt danach frei.
  const out = rahmenpin(page, "aus:out");
  const outVorher = await out.boundingBox();
  const ziel = await center(out);
  const nand = await center(part(page, "Nand"));
  await page.mouse.move(nand.x, nand.y);
  await page.mouse.down();
  await page.mouse.move(ziel.x - 8, ziel.y, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const outNachher = await out.boundingBox();
  const nandNachher = await part(page, "Nand").boundingBox();
  if (!outVorher || !outNachher || !nandNachher) throw new Error("not visible");
  expect(Math.abs(outNachher.y - outVorher.y)).toBeGreaterThan(8);
  expect(ueberlappt(outNachher, nandNachher)).toBe(false);
});

test("Schaltplan flüssig", async ({ page }) => {
  await openMux(page);
  await expect.poll(() => sicht(page)).not.toBeNull();
  await page.waitForTimeout(500);
  const von = await center(part(page, "Not"));
  await page.evaluate(() => {
    const w = window as unknown as {
      __lang: number[];
      __lauf: boolean;
      __n2tSchaltplanCommits: number;
    };
    w.__lang = [];
    w.__lauf = true;
    w.__n2tSchaltplanCommits = 0;
    let vorher = performance.now();
    const bild = (jetzt: number) => {
      if (jetzt - vorher > 20) w.__lang.push(jetzt - vorher);
      vorher = jetzt;
      if (w.__lauf) requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
  });
  await page.mouse.move(von.x, von.y);
  await page.mouse.down();
  for (let i = 1; i <= 60; i++) {
    await page.mouse.move(von.x + i * 2, von.y - i);
    await page.evaluate(
      () => new Promise((fertig) => requestAnimationFrame(fertig)),
    );
  }
  const messung = await page.evaluate(() => {
    const w = window as unknown as {
      __lang: number[];
      __lauf: boolean;
      __n2tSchaltplanCommits: number;
    };
    w.__lauf = false;
    return { lang: w.__lang, commits: w.__n2tSchaltplanCommits };
  });
  await page.mouse.up();
  console.log("Schaltplan flüssig", JSON.stringify(messung));
  expect(messung.lang.length).toBeLessThanOrEqual(2);
  // Gerendert wird nur, wenn das Teil in eine neue Zelle rastet.
  expect(messung.commits).toBeLessThan(30);
});

/** Größter Unterschied zwischen dem Versatz Teil–Finger zweier Schritte. */
const schwankung = (versatz: { x: number; y: number }[]) =>
  Math.max(
    ...versatz.flatMap((a) =>
      versatz.map((b) => Math.hypot(a.x - b.x, a.y - b.y)),
    ),
  );

test("Schaltplan Finger Umkehrprobe: Rasten Zelle für Zelle fällt auf", () => {
  // Folgt das Teil einer Rechnung (Raster 16, bleibt an belegten Stellen
  // hängen), springt der Versatz zum Finger; folgt es dem Finger, bleibt er.
  const folgt = Array.from({ length: 60 }, () => ({ x: 0.5, y: -0.5 }));
  const rastet = Array.from({ length: 60 }, (_, i) => ({
    x: -((i * 2) % 16),
    y: -((i * 2) % 16),
  }));
  expect(schwankung(folgt)).toBeLessThanOrEqual(4);
  expect(schwankung(rastet)).toBeGreaterThan(4);
});

test("Schaltplan Finger: das gezogene Teil bleibt unter dem Finger", async ({
  page,
}) => {
  await openMux(page);
  await expect.poll(() => sicht(page)).not.toBeNull();
  await page.waitForTimeout(500);
  const von = await center(part(page, "Not"));
  await page.mouse.move(von.x, von.y);
  await page.mouse.down();
  const versatz: { x: number; y: number }[] = [];
  for (let i = 1; i <= 40; i++) {
    const finger = { x: von.x + i * 2, y: von.y - i };
    await page.mouse.move(finger.x, finger.y);
    await page.evaluate(
      () => new Promise((fertig) => requestAnimationFrame(fertig)),
    );
    const teil = await center(part(page, "Not"));
    versatz.push({ x: teil.x - finger.x, y: teil.y - finger.y });
  }
  await page.mouse.up();
  // Die ersten Schritte liegen in der Tipp-Toleranz: Das Teil bleibt stehen,
  // bis die Geste ein Zug ist, und liegt dann unter dem Finger.
  expect(schwankung(versatz.slice(6))).toBeLessThanOrEqual(4);
});
