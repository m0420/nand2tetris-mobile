import { expect, type Locator, type Page, test } from "@playwright/test";

// Phone layout (task A2). Every route is checked upright and sideways, and on
// tool pages every panel of the segmented control.

// Kept for orientation only: it describes the legacy tool pages under their old
// routes. Since K1 the app starts elsewhere, and it is no baseline.
test.skip(true, "Legacy reference, not a baseline for the app");

const ROUTES = [
  { path: "projects", sentinel: ".menu-page", segments: [] },
  { path: "chip", sentinel: ".ChipPage", segments: ["HDL", "Pins", "Test"] },
  {
    path: "cpu",
    sentinel: ".CpuPage",
    segments: ["ROM", "RAM", "Screen", "Test"],
  },
  {
    path: "asm",
    sentinel: ".AsmPage",
    segments: ["Source", "Result", "Compare"],
  },
  {
    path: "vm",
    sentinel: ".VmPage",
    segments: ["Code", "Stack", "Memory", "Screen", "Test"],
  },
  {
    path: "compiler",
    sentinel: ".CompilerPage",
    segments: ["Files", "Code", "Output"],
  },
  { path: "bitmap", sentinel: ".BitmapPage", segments: [] },
  { path: "util", sentinel: "#util_setBin", segments: [] },
];
type Route = (typeof ROUTES)[number];

const TOOL_ROUTES = ROUTES.filter(({ segments }) => segments.length > 0);

const ORIENTATIONS = [
  { name: "hoch", viewport: { width: 393, height: 659 }, panels: 1 },
  { name: "quer", viewport: { width: 734, height: 343 }, panels: 2 },
];

async function open(page: Page, { path, sentinel }: Route) {
  await page.goto(path);
  await expect(page.locator(sentinel).first()).toBeAttached();
  await expect(page.locator(".tabbar")).toBeVisible();
}

/** Runs the check on the page, or once per panel where there are panels. */
async function onEveryPanel(
  page: Page,
  route: Route,
  check: (label: string) => Promise<void>,
) {
  await open(page, route);
  if (route.segments.length === 0) {
    await check(route.path);
  }
  for (const name of route.segments) {
    await page.getByRole("tab", { name, exact: true }).first().click();
    await check(`${route.path} ${name}`);
  }
}

/** Opens the overflow menus of the run controls, so they are checked too. */
async function openRunMenus(page: Page) {
  for (const more of await page.locator(".dock-more:visible").all()) {
    if ((await more.getAttribute("aria-expanded")) === "false") {
      await more.click();
    }
  }
}

/** Controls that stick out of the screen and cannot be scrolled into it. */
function clippedControls() {
  const scrolls = (element: Element) => {
    for (let e = element.parentElement; e; e = e.parentElement) {
      const { overflowX } = getComputedStyle(e);
      if (
        (overflowX === "auto" || overflowX === "scroll") &&
        e.scrollWidth > e.clientWidth + 1
      ) {
        return true;
      }
    }
    return false;
  };
  return [...document.querySelectorAll("button, a, select, input, textarea")]
    .filter((e) => e.checkVisibility())
    .filter((e) => {
      const { left, right, width } = e.getBoundingClientRect();
      return width > 0 && (left < -1 || right > window.innerWidth + 1);
    })
    .filter((e) => !scrolls(e))
    .map((e) => e.outerHTML.slice(0, 120));
}

/** Panels that scroll sideways as a whole, which also swallows swipes. */
function widePanels() {
  return [...document.querySelectorAll("article.panel")]
    .filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1)
    .map((e) => `${e.className} ${e.scrollWidth}>${e.clientWidth}`);
}

function smallTargets() {
  return [...document.querySelectorAll("button, a, select, [role=tab]")]
    .filter((e) => e.checkVisibility({ visibilityProperty: true }))
    .map((e) => ({ e, box: e.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && box.height > 0)
    .filter(({ box }) => box.width < 43.5 || box.height < 43.5)
    .map(
      ({ e, box }) =>
        `${Math.round(box.width)}x${Math.round(box.height)} ${e.outerHTML.slice(0, 120)}`,
    );
}

function smallInputs() {
  return [...document.querySelectorAll("input, select, textarea")]
    .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16)
    .map((e) => e.outerHTML.slice(0, 120));
}

/** Whether a tap in the middle of the element reaches it. */
async function isTappable(target: Locator) {
  return target.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2,
    );
    return element.contains(hit);
  });
}

async function swipe(target: Locator, dx: number) {
  const touch = (clientX: number) => [{ identifier: 0, clientX, clientY: 200 }];
  await target.dispatchEvent("touchstart", {
    touches: touch(200),
    changedTouches: touch(200),
    targetTouches: touch(200),
  });
  await target.dispatchEvent("touchend", {
    touches: [],
    changedTouches: touch(200 + dx),
    targetTouches: [],
  });
}

