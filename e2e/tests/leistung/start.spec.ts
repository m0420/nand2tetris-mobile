import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { type Browser, expect, type Page, test } from "@playwright/test";

// Budgets L1, L2 and L6 of docs/architektur/qualitaet.md, section 8. Lines that
// start with the budget ID are the report of this run.

// The first screen of the app. K5 replaces the project list with the Platine.
const START = { path: "projects", element: ".menu-page" };
const RUNS = 3;
const BUILD = join(__dirname, "..", "..", "..", "web", "build");

declare global {
  interface Window {
    /** Callbacks fired so far, and intervals that are still set. */
    __timers: () => { fired: number; intervals: number };
  }
}

const median = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/** Runs `measure` on a page with an empty cache. */
async function onNewPage<T>(
  browser: Browser,
  measure: (page: Page) => Promise<T>,
): Promise<T> {
  const context = await browser.newContext();
  try {
    return await measure(await context.newPage());
  } finally {
    await context.close();
  }
}

/** Runs in the page before the app, to see what it schedules. */
function countTimers() {
  let fired = 0;
  const intervals = new Set<number>();
  const counted = (handler: TimerHandler) =>
    typeof handler === "function"
      ? (...args: unknown[]) => {
          fired++;
          handler(...args);
        }
      : handler;
  const raf = window.requestAnimationFrame.bind(window);
  const timeout = window.setTimeout.bind(window);
  const interval = window.setInterval.bind(window);
  const clear = window.clearInterval.bind(window);
  window.requestAnimationFrame = (callback) =>
    raf((time) => {
      fired++;
      callback(time);
    });
  window.setTimeout = ((handler: TimerHandler, ms?: number, ...args: unknown[]) =>
    timeout(counted(handler), ms, ...args)) as typeof window.setTimeout;
  window.setInterval = ((handler: TimerHandler, ms?: number, ...args: unknown[]) => {
    const id = interval(counted(handler), ms, ...args);
    intervals.add(id);
    return id;
  }) as typeof window.setInterval;
  // Both functions clear timeouts as well as intervals.
  window.clearInterval = window.clearTimeout = (id) => {
    intervals.delete(id as number);
    clear(id);
  };
  window.__timers = () => ({ fired, intervals: intervals.size });
}

test("L1 Start bis zum ersten Bildschirm", async ({ browser }) => {
  const times: number[] = [];
  for (let run = 0; run < RUNS; run++) {
    times.push(
      await onNewPage(browser, async (page) => {
        await page.goto(START.path, { waitUntil: "commit" });
        const visibleAt = await page.waitForFunction(
          (selector) =>
            document.querySelector(selector)?.checkVisibility()
              ? performance.now()
              : 0,
          START.element,
          { polling: "raf" },
        );
        return Math.round((await visibleAt.jsonValue()) as number);
      }),
    );
  }
  console.log(
    `L1 Start bis ${START.path} sichtbar: Median ${median(times)} ms (Budget 600 ms, Läufe ${times.join(", ")})`,
  );
  expect(median(times)).toBeLessThanOrEqual(600);
});

test("L2 Haupt-Bundle", () => {
  const html = readFileSync(join(BUILD, "index.html"), "utf8");
  const entry = /<script type="module"[^>]* src="\/web-ide\/([^"]+)"/.exec(
    html,
  )?.[1];
  expect(entry, "entry script in web/build/index.html").toBeDefined();
  // Kilobytes of 1000 bytes, as Vite reports them.
  const size = gzipSync(readFileSync(join(BUILD, entry as string))).length;
  console.log(
    `L2 Haupt-Bundle ${entry}: ${(size / 1000).toFixed(1)} kB gzip (Budget 120 kB)`,
  );
  expect(size).toBeLessThanOrEqual(120_000);
});

test("L6 Leerlauf", async ({ browser }) => {
  // The runs only count, so they can rest at the same time.
  const runs = await Promise.all(
    Array.from({ length: RUNS }, () =>
      onNewPage(browser, async (page) => {
        await page.addInitScript(countTimers);
        await page.goto(START.path);
        await expect(page.locator(START.element)).toBeVisible();
        await page.waitForTimeout(5000);
        const before = await page.evaluate(() => window.__timers());
        await page.waitForTimeout(2000);
        const after = await page.evaluate(() => window.__timers());
        return after.fired - before.fired + after.intervals;
      }),
    ),
  );
  console.log(
    `L6 Leerlauf: Median ${median(runs)} Rückrufe und Intervalle in 2 s nach 5 s Ruhe (Budget 0, Läufe ${runs.join(", ")})`,
  );
  expect(median(runs)).toBe(0);
});
