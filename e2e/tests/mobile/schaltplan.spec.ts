// Der Schaltplan-Editor (kapitel-1.md 2.4), wie ihn ein Finger bedient.
// `npm test -w e2e -- --project=iphone15 --grep "Schaltplan"`.
import { expect, type Locator, type Page, test } from "@playwright/test";

const flaeche = (page: Page) => page.getByTestId("schaltplan");
const hdl = (page: Page) => page.getByTestId("editor-hdl");
const pin = (page: Page, name: string) =>
  flaeche(page).getByRole("button", { name, exact: true });
const eingang = (page: Page, name: string) => pin(page, name);
const ausgang = (page: Page, name: string, wert: number | string) =>
  flaeche(page).getByRole("img", {
    name: `Output ${name}, value ${wert}`,
    exact: true,
  });
const part = (page: Page, name: string) => pin(page, `Part ${name}`);
const view = (page: Page, name: "Text" | "Schematic") =>
  page.getByRole("button", { name, exact: true }).tap();
const knopf = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function text(page: Page, enthaelt: string | RegExp) {
  await view(page, "Text");
  await expect(hdl(page)).toContainText(enthaelt);
  await view(page, "Schematic");
}

async function oeffne(page: Page, chip: string, kapitel = "01") {
  await page.goto(`bauen/platine/${kapitel}/werkbank/${chip}`);
  await expect(hdl(page)).toContainText(`CHIP ${chip}`);
  await view(page, "Schematic");
  await expect(flaeche(page)).toBeVisible();
}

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

async function addPart(page: Page, name: string) {
  const vorher = await flaeche(page).locator("rect[data-teil]").count();
  await page.getByRole("button", { name: "Add part" }).tap();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: new RegExp(`^${name}\\b`) })
    .first()
    .tap();
  await expect(flaeche(page).locator("rect[data-teil]")).toHaveCount(
    vorher + 1,
  );
  await ruht(page);
}

