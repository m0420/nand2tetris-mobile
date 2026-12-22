import { expect, type Locator, type Page, test } from "@playwright/test";

const hdl = (page: Page) => page.getByTestId("editor-hdl");
const row = (page: Page) =>
  page.getByRole("toolbar", { name: "Keyboard row" });
const key = (page: Page, name: string) =>
  row(page).getByRole("button", { name, exact: true });

/**
 * Open a new line below "PARTS:". The phone has no End key, so a tap behind the
 * text puts the cursor at the end of the line.
 */
async function newPartLine(page: Page): Promise<void> {
  await hdl(page)
    .locator(".cm-line")
    .filter({ hasText: "PARTS:" })
    .tap({ position: { x: 200, y: 10 } });
  await page.keyboard.press("Enter");
}

/** Open Not.hdl and put the cursor on a new line for a part. */
async function openNot(page: Page): Promise<void> {
  await page.goto("bauen/platine/01/werkbank/Not");
  await newPartLine(page);
}

const KEYS: Record<string, string> = {
  "(": "Parentheses",
  "=": "Equals sign",
  ",": "Comma",
  ";": "Semicolon",
};

/** Type words on the keyboard and tap the symbols on the keyboard row. */
async function enter(page: Page, code: string): Promise<void> {
  for (const part of code.split(/([(){};=,])/)) {
    if (part === "") continue;
    if (KEYS[part]) await key(page, KEYS[part]).tap();
    // A typed ")" steps over the one the row has put in.
    else await page.keyboard.type(part);
  }
}

test("Not über die Tastaturzeile fertigschreiben", async ({ page }) => {
  await openNot(page);

  await enter(page, "Nand(a=in, b=in, out=out);");
  await expect(hdl(page)).toContainText("Nand(a=in, b=in, out=out);");

  await key(page, "Test").tap();
  await expect(page.getByRole("status")).toHaveText("All 2 rows match");
});

// CodeMirror draws a dotted frame around a focused editor; its top edge showed
// as a line under the view switch. The cursor marks the focus.
test("Editor mit Fokus hat keinen Rahmen", async ({ page }) => {
  await openNot(page);
  const editor = page.locator(".cm-editor");
  await expect(editor).toHaveClass(/cm-focused/);
  await expect(editor).toHaveCSS("outline-style", "none");
});

test("Teil + fügt leere Anschlüsse ein", async ({ page }) => {
  await openNot(page);

  await key(page, "Part +").tap();
  const picker = page.getByRole("dialog", { name: "Insert part" });
  const part = (name: string) =>
    picker.getByRole("button", { name: new RegExp(`^${name} `) });
  await expect(part("Nand")).toBeVisible();
  await expect(part("HalfAdder")).toHaveCount(0);
  // Suchfeld, Hinweis und Gruppen im Rhythmus: Nichts stößt an den Fokusring.
  const unten = async (ziel: Locator) => {
    const box = await ziel.boundingBox();
    return (box?.y ?? 0) + (box?.height ?? 0);
  };
  const hinweis = picker.getByText("Computation always uses");
  const feld = picker.getByRole("textbox", { name: "Search parts" });
  // Erst messen, wenn das Blatt ruht.
  await expect
    .poll(async () => (await hinweis.boundingBox())!.y - (await unten(feld)))
    .toBeGreaterThanOrEqual(12);
  await expect
    .poll(
      async () =>
        (await picker.getByRole("heading", { name: "Built in" }).boundingBox())!
          .y - (await unten(hinweis)),
    )
    .toBeGreaterThanOrEqual(12);
  await picker.getByRole("textbox", { name: "Search parts" }).fill("nan");
  await part("Nand").tap();

  // The first part takes the place of the template's placeholder line.
  await expect(hdl(page)).toContainText("Nand(a= , b= , out= );");
  await expect(hdl(page)).not.toContainText("Replace this comment");
  // The cursor waits at the first connection, and the row is back.
  await expect(row(page)).toBeVisible();
  await page.keyboard.type("in");
  await expect(hdl(page)).toContainText("Nand(a= in, b= , out= );");

  await key(page, "Undo").tap();
  await expect(hdl(page)).not.toContainText("a= in");
});

