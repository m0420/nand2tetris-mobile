import { expect, type Page, test } from "@playwright/test";

// Budgets of docs/architektur/qualitaet.md, section 8, that measure the
// workbench. Lines that start with the budget ID are the report of this run.

const sheet = (page: Page) =>
  page.getByRole("region", { name: "Task, test and pins" });

async function open(page: Page, chip: string) {
  await page.goto(`bauen/platine/01/werkbank/${chip}`);
  await expect(
    page.locator(".cm-line").filter({ hasText: `CHIP ${chip}` }),
  ).toBeVisible();
}

test("L3 lange Frames beim Blatt-Ziehen", async ({ page }) => {
  await open(page, "Xor");
  const grip = sheet(page).getByRole("button", { name: "Resize sheet" });
  const box = await grip.boundingBox();
  if (!box) throw new Error("Der Griff ist nicht zu sehen");
  const x = box.x + box.width / 2;
  const frame = () =>
    page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => done(null))),
    );

  await page.mouse.move(x, box.y + box.height / 2);
  await page.mouse.down();
  await page.evaluate(() => {
    const frames: number[] = [];
    let last: number | undefined;
    const tick = (now: number) => {
      if (last !== undefined) frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    (window as unknown as { frames_: number[] }).frames_ = frames;
  });
  // Bis fast ganz oben und zurück, ein Schritt je Frame.
  const top = 120;
  for (let step = 1; step <= 120; step++) {
    const way = step <= 60 ? step : 120 - step;
    await page.mouse.move(x, box.y - ((box.y - top) * way) / 60);
    await frame();
  }
  const frames = await page.evaluate(
    () => (window as unknown as { frames_: number[] }).frames_,
  );
  await page.mouse.up();

  const max = Math.max(...frames);
  // Das Budget meint mit „über 17 ms“ einen verpassten Frame. Die Uhr des
  // Testbrowsers streut auch im Leerlauf zwischen 14 und 19 ms, deshalb zählt
  // erst, was näher an zwei Frames liegt als an einem.
  const long = frames.filter((ms) => ms > 25).length / frames.length;
  console.log(
    `L3 Blatt ziehen: längster Frame ${max.toFixed(1)} ms, ${(long * 100).toFixed(1)} % mit verpasstem Frame (${frames.length} Frames)`,
  );
  expect(max).toBeLessThanOrEqual(34);
  expect(long).toBeLessThanOrEqual(0.02);
});

test("L4 Testlauf eines Kapitel-1-Chips bis 1 s", async ({ page }) => {
  // Mux8Way16 hat die meisten Leitungen. Sieben 16-Bit-Teile wie in einer
  // fertigen Datei, aber ohne deren Verdrahtung zu verraten.
  await open(page, "Mux8Way16");
  await page
    .locator(".cm-line")
    .filter({ hasText: "PARTS:" })
    .tap({ position: { x: 200, y: 10 } });
  await page.keyboard.press("Enter");
  await page.keyboard.insertText(
    [
      "Or16(a=a, b=b, out=w1);",
      "Or16(a=c, b=d, out=w2);",
      "Or16(a=e, b=f, out=w3);",
      "Or16(a=g, b=h, out=w4);",
      "Or16(a=w1, b=w2, out=w5);",
      "Or16(a=w3, b=w4, out=w6);",
      "Or16(a=w5, b=w6, out=out);",
    ].join(" "),
  );
  await expect(page.locator(".cm-margin-note")).toHaveCount(0);
  await page
    .getByRole("toolbar", { name: "Keyboard row" })
    .getByRole("button", { name: "Hide keyboard" })
    .tap();
  const button = sheet(page).getByRole("button", { name: "Test", exact: true });
  await expect(button).toBeVisible();

  // Vom Tipp bis zum Ergebnis im Automaten: Dann zählt die Statuszeile die
  // Zeilen, noch vor der Staffelung.
  await page.evaluate(() => {
    const report = window as unknown as { duration_?: number };
    let start = 0;
    document.addEventListener("click", () => (start ||= performance.now()), {
      capture: true,
    });
    new MutationObserver((_, observer) => {
      const status = document.querySelector("output")?.textContent ?? "";
      if (!start || !/ of \d+|differ|match/.test(status)) return;
      report.duration_ = performance.now() - start;
      observer.disconnect();
    }).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  await button.tap();
  const handle = await page.waitForFunction(
    () => (window as unknown as { duration_?: number }).duration_,
  );
  const duration = Math.round((await handle.jsonValue()) as number);

  console.log(`L4 Testlauf Mux8Way16 ${duration} ms`);
  expect(duration).toBeLessThanOrEqual(1000);
});

// K6: auch die Frames während Übergang und Staffelung (L3).
test.fixme("L5 Staffelung der Testzeilen bis 1,5 s", () => {});
