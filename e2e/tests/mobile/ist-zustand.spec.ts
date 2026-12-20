import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { devices, test, type Browser, type Page } from "@playwright/test";

// Ist-Zustand (Aufgabe A0). Misst nur: die App wird nicht verändert, und eine
// negative Messung lässt den Test nicht fehlschlagen. Ergebnis ist
// docs/mobil/ist/BEFUNDE.md, Screenshots liegen daneben. Beides wird nur mit
// N2T_IST=1 geschrieben; ohne die Variable bleibt docs/ unberührt.

const SEITEN = [
  { name: "chip", sentinel: ".ChipPage" },
  { name: "cpu", sentinel: ".CpuPage" },
  { name: "asm", sentinel: ".AsmPage" },
  { name: "vm", sentinel: ".VmPage" },
  { name: "compiler", sentinel: ".CompilerPage" },
  { name: "bitmap", sentinel: ".BitmapPage" },
  { name: "util", sentinel: "#util_setBin" },
  { name: "about", sentinel: ".container" },
];

// Lauf-Knopf der Runbar: "Run" (Standard), "Run Code"/"Run Test" (CPU),
// "Translate all" (Assembler) und "Run" als Text (Compiler).
const LAUF_KNOPF =
  'button[data-tooltip^="Run"], button[data-tooltip="Translate all"], button:text-is("Run")';
const EDITOR = '.monaco-editor textarea, textarea[data-testid^="editor-"]';
const EDITOR_ZIEL = '.monaco-editor, textarea[data-testid^="editor-"]';
const MARKER = "Q";

interface Seite {
  name: string;
  sentinel: string;
}

interface Zeile {
  seite: string;
  geladen: string;
  ueberlauf: string;
  klein: string;
  lauf: string;
  editor: string;
}

// Läuft im Browser. Zählt sichtbare Bedienelemente; Elemente im Monaco-Editor
// zählen nicht, weil sie interne Hilfsfelder sind.
function bedienMessung(): {
  ueberlauf: number;
  bedienelemente: number;
  klein: number;
} {
  const selektor = [
    "button",
    "a[href]",
    "input",
    "select",
    "textarea",
    "summary",
    "[role=button]",
    "[role=tab]",
    "[role=link]",
    "[role=menuitem]",
    "[tabindex]:not([tabindex='-1'])",
  ].join(",");
  const sichtbar = (el: Element): boolean => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return (
      r.width > 0 &&
      r.height > 0 &&
      s.visibility !== "hidden" &&
      s.display !== "none"
    );
  };
  const elemente = Array.from(document.querySelectorAll(selektor)).filter(
    (el) => sichtbar(el) && el.closest(".monaco-editor") === null,
  );
  const klein = elemente.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width < 44 || r.height < 44;
  });
  return {
    ueberlauf: document.documentElement.scrollWidth - window.innerWidth,
    bedienelemente: elemente.length,
    klein: klein.length,
  };
}

async function laufKnopf(page: Page): Promise<string> {
  await page
    .locator(LAUF_KNOPF)
    .first()
    .waitFor({ state: "attached", timeout: 5_000 })
    .catch(() => undefined);
  const knopf = page.locator(LAUF_KNOPF).filter({ visible: true }).first();
  if ((await knopf.count()) === 0) {
    return (await page.locator(LAUF_KNOPF).count()) === 0
      ? "nein (kein Lauf-Knopf auf der Seite)"
      : "nein (Lauf-Knopf da, aber unsichtbar)";
  }
  const box = await knopf.boundingBox();
  const ansicht = page.viewportSize();
  if (!box || !ansicht) {
    return "nein (nicht messbar)";
  }
  const drin =
    box.x >= 0 &&
    box.y >= 0 &&
    box.x + box.width <= ansicht.width &&
    box.y + box.height <= ansicht.height;
  return drin
    ? "ja"
    : `nein (oberer Rand bei ${Math.round(box.y)} pt, Ansicht ${ansicht.height} pt)`;
}

async function inhaltZaehlen(page: Page): Promise<number> {
  const text = await page.evaluate(() => {
    // Seiten mit mehreren Editoren (CPU, VM) haben versteckte Tabs: nur den
    // sichtbaren Editor lesen.
    const sichtbar = (el: Element) => el.getBoundingClientRect().height > 0;
    const zeilen = Array.from(
      document.querySelectorAll(".monaco-editor .view-lines"),
    ).find(sichtbar);
    if (zeilen) {
      return zeilen.textContent ?? "";
    }
    const feld = Array.from(
      document.querySelectorAll<HTMLTextAreaElement>(
        'textarea[data-testid^="editor-"]',
      ),
    ).find(sichtbar);
    return feld?.value ?? "";
  });
  return text.split(MARKER).length - 1;
}

async function editor(page: Page): Promise<string> {
  const sichtbarerEditor = page.locator(EDITOR).filter({ visible: true });
  await sichtbarerEditor
    .first()
    .waitFor({ state: "attached", timeout: 8_000 })
    .catch(() => undefined);
  if ((await sichtbarerEditor.count()) === 0) {
    return "kein sichtbarer Editor";
  }
  const vorher = await inhaltZaehlen(page);
  try {
    await page
      .locator(EDITOR_ZIEL)
      .filter({ visible: true })
      .first()
      .tap({ timeout: 5_000 });
  } catch (fehler) {
    // Die Ursache steht im Log, die Tabelle bekommt die Kurzform.
    const volltext = String(fehler);
    console.log(
      `Editor nicht antippbar: ${volltext.split("\n").slice(0, 4).join(" | ")}`,
    );
    return volltext.includes("intercepts pointer events")
      ? "nein (von anderem Element verdeckt)"
      : "nein (nicht antippbar)";
  }
  const fokussiert = await page.evaluate(() => {
    const aktiv = document.activeElement;
    return (
      aktiv !== null &&
      (aktiv.closest(".monaco-editor") !== null ||
        aktiv.matches('textarea[data-testid^="editor-"]'))
    );
  });
  await page.keyboard.type(MARKER);
  const nachher = await inhaltZaehlen(page);
  if (!fokussiert) {
    return "nein (kein Fokus nach Antippen)";
  }
  return nachher > vorher ? "ja" : "Fokus ja, Eingabe nein";
}