for (const { name, viewport, panels } of ORIENTATIONS) {
  test.describe(name, () => {
    test.use({ viewport });

    for (const route of ROUTES) {
      test(`kein Überlauf: /${route.path}`, async ({ page }) => {
        await onEveryPanel(page, route, async (label) => {
          await openRunMenus(page);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          expect(overflow, label).toBeLessThanOrEqual(0);
          expect(await page.evaluate(clippedControls), label).toEqual([]);
          // The editor follows a narrower panel a moment later.
          await expect
            .poll(() => page.evaluate(widePanels), { message: label })
            .toEqual([]);
        });
      });

      test(`Touch-Ziele: /${route.path}`, async ({ page }) => {
        await onEveryPanel(page, route, async (label) => {
          await openRunMenus(page);
          expect(await page.evaluate(smallTargets), label).toEqual([]);
        });
      });

      test(`Schriftgröße: /${route.path}`, async ({ page }) => {
        await onEveryPanel(page, route, async (label) => {
          await openRunMenus(page);
          expect(await page.evaluate(smallInputs), label).toEqual([]);
        });
      });
    }

    // The bitmap editor and the converter have nothing to run.
    for (const route of TOOL_ROUTES) {
      test(`Laufleiste sichtbar: /${route.path}`, async ({ page }) => {
        await onEveryPanel(page, route, async (label) => {
          const buttons = page.locator(".dock-item:visible button:visible");
          await expect(buttons.first(), label).toBeVisible();
          for (const button of await buttons.all()) {
            // Without scrolling: it has to be there already.
            await expect(button, label).toBeInViewport({ ratio: 1 });
            // Disabled buttons take no pointer events.
            if (await button.isEnabled()) {
              expect(await isTappable(button), label).toBe(true);
            }
          }
        });
      });

      test(`Segmente: /${route.path}`, async ({ page }) => {
        await open(page, route);
        const tabs = page.locator(".segments [role=tab]");
        const selected = page.locator('.segments [aria-selected="true"]');
        await expect(tabs).toHaveText(route.segments);

        for (const segment of route.segments) {
          await tabs.getByText(segment, { exact: true }).click();
          await expect(page.locator(".segment:visible")).toHaveCount(panels);
        }

        await tabs.first().click();
        for (const segment of route.segments.slice(1)) {
          await swipe(page.locator(".segment.on article.panel").first(), -120);
          await expect(selected).toHaveText(segment);
        }
        await swipe(page.locator(".segment.on article.panel").first(), 120);
        await expect(selected).toHaveText(route.segments.at(-2) as string);
      });
    }

    // Both used to be covered: by the tracking banner and by the screen panel.
    for (const [path, segment] of [
      ["cpu", "Test"],
      ["vm", "Code"],
    ]) {
      test(`Editor antippbar: /${path}`, async ({ page }) => {
        const route = ROUTES.find((r) => r.path === path) as Route;
        await open(page, route);
        await page.getByRole("tab", { name: segment, exact: true }).click();
        const editor = page
          .locator(".segment.on")
          .first()
          .locator('.cm-editor, textarea[data-testid^="editor-"]')
          .first();
        await expect(editor).toBeVisible();
        const box = await editor.boundingBox();
        expect(box?.width).toBeGreaterThan(200);
        expect(box?.height).toBeGreaterThanOrEqual(44);
        expect(await isTappable(editor)).toBe(true);
      });
    }
  });
}

test.describe("Projekt öffnet Werkzeug", () => {
  const openFile = async (page: Page, project: string, file: string) => {
    await page.goto("projects");
    await page.getByRole("button", { name: project }).click();
    await page.getByRole("button", { name: file, exact: true }).click();
  };

  test("01 Mux opens the hardware simulator", async ({ page }) => {
    await openFile(page, "01 Boolean Logic", "Mux");
    await expect(page).toHaveURL(/\/chip$/);
    await expect(page.getByTestId("chip-picker")).toHaveValue("Mux");
    // The file name sits in the folded header comment.
    await expect(page.getByTestId("editor-hdl")).toContainText("CHIP Mux");
  });

  test("04 Mult.asm opens the assembler", async ({ page }) => {
    await openFile(page, "04 Machine Language", "Mult.asm");
    await expect(page).toHaveURL(/\/asm$/);
    await expect(page.locator(".segments-title")).toHaveText("Mult.asm");
  });

  test("07 SimpleAdd opens the VM emulator", async ({ page }) => {
    await openFile(page, "07 Virtual Machine: Stack", "SimpleAdd");
    await expect(page).toHaveURL(/\/vm$/);
    await expect(page.locator(".VmPage .program")).toContainText("push");
  });

  test("the tab bar returns to the last tool", async ({ page }) => {
    await openFile(page, "01 Boolean Logic", "Mux");
    const tabbar = page.locator(".tabbar");
    await tabbar.getByRole("link", { name: "More" }).click();
    await tabbar.getByRole("link", { name: "Workshop" }).click();
    await expect(page).toHaveURL(/\/chip$/);
  });
});