async function center(target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error("not visible");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

type Punkt = { x: number; y: number };
async function ziehe(page: Page, von: Punkt, nach: Punkt, steps = 8) {
  await page.mouse.move(von.x, von.y);
  await page.mouse.down();
  await page.mouse.move(nach.x, nach.y, { steps });
  await page.mouse.up();
}
const verbinde = async (page: Page, von: string, nach: string) =>
  ziehe(page, await center(pin(page, von)), await center(pin(page, nach)));

async function longPress(page: Page, target: Locator) {
  const at = await center(target);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
}

const sicht = async (page: Page) =>
  (await flaeche(page).getAttribute("data-sicht")) ?? "";

/** Alle Bausteine: Kasten auf dem Bildschirm und Lage in der Welt. */
async function bausteine(page: Page) {
  const [feld, s] = [await flaeche(page).boundingBox(), await sicht(page)];
  const [sx, sy, zoom] = s.split(",").map(Number);
  if (!feld) throw new Error("no schematic");
  return Promise.all(
    (await flaeche(page).locator("rect[data-teil]").all()).map(async (r) => {
      const box = await r.boundingBox();
      if (!box) throw new Error("not visible");
      return {
        id: (await r.getAttribute("data-teil")) ?? "",
        x: Math.round((box.x - feld.x - sx) / zoom),
        y: Math.round((box.y - feld.y - sy) / zoom),
        box,
      };
    }),
  );
}
const lagen = async (page: Page) =>
  (await bausteine(page)).map(({ id, x, y }) => ({ id, x, y }));

/** Wartet, bis nichts mehr gleitet. */
async function ruht(page: Page) {
  let vorher = "";
  await expect
    .poll(
      async () => {
        const jetzt = JSON.stringify(await bausteine(page)) + (await sicht(page));
        const steht = jetzt === vorher;
        vorher = jetzt;
        return steht;
      },
      { intervals: [60, 60, 60, 60, 100] },
    )
    .toBe(true);
}

type Box = { x: number; y: number; width: number; height: number };
const ueberlappt = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

const MUX = [
  "Not(in=sel, out=nsel);",
  "And(a=a, b=nsel, out=x);",
  "And(a=b, b=sel, out=y);",
  "Or(a=x, b=y, out=out);",
].join("\n");

async function openMux(page: Page) {
  await write(page, MUX, "Mux");
  await expect(part(page, "Or")).toBeVisible();
  await ruht(page);
}

// --- Bauen ------------------------------------------------------------------

test("Schaltplan Xor nur mit dem Finger, bis der Test grün ist", async ({
  page,
}) => {
  await oeffne(page, "Xor");
  await expect(page.getByText("Nothing connects itself.")).toBeVisible();
  for (let i = 0; i < 4; i++) await addPart(page, "Nand");
  // Alle vier passen ohne Zutun auf den Schirm oder „Fit“ holt sie.
  await knopf(page, "Fit").tap();
  await ruht(page);
  await verbinde(page, "Input a, connection", "Nand 1.a");
  await verbinde(page, "Input b, connection", "Nand 1.b");
  await verbinde(page, "Input a, connection", "Nand 2.a");
  await verbinde(page, "Nand 1.out", "Nand 2.b");
  await verbinde(page, "Nand 1.out", "Nand 3.a");
  await verbinde(page, "Input b, connection", "Nand 3.b");
  await verbinde(page, "Nand 2.out", "Nand 4.a");
  await verbinde(page, "Nand 3.out", "Nand 4.b");
  await verbinde(page, "Nand 4.out", "Output out, connection");

  // Jede Belegung lässt sich einstellen, hin und zurück.
  await expect(ausgang(page, "out", 0)).toBeVisible();
  await eingang(page, "a").tap();
  await expect(ausgang(page, "out", 1)).toBeVisible();
  await eingang(page, "b").tap();
  await expect(ausgang(page, "out", 0)).toBeVisible();
  await eingang(page, "a").tap();
  await expect(eingang(page, "a")).toHaveAttribute("aria-pressed", "false");
  await expect(ausgang(page, "out", 1)).toBeVisible();
  await knopf(page, "Set all inputs to 0").tap();
  await expect(ausgang(page, "out", 0)).toBeVisible();

  // Aufräumen ordnet neu, nichts überlappt, der Text bleibt.
  await knopf(page, "Tidy up").tap();
  await ruht(page);
  const alle = await bausteine(page);
  for (const a of alle) {
    for (const b of alle) {
      if (a !== b) expect(ueberlappt(a.box, b.box)).toBe(false);
    }
  }
  await knopf(page, "Test").tap();
  await expect(
    page.getByRole("region", { name: "Task, test and pins" }),
  ).toContainText("All 4 rows match", { timeout: 15_000 });
});

test("Schaltplan verbinden durch Tippen, und daneben tippen bricht ab", async ({
  page,
}) => {
  await oeffne(page, "Xor");
  await addPart(page, "Nand");
  const warten = page.getByText("Tap the target");
  // Wie ein Finger: Es gilt der nächste Punkt, auch wo sich Flächen berühren.
  const tippe = async (name: string) => {
    const p = await center(pin(page, name));
    await page.touchscreen.tap(p.x, p.y);
  };
  await tippe("Input a, connection");
  await expect(warten).toBeVisible();
  await tippe("Nand.a");
  await expect(warten).toBeHidden();
  // Mit wartendem Pin ist die ganze Kachel das Ziel, statt umzuschalten.
  await tippe("Nand.b");
  await eingang(page, "b").tap();
  await expect(warten).toBeHidden();
  await expect(eingang(page, "b")).toHaveAttribute("aria-pressed", "false");
  // Ein Draht ins Leere behält seinen Anfang, der nächste Tipp vollendet ihn.
  const feld = await flaeche(page).boundingBox();
  if (!feld) throw new Error("no schematic");
  const leer = { x: feld.x + feld.width / 2, y: feld.y + 30 };
  await ziehe(page, await center(pin(page, "Nand.out")), leer);
  await expect(warten).toBeVisible();
  await tippe("Output out, connection");
  await expect(warten).toBeHidden();
  await text(page, "Nand(a=a, b=b, out=out);");

  await tippe("Nand.out");
  await page.touchscreen.tap(leer.x, leer.y);
  await expect(warten).toBeHidden();
});

test("Schaltplan rechnet, bevor alles verbunden ist", async ({ page }) => {
  await oeffne(page, "Xor");
  await addPart(page, "Not");
  await verbinde(page, "Input a, connection", "Not.in");
  await verbinde(page, "Not.out", "Output out, connection");
  await addPart(page, "Nand");
  // Nand hängt lose herum; Not zeigt trotzdem sein Signal.
  await expect(ausgang(page, "out", 1)).toBeVisible();
  await eingang(page, "a").tap();
  await expect(ausgang(page, "out", 0)).toBeVisible();
  await expect(flaeche(page)).not.toHaveAttribute("data-gesperrt");

  // Getestet wird es so nicht, und es sagt, was fehlt.
  await knopf(page, "Test").tap();
  await expect(page.getByText("Nand has no wires yet.")).toBeVisible();
  await part(page, "Nand").tap();
  await ring(page).getByRole("button", { name: "Delete", exact: true }).tap();
  await expect(part(page, "Nand")).toHaveCount(0);
  await text(page, "Not(in=a, out=out);");
});

test("Schaltplan Leitung: Name, entfernen, zurück", async ({ page }) => {
  await write(page, "Nand(a=a, b=b, out=w1);\nNot(in=w1, out=out);");
  await expect(part(page, "Not")).toBeVisible();
  await ruht(page);
  /** Tippt mitten auf die Leitung zwischen zwei Pins. */
  const tippeLeitung = async (von: string, nach: string) => {
    const [a, b] = [await center(pin(page, von)), await center(pin(page, nach))];
    await page.touchscreen.tap((a.x + b.x) / 2, (a.y + b.y) / 2);
  };
  await tippeLeitung("Nand.out", "Not.in");
  await expect(page.getByText("w1 = 1")).toBeVisible();
  await knopf(page, "Rename").tap();
  const blatt = page.getByRole("dialog", { name: "Rename wire" });
  await blatt.getByRole("textbox").fill("a");
  await expect(
    blatt.getByRole("button", { name: "Rename", exact: true }),
  ).toBeDisabled();
  await blatt.getByRole("textbox").fill("nandOut");
  await blatt.getByRole("button", { name: "Rename", exact: true }).tap();
  await text(page, "Not(in=nandOut, out=out);");

  await ruht(page);
  await tippeLeitung("Nand.out", "Not.in");
  await knopf(page, "Remove wire to Not.in").tap();
  await text(page, /Not\(in= ?, out=out\);/);
  await knopf(page, "Undo").tap();
  await text(page, "Not(in=nandOut, out=out);");
  await knopf(page, "Redo").tap();
  await text(page, /Not\(in= ?, out=out\);/);
});

test("Schaltplan Konstante: fest 0, fest 1 und wieder lösen", async ({
  page,
}) => {
  await write(page, "Nand(a=a, b= , out=out);");
  await expect(part(page, "Nand")).toBeVisible();
  await ruht(page);
  await pin(page, "Nand.b").tap();
  await knopf(page, "Set to constant 1").tap();
  await text(page, "Nand(a=a, b=true, out=out);");
  await pin(page, "Nand.b").tap();
  await knopf(page, "Set to constant 0").tap();
  await text(page, "Nand(a=a, b=false, out=out);");
  await expect(ausgang(page, "out", 1)).toBeVisible();
  await pin(page, "Nand.b").tap();
  await knopf(page, "Disconnect").tap();
  await text(page, /Nand\(a=a, b= ?, out=out\);/);
});

test("Schaltplan Busse: Bits wählen und den Wert setzen", async ({ page }) => {
  await oeffne(page, "Not16");
  await addPart(page, "Not");
  await verbinde(page, "Input in, connection", "Not.in");
  const blatt = page.getByRole("dialog", { name: "Which bits?" });
  await expect(
    blatt.getByRole("button", { name: "Connect", exact: true }),
  ).toBeDisabled();
  await blatt.getByRole("button", { name: "in[3]", exact: true }).tap();
  await blatt.getByRole("button", { name: "Connect", exact: true }).tap();
  await expect(blatt).toBeHidden();
  await verbinde(page, "Not.out", "Output out, connection");
  await blatt.getByRole("button", { name: "out[3]", exact: true }).tap();
  await blatt.getByRole("button", { name: "Connect", exact: true }).tap();
  await text(page, "Not(in=in[3], out=out[3]);");

  await expect(ausgang(page, "out", "0x0008")).toBeVisible();
  await flaeche(page).getByRole("button", { name: /^Bus in, value/ }).tap();
  const bus = page.getByRole("dialog", { name: "Bus in" });
  await bus.getByRole("button", { name: /^in\[3\]/ }).tap();
  await bus.getByRole("button", { name: "Done" }).tap();
  await expect(ausgang(page, "out", "0x0000")).toBeVisible();
  await expect(pin(page, "Bus in, value 0x0008")).toBeVisible();
});

test("Schaltplan sagt bei einem Fehler, wo er steht", async ({ page }) => {
  await write(page, "Nand(a=a, b=b, out=w1);\nNot(in=w1, out=out);");
  await expect(part(page, "Not")).toBeVisible();
  // Nimmt die Auswahl einer Zeile ihren Umbruch mit, fehlt danach die Klammer.
  const ersetze = async (alt: string, neu: string) => {
    await view(page, "Text");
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
  await ersetze("Not(in=w1", "Not(x=w1, out=out);");
  await expect(page.getByText("x is not a pin of Not.")).toBeVisible();
  await ersetze("Not(x=w1", "Not(in=w1 out=);");
  await expect(page.getByText(/error in line \d+/)).toBeVisible();
  await knopf(page, "Go to error").tap();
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

  await oeffne(page, "Xor");
  await expect(takt).toHaveCount(0);
});

// --- Bewegen ----------------------------------------------------------------

test("Schaltplan stabil: nur das gezogene Teil bewegt sich", async ({
  page,
}) => {
  await openMux(page);
  const [sichtVorher, vorher] = [await sicht(page), await lagen(page)];
  const von = await center(part(page, "Not"));
  await ziehe(page, von, { x: von.x + 12, y: von.y + 90 });
  await ruht(page);
  const nachher = await lagen(page);
  expect(await sicht(page)).toBe(sichtVorher);
  expect(nachher.slice(1)).toEqual(vorher.slice(1));
  expect(nachher[0].y).toBeGreaterThan(vorher[0].y + 40);

  // Ein Zug ist ein Schritt für „Rückgängig“; der Text ändert sich nicht.
  await knopf(page, "Undo").tap();
  await expect.poll(() => lagen(page)).toEqual(vorher);
  await knopf(page, "Redo").tap();
  await expect.poll(() => lagen(page)).toEqual(nachher);
  // Und es liegt nach einem Neustart noch da.
  await page.reload();
  await view(page, "Schematic");
  await expect(part(page, "Not")).toBeVisible();
  await ruht(page);
  for (const [i, b] of (await lagen(page)).entries()) {
    expect(Math.abs(b.x - nachher[i].x)).toBeLessThanOrEqual(2);
    expect(Math.abs(b.y - nachher[i].y)).toBeLessThanOrEqual(2);
  }
});

test("Schaltplan Ablegen: auf ein anderes Teil gelegt rückt es daneben", async ({
  page,
}) => {
  await openMux(page);
  await ziehe(
    page,
    await center(part(page, "Not")),
    await center(part(page, "And 1")),
  );
  await ruht(page);
  const alle = await bausteine(page);
  for (const b of alle.slice(1)) {
    expect(ueberlappt(alle[0].box, b.box), b.id).toBe(false);
  }
});

test("Schaltplan neues Teil: sichtbar, frei, und nichts anderes rückt", async ({
  page,
}) => {
  await openMux(page);
  const feld = await flaeche(page).boundingBox();
  if (!feld) throw new Error("no schematic");
  for (let runde = 1; runde <= 3; runde++) {
    const vorher = await lagen(page);
    await addPart(page, "Nand");
    const alle = await bausteine(page);
    const neu = alle.find((b) => !vorher.some((v) => v.id === b.id));
    if (!neu) throw new Error("no new part");
    expect(neu.box.x).toBeGreaterThanOrEqual(feld.x);
    expect(neu.box.y).toBeGreaterThanOrEqual(feld.y);
    expect(neu.box.x + neu.box.width).toBeLessThanOrEqual(feld.x + feld.width);
    expect(neu.box.y + neu.box.height).toBeLessThanOrEqual(
      feld.y + feld.height,
    );
    for (const b of alle) {
      if (b !== neu) expect(ueberlappt(neu.box, b.box)).toBe(false);
      const v = vorher.find((x) => x.id === b.id);
      if (!v) continue;
      expect(Math.abs(b.x - v.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(b.y - v.y)).toBeLessThanOrEqual(2);
    }
  }
});

test("Schaltplan Kacheln: gehalten und gezogen ordnen sie sich um", async ({
  page,
}) => {
  await openMux(page);
  const hoehe = async (name: string) => (await center(eingang(page, name))).y;
  expect(await hoehe("a")).toBeLessThan(await hoehe("b"));
  const von = await center(eingang(page, "a"));
  await page.mouse.move(von.x, von.y);
  await page.mouse.down();
  await page.waitForTimeout(650);
  await page.mouse.move(von.x, await hoehe("b"), { steps: 6 });
  await page.waitForTimeout(100);
  await page.mouse.up();
  await expect
    .poll(async () => (await hoehe("a")) > (await hoehe("b")))
    .toBe(true);
  // Umgeordnet, nicht umgeschaltet; und es lässt sich zurücknehmen.
  await expect(eingang(page, "a")).toHaveAttribute("aria-pressed", "false");
  await knopf(page, "Undo").tap();
  await expect
    .poll(async () => (await hoehe("a")) < (await hoehe("b")))
    .toBe(true);
});

test("Schaltplan Kacheln rollen, wenn sie nicht alle passen", async ({
  page,
}) => {
  await oeffne(page, "ALU", "02");
  await page.setViewportSize({ width: 852, height: 393 });
  const feld = async () => {
    const box = await flaeche(page).boundingBox();
    if (!box) throw new Error("no schematic");
    return box;
  };
  await expect(flaeche(page)).toHaveAttribute("data-rollt-hoch", "");
  const no = eingang(page, "no");
  const oben = await center(eingang(page, "Bus y, value 0x0000"));
  for (let i = 0; i < 8; i++) {
    await ziehe(page, oben, { x: oben.x, y: oben.y - 60 });
  }
  const [box, f] = [await no.boundingBox(), await feld()];
  if (!box) throw new Error("no tile");
  expect(box.y + box.height).toBeLessThanOrEqual(f.y + f.height);
  await no.tap();
  await expect(no).toHaveAttribute("aria-pressed", "true");
});

test("Schaltplan Sicht: schieben, zoomen, einpassen; sonst steht sie still", async ({
  page,
}) => {
  await openMux(page);
  const eingepasst = await sicht(page);
  const feld = await flaeche(page).boundingBox();
  if (!feld) throw new Error("no schematic");
  const m = { x: feld.x + feld.width / 2, y: feld.y + 24 };
  const kachel = await center(eingang(page, "a"));
  await ziehe(page, m, { x: m.x - 40, y: m.y + 60 });
  await expect.poll(() => sicht(page)).not.toBe(eingepasst);
  // Die Kacheln stehen, wohin man auch schiebt.
  expect(await center(eingang(page, "a"))).toEqual(kachel);

  /** Zwei Finger auf der Fläche; WebKit kennt dafür keinen eigenen Befehl. */
  const finger = (type: string, abstand: number) =>
    flaeche(page).evaluate(
      (el, [type, x, y, abstand]) => {
        el.setPointerCapture = () => undefined;
        for (const [pointerId, seite] of [
          [11, -1],
          [12, 1],
        ]) {
          el.dispatchEvent(
            new PointerEvent(type as string, {
              pointerId,
              pointerType: "touch",
              bubbles: true,
              clientX: x as number,
              clientY: (y as number) + seite * (abstand as number),
            }),
          );
        }
      },
      [type, m.x, m.y + 200, abstand] as const,
    );
  const zoom = async () =>
    Number(await flaeche(page).getAttribute("data-zoom"));
  const vorher = await zoom();
  await finger("pointerdown", 60);
  for (let i = 1; i <= 8; i++) await finger("pointermove", 60 + i * 8);
  await finger("pointerup", 124);
  await expect.poll(zoom).toBeGreaterThan(vorher * 1.5);

  await knopf(page, "Fit").tap();
  await ruht(page);
  expect(await sicht(page)).toBe(eingepasst);

  // Schnell getippt und mit Schwung losgelassen: Die Kamera macht nichts mehr.
  await ziehe(page, m, { x: m.x, y: m.y + 60 });
  const danach = await sicht(page);
  await page.touchscreen.tap(m.x, m.y);
  await page.touchscreen.tap(m.x, m.y);
  await page.waitForTimeout(600);
  expect(await sicht(page)).toBe(danach);
});

test("Schaltplan Kamera steht, während ein Baustein am Rand gehalten wird", async ({
  page,
}) => {
  await openMux(page);
  const vorher = await sicht(page);
  const feld = await flaeche(page).boundingBox();
  if (!feld) throw new Error("no schematic");
  const start = await center(part(page, "Or"));
  const andere = await center(part(page, "Not"));
  for (const x of [feld.x + feld.width - 2, feld.x + 2]) {
    await page.mouse.move(start.x, start.y - 20);
    await page.mouse.down();
    await page.mouse.move(x, start.y - 20, { steps: 12 });
    await page.waitForTimeout(700);
    expect(await sicht(page)).toBe(vorher);
    // Der Baustein liegt am Rand, ganz zu sehen.
    const box = await part(page, "Or").boundingBox();
    if (!box) throw new Error("no part");
    expect(box.x).toBeGreaterThanOrEqual(feld.x + 60);
    expect(box.x + box.width).toBeLessThanOrEqual(feld.x + feld.width - 60);
    await page.mouse.move(start.x, start.y - 20, { steps: 12 });
    await page.mouse.up();
    await ruht(page);
  }
  expect(await sicht(page)).toBe(vorher);
  expect(await center(part(page, "Not"))).toEqual(andere);
});

const ring = (page: Page) =>
  page.getByRole("toolbar", { name: /^Actions for / });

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

test("Schaltplan Halten: Details nennen jeden Pin, nichts wird markiert", async ({
  page,
}) => {
  await openMux(page);
  const auswahl = () =>
    page.evaluate(() => window.getSelection()?.toString() ?? "");
  await longPress(page, part(page, "And 1"));
  const blatt = page.getByRole("dialog", { name: "And 1" });
  await expect(blatt.getByRole("button", { name: /^a\b.*a/ })).toBeVisible();
  expect(await auswahl()).toBe("");
  // Ein Pin aus der Liste wartet auf sein Ziel wie ein angetippter.
  await blatt.getByRole("button", { name: /^out/ }).tap();
  await expect(blatt).toBeHidden();
  await expect(page.getByText("Tap the target")).toBeVisible();
  await knopf(page, "Cancel").tap();

  // Ziehen von der Fläche bis in die Leiste wählt auch dort keinen Text.
  const feld = await flaeche(page).boundingBox();
  if (!feld) throw new Error("no schematic");
  await ziehe(
    page,
    { x: feld.x + 90, y: feld.y + 8 },
    await center(knopf(page, "Undo")),
  );
  expect(await auswahl()).toBe("");
});

test("Schaltplan Bausteine gehen mit den Kacheln, wenn das Blatt aufgeht", async ({
  page,
}) => {
  await openMux(page);
  // Die Person hat die Fläche verschoben: Sie passt sich nicht mehr ein.
  const f = await flaeche(page).boundingBox();
  if (!f) throw new Error("no schematic");
  await page.mouse.move(f.x + 90, f.y + 24);
  await page.mouse.down();
  await page.mouse.move(f.x + 100, f.y + 54, { steps: 6 });
  // Kurz angehalten: ohne Schwung bleibt die Fläche, wo der Finger sie lässt.
  await page.waitForTimeout(120);
  await page.mouse.up();
  const abstand = async () =>
    (await center(part(page, "Or"))).y - (await center(eingang(page, "a"))).y;
  const vorher = await abstand();
  const kachelVorher = (await center(eingang(page, "a"))).y;
  await page.getByRole("button", { name: "Test", exact: true }).tap();
  await expect
    .poll(async () => (await center(eingang(page, "a"))).y)
    .toBeLessThan(kachelVorher - 50);
  await expect
    .poll(async () => Math.abs((await abstand()) - vorher))
    .toBeLessThan(2);
});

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
  const leer = { x: feld.x + 90, y: feld.y + 24 };
  await page.mouse.move(leer.x, leer.y);
  await page.mouse.down();
  await page.mouse.move(leer.x + (feld.x + feld.width - 84 - or.x), leer.y, {
    steps: 8,
  });
  // Kurz angehalten: ohne Schwung bleibt die Fläche, wo der Finger sie lässt.
  await page.waitForTimeout(120);
  await page.mouse.up();
  await page.waitForTimeout(300);
  await part(page, "Or").tap({ position: { x: 20, y: 12 } });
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

test("Schaltplan flüssig", async ({ page }) => {
  await openMux(page);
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
  // Gerendert wird nur, wenn der Zug beginnt.
  expect(messung.commits).toBeLessThan(6);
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
