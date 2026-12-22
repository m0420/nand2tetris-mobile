// Der Katalog-Lauf (docs/architektur/qualitaet.md 5 und 7): jeder Zustand des
// Katalogs in vier Varianten gegen den Web-Build. `npm run katalog -w e2e`.
// KATALOG_FEHLERPROBE=1 zeigt statt der Bausteine absichtliche Fehler und
// verlangt, dass jede Prüfung den ihren meldet.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import {
  type Auftrag,
  type Fund,
  pruefe,
  type Variante,
} from "../../katalog/pruefungen";

const PROBE = process.env.KATALOG_FEHLERPROBE === "1";
// Jeder Zustand steht eine Sekunde (Z7). Weil das nur Warten ist, prüft jede
// Variante auf mehreren Seiten zugleich.
const SEITEN = 6;

const web = join(__dirname, "../../../web/src/mobil/theme");
const TOKENS = [
  ...new Set(
    [
      ...readFileSync(join(web, "tokens.gen.css"), "utf8").matchAll(
        /^\s*(--[\w-]+):/gm,
      ),
    ].map((treffer) => treffer[1]),
  ),
];
const DAUERN = [
  0,
  ...Object.values(
    JSON.parse(
      readFileSync(join(__dirname, "../../../docs/design/tokens.json"), "utf8"),
    ).motion,
  ).filter((wert): wert is number => typeof wert === "number"),
];
// Unter reduzierter Bewegung bleiben nur die Rückmeldung auf den Druck (`tap`)
// und die Überblendung (`fade`), die jeden Wechsel ersetzt (R6, theme.md).
const KURZ = [0, 120, 150];

const VARIANTEN: [string, Variante][] = [
  ["Hell 17", { theme: "light", schrift: 17, locale: "en" }],
  ["Dunkel 17", { theme: "dark", schrift: 17, locale: "en" }],
  ["Hell 23 lang", { theme: "light", schrift: 23, locale: "lang" }],
  ["Hell 53 lang", { theme: "light", schrift: 53, locale: "lang" }],
];

async function oeffne(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto(PROBE ? "katalog?fehlerprobe=1" : "katalog");
  await page.waitForFunction(() => window.__katalog);
  return page;
}

/** Alle Zustände einmal; `je` läuft auf der Seite, die gerade frei ist. */
async function durchlaufe(
  context: BrowserContext,
  je: (page: Page, id: string) => Promise<Fund[]>,
): Promise<{ ids: string[]; funde: [string, Fund][] }> {
  const seiten = await Promise.all(
    Array.from({ length: SEITEN }, () => oeffne(context)),
  );
  const ids = (
    await seiten[0].evaluate(() => window.__katalog?.zustaende() ?? [])
  ).filter((id) => !PROBE || id.startsWith("__fehlerprobe/"));
  const offen = [...ids];
  const funde: [string, Fund][] = [];
  await Promise.all(
    seiten.map(async (page) => {
      for (let id = offen.shift(); id; id = offen.shift()) {
        for (const fund of await je(page, id)) funde.push([id, fund]);
      }
    }),
  );
  return { ids, funde };
}

async function axe(page: Page): Promise<Fund[]> {
  // Ohne Legacy-Modus öffnet axe für jeden Zustand eine eigene leere Seite.
  // Die Katalogseite hat keine Frames, die ihn bräuchten.
  const { violations } = await new AxeBuilder({ page })
    .setLegacyMode()
    .include("[data-buehne]")
    .include("[data-ebenen]")
    .analyze();
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({
      pruefung: "Z6",
      text: `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
    }));
}

/** Alle Funde auf einmal; in der Fehlerprobe zählt, welche fehlen. */
function werte(
  variante: string,
  ids: string[],
  funde: [string, Fund][],
  proben: string[],
) {
  for (const [id, { pruefung, text }] of funde) {
    console.log(`Fund ${pruefung} [${variante}] ${id}: ${text}`);
  }
  if (!PROBE) {
    expect(ids.length).toBeGreaterThan(50);
    expect(funde.length, "Funde, siehe die Zeilen „Fund …“").toBe(0);
    return;
  }
  const blind = proben.filter(
    (probe) =>
      !funde.some(
        ([id, fund]) =>
          id === `__fehlerprobe/${probe}` &&
          fund.pruefung === probe.split("-")[0],
      ),
  );
  expect(blind, "Prüfungen, die ihren Fehler nicht finden").toEqual([]);
}

// Ein Test geht durch alle Zustände und wächst mit ihnen; nebeneinander
// reichen die 60 s der Konfiguration dafür nicht.
test.describe.configure({ mode: "parallel", timeout: 180_000 });

for (const [name, variante] of VARIANTEN) {
  test(`Katalog ${name}`, async ({ context, browserName }) => {
    expect(browserName).toBe("webkit");
    const { ids, funde } = await durchlaufe(context, async (page, id) => {
      // Pico folgt der Systemfarbe, die Tokens `data-theme`.
      await page.emulateMedia({
        colorScheme: variante.theme === "dark" ? "dark" : "light",
      });
      const auftrag: Auftrag = {
        id,
        variante,
        tokens: TOKENS,
        dauern: DAUERN,
        bewegungsPruefung: "B2",
        alles: true,
      };
      return [...(await page.evaluate(pruefe, auftrag)), ...(await axe(page))];
    });
    werte(name, ids, funde, [
      "Z1",
      "Z2",
      "Z3",
      "Z4",
      "Z5",
      "Z6",
      "Z7",
      "Z8",
      "B2",
      "Z1-Blatt",
      "Z3-Rand",
      "Z7-Blatt",
    ]);
  });
}

// B3: Systemeinstellung „Bewegung reduzieren“. B4: Schalter „Animationen“ aus.
for (const [pruefung, name] of [
  ["B3", "Bewegung reduziert"],
  ["B4", "Animationen aus"],
] as const) {
  test(`Katalog ${name}`, async ({ context }) => {
    const { ids, funde } = await durchlaufe(context, async (page, id) => {
      await page.emulateMedia({
        reducedMotion: pruefung === "B3" ? "reduce" : "no-preference",
      });
      const auftrag: Auftrag = {
        id,
        variante: {
          ...VARIANTEN[0][1],
          bewegung: pruefung === "B4" ? "aus" : undefined,
        },
        tokens: TOKENS,
        dauern: KURZ,
        bewegungsPruefung: pruefung,
        alles: false,
      };
      return page.evaluate(pruefe, auftrag);
    });
    // Die Probe B2 hat eine feste Dauer und muss auch hier auffallen.
    if (PROBE) {
      expect(funde.some(([id]) => id === "__fehlerprobe/B2")).toBe(true);
      return;
    }
    werte(name, ids, funde, []);
  });
}
