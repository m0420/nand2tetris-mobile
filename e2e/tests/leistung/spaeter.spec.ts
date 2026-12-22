import { expect, type Page, test } from "@playwright/test";

// Budgets of docs/architektur/qualitaet.md, section 8, that measure the
// workbench. Lines that start with the budget ID are the report of this run.

const sheet = (page: Page) =>
  page.getByRole("region", { name: "Task, test and pins" });

const median = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

async function open(page: Page, chip: string, chapter = "01") {
  await page.goto(`bauen/platine/${chapter}/werkbank/${chip}`);
  await expect(
    page.locator(".cm-line").filter({ hasText: `CHIP ${chip}` }),
  ).toBeVisible();
}

/**
 * Zieht den gedrückten Finger, ein Schritt je Frame. Kein Frame ist länger als
 * das Budget; zurück kommt die Arbeit je Frame.
 */
async function measureDrag(
  page: Page,
  name: string,
  steps: number,
  at: (step: number) => { x: number; y: number },
) {
  await page.evaluate(() => {
    const gaps: number[] = [];
    const work: number[] = [];
    let busy = 0;
    let last: number | undefined;
    // Eine eigene Nachricht läuft erst nach allem, was vorher anstand: nach
    // Reacts Rendern bzw. nach Stil und Layout des Frames.
    const after = (done: () => void) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        done();
      };
      channel.port2.postMessage(null);
    };
    let start = 0;
    addEventListener("pointermove", () => (start = performance.now()), true);
    addEventListener("pointermove", () =>
      after(() => (busy += performance.now() - start)),
    );
    const tick = (now: number) => {
      const begin = performance.now();
      if (last !== undefined) gaps.push(now - last);
      last = now;
      after(() => {
        work.push(busy + performance.now() - begin);
        busy = 0;
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    Object.assign(window, { l3: { gaps, work } });
  });
  for (let step = 1; step <= steps; step++) {
    const { x, y } = at(step);
    await page.mouse.move(x, y);
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => done(null))),
    );
  }
  const { gaps, work } = await page.evaluate(
    () =>
      (window as unknown as { l3: { gaps: number[]; work: number[] } }).l3,
  );

  const gap = Math.max(...gaps);
  const busiest = Math.max(...work);
  const typical = median(work);
  console.log(
    `L3 ${name}: längster Frame ${gap.toFixed(1)} ms, Arbeit je Frame typisch ${typical.toFixed(1)} ms, höchstens ${busiest.toFixed(1)} ms (${work.length} Frames)`,
  );
  expect(work.length).toBeGreaterThanOrEqual(steps - 20);
  expect(gap).toBeLessThanOrEqual(34);
  return { busiest, typical };
}

test("L3 lange Frames beim Blatt-Ziehen", async ({ page }) => {
  await open(page, "Xor");
  const grip = sheet(page).getByRole("button", { name: "Resize sheet" });
  const box = await grip.boundingBox();
  if (!box) throw new Error("Der Griff ist nicht zu sehen");
  const x = box.x + box.width / 2;

  await page.mouse.move(x, box.y + box.height / 2);
  await page.mouse.down();
  // Bis fast ganz oben und zurück.
  const top = 120;
  const { busiest } = await measureDrag(page, "Blatt ziehen", 120, (step) => {
    const way = step <= 60 ? step : 120 - step;
    return { x, y: box.y - ((box.y - top) * way) / 60 };
  });
  expect(busiest).toBeLessThanOrEqual(16.7);
  await page.mouse.up();
});

test("L3 lange Frames beim Schieben eines großen Schaltplans", async ({
  page,
}) => {
  // 16 Bausteine und über 60 Leitungen: Jede weicht allen anderen aus.
  await open(page, "Add16", "02");
  await page
    .locator(".cm-line")
    .filter({ hasText: "Replace this comment" })
    .selectText();
  await page.keyboard.insertText(
    Array.from(
      { length: 16 },
      (_, i) =>
        `FullAdder(a=a[${i}], b=b[${i}], c=${i ? `c${i}` : "false"}, sum=out[${i}], carry=c${i + 1});`,
    ).join("\n"),
  );
  await page.getByRole("button", { name: "Schematic", exact: true }).tap();
  const plan = page.getByTestId("schaltplan");
  await expect(plan.locator("rect[data-teil]")).toHaveCount(16);
  const box = await plan.boundingBox();
  if (!box) throw new Error("Der Schaltplan ist nicht zu sehen");
  const [x, y] = [box.x + box.width / 2, box.y + 4];
  const before = await plan.getAttribute("data-sicht");

  await page.mouse.move(x, y);
  await page.mouse.down();
  // Der Anfang des Zugs rendert einmal; gemessen wird das Schieben.
  await page.mouse.move(x + 12, y + 12);
  const { typical } = await measureDrag(
    page,
    "Schaltplan schieben",
    90,
    (step) => ({
      x: x + 12 + 40 * Math.sin(step / 10),
      y: y + 12 + 40 * Math.sin(step / 10),
    }),
  );
  // Bei einem so großen Bild zählt der typische Schritt, nicht ein einzelner
  // Ausreißer.
  expect(typical).toBeLessThanOrEqual(16.7);
  expect(await plan.getAttribute("data-sicht")).not.toBe(before);
  await page.mouse.up();
});

test("L3 lange Frames, während die Werkbank rendert", async ({ page }) => {
  // Zurück-Wischen rendert sie bei jedem Schritt; RAM8 hat eine lange
  // Vergleichsdatei, die dabei niemand neu lesen darf.
  await open(page, "RAM8", "03");
  await page.mouse.move(4, 400);
  await page.mouse.down();
  // Der erste Schritt deckt die Platine darunter auf; gemessen wird das Ziehen.
  await page.mouse.move(14, 400);
  const { busiest } = await measureDrag(
    page,
    "Werkbank zurückwischen",
    60,
    (step) => ({ x: 14 + step, y: 400 }),
  );
  expect(busiest).toBeLessThanOrEqual(16.7);
  await page.mouse.move(4, 400);
  await page.mouse.up();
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
