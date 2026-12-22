// UI-Wächter (docs/aufgaben/h-hardware-simulator.md, H0): jeder Zustand des
// Katalogs und jede Werkbank, in Hell und Dunkel, Standard und AX5, hoch und
// quer. Gemessen wird mit waechter.ts.
import {
  type BrowserContext,
  expect,
  type Page,
  test,
} from "@playwright/test";
import {
  type Befund,
  FORMATE,
  type Format,
  type Klasse,
  messe,
  richteEin,
} from "./waechter";

// Die Chips der Werkbank mit ihrem Kapitel.
const CHIPS = [
  ["01", "Not"],
  ["01", "Mux16"],
  ["02", "ALU"],
  ["03", "Bit"],
  ["03", "RAM8"],
  ["03", "PC"],
  ["05", "CPU"],
  ["05", "Computer"],
];
// Ohne diese wäre der Werkbank-Lauf leer und trotzdem grün.
const OFFEN_SCHON = ["Not", "Mux16"];
// Je Variante gehen mehrere Seiten durch den Katalog: Es ist fast nur Warten.
const SEITEN = 3;

interface Variante {
  name: string;
  theme: "light" | "dark";
  /** Wurzelgröße in px; 53 ist AX5. */
  schrift: number;
  format: Format;
}

const VARIANTEN: Variante[] = (["light", "dark"] as const).flatMap((theme) =>
  [17, 53].flatMap((schrift) =>
    (Object.keys(FORMATE) as Format[]).map((format) => ({
      name: `${theme === "light" ? "Hell" : "Dunkel"} ${schrift === 17 ? "Standard" : "AX5"} ${format}`,
      theme,
      schrift,
      format,
    })),
  ),
);

/** Alle Funde auf einmal, je Zeile „Fund …“. */
function werte(variante: Variante, zeilen: string[]) {
  for (const z of zeilen.sort()) {
    console.log(`Fund [${variante.name}] ${z}`);
  }
  expect(zeilen.length, "Funde, siehe die Zeilen „Fund …“").toBe(0);
}

/** Ein Befund als Zeile: Klasse, Zustand, Element, was. */
const zeile = (zustand: string, b: Befund) =>
  `${b.klasse} | ${zustand} | ${b.element} | ${b.text}`;

async function oeffne(context: BrowserContext, variante: Variante) {
  const page = await context.newPage();
  const konsole = await richteEin(page, variante.format);
  await page.emulateMedia({
    colorScheme: variante.theme,
    reducedMotion: "reduce",
  });
  return { page, konsole };
}

/** Zeigt einen Katalog-Zustand und misst ihn. */
async function messeZustand(
  { page, konsole }: { page: Page; konsole: () => Befund[] },
  id: string,
  { theme, schrift, format }: Variante,
): Promise<Befund[]> {
  await page.evaluate(
    ([id, theme, schrift]) => {
      // Sonst würde nach einem Neuladen still die Übersicht gemessen.
      if (!window.__katalog) throw new Error("Katalog weg: neu geladen?");
      window.__katalog.zeige(id, {
        theme,
        schrift,
        locale: "en",
        bewegung: "aus",
      });
    },
    [id, theme, schrift] as const,
  );
  const funde = await page.evaluate(messe, FORMATE[format].rand);
  return [...funde, ...konsole()];
}

async function oeffneKatalog(
  context: BrowserContext,
  variante: Variante,
  probe = false,
) {
  const seite = await oeffne(context, variante);
  await seite.page.goto(probe ? "katalog?fehlerprobe=1" : "katalog");
  await seite.page.waitForFunction(() => window.__katalog);
  return seite;
}

test.describe("UI-Wächter", () => {
  test.describe.configure({ mode: "parallel", timeout: 300_000 });

  // Je Fehlerklasse ein absichtlich kaputter Zustand (katalog/fehlerprobe.tsx):
  // Findet der Wächter ihn nicht, ist er blind.
  const PROBEN: [Klasse, string][] = [
    ["ueberlauf", "Überlaufprobe"],
    ["klein", "Kleinprobe"],
    ["verdeckt", "Verdecktprobe"],
    ["verdeckt", "Wegschnittprobe"],
    ["rand", "Inselprobe"],
    ["rand", "Indikatorprobe"],
    ["abgeschnitten", "Schnittprobe"],
    ["marke", "Markenprobe"],
    ["konsole", "Konsolenprobe"],
  ];
  for (const format of Object.keys(FORMATE) as Format[]) {
    test(`Selbsttest ${format}`, async ({ context }) => {
      const variante = { ...VARIANTEN[0], format };
      const seite = await oeffneKatalog(context, variante, true);
      for (const [klasse, marke] of PROBEN) {
        const zustand = `__fehlerprobe/UI-${klasse}`;
        const funde = await messeZustand(seite, zustand, variante);
        const gefunden = funde.filter(
          (b) =>
            b.klasse === klasse &&
            (klasse === "konsole" ? b.text : b.element).includes(marke),
        );
        expect(
          gefunden.map((b) => zeile(zustand, b)),
          `${klasse} in ${zustand}: ${marke}\n${funde.map((b) => zeile(zustand, b)).join("\n")}`,
        ).not.toEqual([]);
      }
    });
  }

  for (const variante of VARIANTEN) {
    test(`Katalog ${variante.name}`, async ({ context }) => {
      const seiten = await Promise.all(
        Array.from({ length: SEITEN }, () =>
          oeffneKatalog(context, variante),
        ),
      );
      const ids = await seiten[0].page.evaluate(
        () => window.__katalog?.zustaende() ?? [],
      );
      expect(ids.length).toBeGreaterThan(50);
      const offen = [...ids];
      const zeilen: string[] = [];
      await Promise.all(
        seiten.map(async (seite) => {
          for (let id = offen.shift(); id; id = offen.shift()) {
            for (const b of await messeZustand(seite, id, variante)) {
              zeilen.push(zeile(id, b));
            }
          }
        }),
      );
      werte(variante, zeilen);
    });

    test(`Werkbank ${variante.name}`, async ({ context }) => {
      const { page, konsole } = await oeffne(context, variante);
      const zeilen: string[] = [];
      for (const [kapitel, chip] of CHIPS) {
        await page.goto(`bauen/platine/${kapitel}`);
        const platine = page.locator(`[data-schicht="platine/${kapitel}"]`);
        await expect(platine.locator("h1")).toBeVisible();
        const baustein = platine.getByRole("button", {
          name: new RegExp(`^${chip}, `),
        });
        // Solange das Kapitel den Chip nicht zeigt, gibt es keine Werkbank.
        if ((await baustein.count()) === 0) {
          expect(OFFEN_SCHON).not.toContain(chip);
          console.log(`Ohne Werkbank [${variante.name}]: ${chip}`);
          continue;
        }
        await baustein.click();
        await expect(page.locator("[data-oben] h1")).toHaveText(chip);
        // Die Werkbank lädt nach, und den Namen trägt schon der Ladezustand.
        await expect(page.locator("[data-oben] .cm-content")).toBeVisible();
        await page.evaluate((schrift) => {
          document.documentElement.style.fontSize = `${schrift}px`;
        }, variante.schrift);
        const funde = await page.evaluate(
          messe,
          FORMATE[variante.format].rand,
        );
        for (const b of [...funde, ...konsole()]) {
          zeilen.push(zeile(`werkbank/${chip}`, b));
        }
      }
      werte(variante, zeilen);
    });
  }
});