test("kein Monaco auf dem iPhone", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));

  for (const path of [
    "bauen/platine/01/werkbank/Not",
    "bauen/werkzeug/asm",
  ]) {
    await page.goto(path);
    await expect(page.locator(".cm-editor").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
  }

  expect(requests.filter((url) => /monaco/i.test(url))).toEqual([]);
});

test("Hervorhebung der Fehlerzeile", async ({ page }) => {
  await openNot(page);

  await enter(page, "Nand(;");

  await expect(hdl(page).locator(".cm-errorLine")).toContainText("Nand(;");
  await expect(hdl(page).locator(".cm-margin-note")).toBeVisible();
});

/** Die Höhen aller Zeilen des Editors, ohne die Zeile mit dem Cursor. */
const zeilenHoehen = (page: Page) =>
  hdl(page)
    .locator(".cm-line")
    .evaluateAll((zeilen) =>
      zeilen.map((zeile) => Math.round(zeile.getBoundingClientRect().height)),
    );

test("Editor ruhig: beim Tippen kein Fehlerblock und keine Verschiebung", async ({
  page,
}) => {
  await openNot(page);
  // Die iOS-Tastatur darf Namen nicht korrigieren, groß schreiben oder unterstreichen.
  const feld = page.getByTestId("editor-hdl");
  await expect(feld).toHaveAttribute("autocorrect", "off");
  await expect(feld).toHaveAttribute("autocapitalize", "off");
  await expect(feld).toHaveAttribute("spellcheck", "false");
  // Zählt jede Randnotiz, die je ins Dokument kam, auch eine für einen Frame.
  await page.evaluate(() => {
    const fenster = window as unknown as { notizen: number };
    fenster.notizen = 0;
    new MutationObserver((aenderungen) => {
      for (const aenderung of aenderungen) {
        for (const knoten of aenderung.addedNodes) {
          if (
            knoten instanceof Element &&
            (knoten.matches(".cm-margin-note") ||
              knoten.querySelector(".cm-margin-note"))
          ) {
            fenster.notizen++;
          }
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
  const notizen = () =>
    page.evaluate(() => (window as unknown as { notizen: number }).notizen);
  const vorher = await zeilenHoehen(page);

  // Zeichenweise, mit einer Pause mitten im halben Satz: Der Text wird dabei
  // übersetzt, und der Fehler bleibt leise.
  const code = "Nand(a=in, b=in, out=out);";
  const pause = code.indexOf("b=in") + 2;
  for (const [i, zeichen] of [...code].entries()) {
    if (KEYS[zeichen]) await key(page, KEYS[zeichen]).tap();
    else await page.keyboard.type(zeichen);
    if (i === pause) {
      await page.waitForTimeout(800);
      expect(await notizen()).toBe(0);
    }
    const jetzt = await zeilenHoehen(page);
    // Alle Zeilen vor der getippten behalten ihre Höhe.
    expect(jetzt.slice(0, vorher.length - 2)).toEqual(
      vorher.slice(0, vorher.length - 2),
    );
  }
  expect(await notizen()).toBe(0);
  await expect(hdl(page)).toContainText("Nand(a=in, b=in, out=out);");

  await key(page, "Test").tap();
  await expect(page.getByRole("status")).toHaveText("All 2 rows match");
});

const liste = (page: Page) => page.locator(".cm-tooltip-autocomplete");
const eintrag = (page: Page, name: string) =>
  liste(page).locator("li").filter({ hasText: new RegExp(`^${name}`) });

test("Editor Vervollständigung: Na tippen und Nand antippen", async ({
  page,
}) => {
  await openNot(page);

  await page.keyboard.type("Na");
  await expect(eintrag(page, "Nand")).toBeVisible();
  // Nur erlaubte Chips, nur solche, die mit dem Getippten beginnen.
  await expect(eintrag(page, "Not")).toHaveCount(0);
  await expect(eintrag(page, "Nand")).toContainText("a, b, out");
  const box = await eintrag(page, "Nand").boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  // Die Liste sitzt über der Tastaturzeile.
  const zeile = await row(page).boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(
    zeile?.y ?? 0,
  );

  await eintrag(page, "Nand").tap();
  await expect(hdl(page)).toContainText("Nand(a= , b= , out= );");
  await expect(liste(page)).toHaveCount(0);
  // Der Cursor wartet hinter `a=`; weiter geht es mit dem nächsten Anschluss.
  await page.keyboard.type("in");
  await expect(hdl(page)).toContainText("Nand(a= in, b= , out= );");
  await key(page, "Next pin").tap();
  await page.keyboard.type("in");
  await expect(hdl(page)).toContainText("Nand(a= in, b= in, out= );");
});

test("Editor Vervollständigung: rechts vom = nur eigene Namen", async ({
  page,
}) => {
  await openNot(page);

  await page.keyboard.type("Nand(");
  await expect(eintrag(page, "a")).toBeVisible();
  await expect(liste(page).locator("li")).toHaveText([/^a/, /^b/, /^out/]);

  await eintrag(page, "a").tap();
  await expect(hdl(page)).toContainText("Nand(a=");
  // Rechts stehen nur die eigenen Pins und die Konstanten, kein Chip.
  await expect(liste(page).locator("li")).toHaveText([
    "in",
    "out",
    "true",
    "false",
  ]);
});

test("Editor Kopfkommentar: Karte klappt per Tipp auf und zu", async ({
  page,
}) => {
  await page.goto("bauen/platine/01/werkbank/Xor");
  const karte = page.locator(".cm-header-comment");
  const zeile = (text: string) =>
    hdl(page).locator(".cm-line").filter({ hasText: text });

  await expect(karte).toHaveCount(1);
  const box = await karte.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await expect(karte.locator("svg")).toBeVisible();
  // Rechts wie links im Seitenrand, und keine leere Zeile darüber.
  const seite = page.viewportSize()?.width ?? 0;
  const amRand = async () => {
    const k = await karte.boundingBox();
    expect(k?.x).toBeCloseTo(16, 0);
    expect((k?.x ?? 0) + (k?.width ?? 0)).toBeCloseTo(seite - 16, 0);
    const oben = await page.locator(".cm-content").boundingBox();
    expect((k?.y ?? 0) - (oben?.y ?? 0)).toBeLessThanOrEqual(16);
  };
  await amRand();
  await expect(karte).toHaveAttribute("aria-expanded", "false");
  await expect(zeile("File name")).toHaveCount(0);

  await karte.tap();
  await expect(zeile("File name")).toHaveCount(1);
  await expect(karte).toHaveAttribute("aria-expanded", "true");
  expect((await karte.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await amRand();

  await karte.tap();
  await expect(zeile("File name")).toHaveCount(0);
  await expect(karte).toHaveAttribute("aria-expanded", "false");

  // Die Zeilennummern bleiben neben ihrer Zeile.
  await expect
    .poll(async () => {
      const chip = await zeile("CHIP Xor").boundingBox();
      const nummer = await page
        .locator(".cm-lineNumbers .cm-gutterElement")
        .getByText("9", { exact: true })
        .boundingBox();
      return Math.abs((chip?.y ?? 0) - (nummer?.y ?? 0));
    })
    .toBeLessThanOrEqual(1);
  // Umkehrprobe: Als Blöcke legen die Platzhalter eine Leerzeile darüber.
  await page.addStyleTag({
    content:
      ".Editor .cm-line:has(> .cm-header-comment) { display: block !important }",
  });
  await expect
    .poll(async () => {
      const k = await karte.boundingBox();
      const oben = await page.locator(".cm-content").boundingBox();
      return (k?.y ?? 0) - (oben?.y ?? 0);
    })
    .toBeGreaterThan(16);
});