async function messeSeite(
  browser: Browser,
  seite: Seite,
  baseURL: string | undefined,
  ausgabe: string | undefined,
): Promise<Zeile> {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } =
    devices["iPhone 15"];
  const context = await browser.newContext({
    viewport,
    userAgent,
    deviceScaleFactor,
    isMobile,
    hasTouch,
    baseURL,
  });
  const page = await context.newPage();
  try {
    await page.goto(seite.name);
    const geladen = await page
      .locator(seite.sentinel)
      .first()
      .waitFor({ state: "visible", timeout: 20_000 })
      .then(
        () => "ja",
        () => "nein",
      );
    const messung = await page.evaluate(bedienMessung);
    const lauf = await laufKnopf(page);
    if (ausgabe) {
      await page.screenshot({ path: path.join(ausgabe, `${seite.name}.png`) });
    }
    const editorStatus = await editor(page);
    return {
      seite: seite.name,
      geladen,
      ueberlauf:
        messung.ueberlauf > 0 ? `ja (+${messung.ueberlauf} px)` : "nein",
      klein: `${messung.klein} von ${messung.bedienelemente}`,
      lauf,
      editor: editorStatus,
    };
  } catch (fehler) {
    const meldung = String(fehler).split("\n")[0];
    return {
      seite: seite.name,
      geladen: `Fehler: ${meldung}`,
      ueberlauf: "–",
      klein: "–",
      lauf: "–",
      editor: "–",
    };
  } finally {
    await context.close();
  }
}

test("Ist-Zustand aller acht Seiten auf dem iPhone 15 @ist", { tag: "@ist" }, async ({
  browser,
}) => {
  test.setTimeout(600_000);
  const { baseURL } = test.info().project.use;
  // Nur mit N2T_IST=1 werden Messbilder und BEFUNDE.md geschrieben. Ohne die
  // Variable misst der Test trotzdem, aber der Arbeitsbaum bleibt unberührt.
  // configFile liegt in e2e/; das Ergebnis gehört ins Repo-Wurzelverzeichnis.
  const schreiben = process.env.N2T_IST === "1";
  const ausgabe = schreiben
    ? path.resolve(
        path.dirname(test.info().config.configFile ?? ""),
        "..",
        "docs",
        "mobil",
        "ist",
      )
    : undefined;
  if (ausgabe) {
    mkdirSync(ausgabe, { recursive: true });
  }

  const zeilen: Zeile[] = [];
  for (const seite of SEITEN) {
    zeilen.push(await messeSeite(browser, seite, baseURL, ausgabe));
  }

  const tabelle = zeilen
    .map(
      (z) =>
        `| /${z.seite} | ${z.geladen} | ${z.ueberlauf} | ${z.klein} | ${z.lauf} | ${z.editor} |`,
    )
    .join("\n");
  const datum = new Date().toISOString().slice(0, 10);
  if (ausgabe) {
    writeFileSync(
      path.join(ausgabe, "BEFUNDE.md"),
      `# Ist-Zustand auf dem iPhone 15 (WebKit)

Gemessen am ${datum} von \`e2e/tests/mobile/ist-zustand.spec.ts\` (Projekt \`iphone15\`, Tag \`@ist\`). Die Werte stammen aus Messungen im Browser, nicht aus Schätzungen. Gemessen wird der Ausgangszustand: Standardprojekt, keine geöffneten Dateien, Hochformat. Die Screenshots der Seiten liegen in diesem Ordner.

## Messregeln

- **Überlauf:** \`scrollWidth\` größer als \`innerWidth\` des Dokuments.
- **Bedienelemente unter 44 × 44 px:** sichtbare Buttons, Links, Eingabefelder, Auswahlen, Summaries, Tabs, Menüpunkte und Elemente mit \`tabindex\`; ohne die internen Felder des Monaco-Editors. Angegeben als "unter 44 × 44 px von Gesamtzahl".
- **Lauf-Knopf:** erster sichtbarer Lauf-Knopf der Seite (Tooltip \`Run…\`, auf dem Assembler \`Translate all\`, oder Text \`Run\`). "ja" heißt: er liegt beim Laden ganz im Viewport (393 × 852 pt), ohne Scrollen.
- **Editor:** erster sichtbarer Editor (Standardweg: Monaco). Antippen des Editors, dann Eingabe des Zeichens \`${MARKER}\`. "ja" heißt: Fokus und Zeichen erscheinen im Text. "von anderem Element verdeckt": die Mitte des Editors trifft ein anderes Element, Antippen ist nicht möglich.
- **Überlauf** prüft das Dokument, wie in der Aufgabe festgelegt. Ein Überlauf, den \`overflow-x: hidden\` abschneidet, kann damit unentdeckt bleiben.

## Ergebnis

| Seite | Geladen | Überlauf | Bedienelemente unter 44 × 44 px | Lauf-Knopf ohne Scrollen sichtbar | Editor fokussierbar und beschreibbar |
|---|---|---|---|---|---|
${tabelle}
`,
    );
  }
  console.log(tabelle);
});