// Reiter und Knöpfe brechen nie im Wort (U3, B10): Ein Wort, das auf zwei
// Zeilen steht, ist ein Fund, mit oder ohne Trennstrich. Gemeint sind
// `ui/knopf`, die Reiter (`Segment`) und „Done“/„Cancel“ einer Ebene. Zeilen
// und antippbare Karten sind Inhalt. Ein Wort, das breiter ist als der
// Bildschirm abzüglich Seite, Kasten darauf und Knopfabstand, muss brechen und
// zählt nicht.
const WORTLAEUFE = (["en", "lang"] as const).flatMap((locale) =>
  [17, 53].map((schrift) => ({ locale, schrift })),
);

/** Läuft in der Seite. */
function getrennteWoerter(zustand: string): string[] {
  const funde = new Set<string>();
  const knoepfe = document.querySelectorAll(
    "button[data-variante], fieldset[data-leiste] button, [data-flaeche] h2 + button",
  );
  const seite = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue("--abstand-4"),
  );
  for (const knopf of knoepfe) {
    if (knopf.closest("[inert]")) continue;
    const stil = getComputedStyle(knopf);
    const platz =
      window.innerWidth -
      4 * seite -
      Number.parseFloat(stil.paddingLeft) -
      Number.parseFloat(stil.paddingRight);
    const texte = document.createTreeWalker(knopf, NodeFilter.SHOW_TEXT);
    for (let t = texte.nextNode(); t; t = texte.nextNode()) {
      // An Leerraum, Binde- und Schrägstrich darf umbrochen werden.
      for (const wort of (t.textContent ?? "").matchAll(
        /\p{L}[^\s\-–—/]*/gu,
      )) {
        const bereich = document.createRange();
        bereich.setStart(t, wort.index);
        bereich.setEnd(t, wort.index + wort[0].length);
        const teile = [...bereich.getClientRects()].filter((r) => r.width > 0);
        const zeilen = new Set(teile.map((r) => Math.round(r.top)));
        const breite = teile.reduce((summe, r) => summe + r.width, 0);
        if (zeilen.size > 1 && breite <= platz) {
          funde.add(`${zustand} | getrennt: ${wort[0]}`);
        }
      }
    }
  }
  return [...funde];
}

test.describe("UI-Wächter Worttrennung", () => {
  test.describe.configure({ mode: "parallel", timeout: 300_000 });

  for (const { locale, schrift } of WORTLAEUFE) {
    test(`Worttrennung ${locale} ${schrift}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("katalog");
      await page.waitForFunction(() => window.__katalog);
      const ids = await page.evaluate(
        () => window.__katalog?.zustaende() ?? [],
      );
      expect(ids.length).toBeGreaterThan(50);
      const funde: string[] = [];
      for (const id of ids) {
        await page.evaluate(
          ([id, locale, schrift]) =>
            window.__katalog?.zeige(id, {
              theme: "light",
              schrift,
              locale,
              bewegung: "aus",
            }),
          [id, locale, schrift] as const,
        );
        funde.push(...(await page.evaluate(getrennteWoerter, id)));
      }
      for (const f of funde) console.log(`Fund [${locale} ${schrift}] ${f}`);
      expect(funde).toEqual([]);
    });
  }

  test("Worttrennung Probe: findet das Wort mit und ohne Trennstrich", async ({
    page,
  }) => {
    await page.goto("katalog");
    await page.waitForFunction(() => window.__katalog);
    await page.evaluate(() => {
      for (const stil of ["hyphens:auto", "overflow-wrap:anywhere"]) {
        const knopf = document.createElement("button");
        knopf.dataset.variante = "sekundaer";
        knopf.lang = "en";
        knopf.textContent = "representation";
        knopf.style.cssText = `width:60px;-webkit-${stil};${stil}`;
        document.body.append(knopf);
      }
    });
    expect(await page.evaluate(getrennteWoerter, "probe")).toEqual([
      "probe | getrennt: representation",
    ]);
  });
});
