// Ruhe (N3, R1 bis R7 in docs/design/theme.md): Zwei Messer laufen in jedem
// Bild (requestAnimationFrame) mit und sagen, ob die App flackert.
//   `CI=true npm test -w e2e -- --project=iphone15 --grep "Ruhe alte Seite"`
//   `CI=true npm test -w e2e -- --project=iphone15 --grep "Ruhe Helligkeit"`
import { expect, type Page, test } from "@playwright/test";

const titel = (page: Page, name: string) =>
  page.locator("[data-oben] h1").getByText(name, { exact: true });
const tab = (page: Page, name: string) =>
  page.locator("nav[data-leiste]").getByRole("button", { name, exact: true });
const zurueck = (page: Page) =>
  page.locator("[data-oben] header button").first();

/** Alle Animationen sind fertig; danach noch zwei Bilder, damit nichts nachzieht. */
async function steht(page: Page) {
  await page.waitForFunction(() => document.getAnimations().length === 0);
  await page.evaluate(
    () =>
      new Promise<void>((fertig) =>
        requestAnimationFrame(() => requestAnimationFrame(() => fertig())),
      ),
  );
}

/**
 * Ein Finger vom linken Rand nach rechts. Eine Sekunde Pause davor und danach
 * hält die Wechsel pro Sekunde klein genug für die Zählung in R4.
 */
async function wischeZurueck(page: Page) {
  await steht(page);
  await page.mouse.move(5, 400);
  await page.mouse.down();
  await page.mouse.move(300, 400, { steps: 10 });
  await page.mouse.up();
}

/** Pause zwischen zwei Wechseln, damit jeder für sich gemessen wird. */
const pause = (page: Page) => page.waitForTimeout(350);

/** Die zehn Wechsel von Navigation.md: Kapitel, Werkbank, zurück, Tab. */
async function wechsle(page: Page) {
  // 1. zurück per Knopf: Platine von Kapitel 1 → Bauplan
  await zurueck(page).tap();
  await expect(titel(page, "Blueprint")).toBeVisible();
  await steht(page);
  await pause(page);
  // 2. Kapitel öffnen
  await page.getByRole("button", { name: /^Chapter 1, Boolean/ }).tap();
  await expect(titel(page, "Chapter 1")).toBeVisible();
  await steht(page);
  await pause(page);
  // 3. Werkbank öffnen
  await page.getByRole("button", { name: /^Xor, / }).tap();
  await expect(titel(page, "Xor")).toBeVisible();
  await steht(page);
  await pause(page);
  // 4. zurück per Knopf
  await zurueck(page).tap();
  await expect(titel(page, "Chapter 1")).toBeVisible();
  await steht(page);
  await pause(page);
  // 5. Werkbank noch einmal
  await page.getByRole("button", { name: /^Xor, / }).tap();
  await expect(titel(page, "Xor")).toBeVisible();
  await steht(page);
  await pause(page);
  // 6. zurück per Wischen
  await wischeZurueck(page);
  await expect(titel(page, "Chapter 1")).toBeVisible();
  await steht(page);
  await pause(page);
  // 7 bis 9. Tabs
  for (const name of ["Learn", "Me", "Build"]) {
    await tab(page, name).tap();
    await steht(page);
    await pause(page);
  }
  // 10. noch einmal zurück zum Bauplan
  await zurueck(page).tap();
  await expect(titel(page, "Blueprint")).toBeVisible();
  await steht(page);
  await pause(page);
}

/** Altes Werkzeug auf und zu, wie ein Bildschirm der Hülle. */
async function altesWerkzeug(page: Page) {
  await page.getByRole("button", { name: /^Assembler/ }).tap();
  await expect(titel(page, "Assembler")).toBeVisible();
  await steht(page);
  await pause(page);
  await zurueck(page).tap();
  await expect(titel(page, "Blueprint")).toBeVisible();
  await steht(page);
  await pause(page);
}

declare global {
  interface Window {
    __ruhe?: {
      aus: () => void;
      daten: () => unknown;
    };
  }
}

interface AlteSeite {
  bilder: number;
  animiert: number;
  verstoesse: { bild: number; schicht: string; grund: string }[];
}

/** Misst in jedem Bild, ob ein gegangener Bildschirm noch sichtbar liegt. */
async function messeAlteSeite(page: Page) {
  await page.evaluate(() => {
    const gesehen = new WeakSet<Element>();
    const gezaehlt = new WeakSet<Animation>();
    const verstoesse: AlteSeite["verstoesse"] = [];
    let bilder = 0;
    let animiert = 0;
    let laeuft = true;
    const zIndex = (e: Element) =>
      Number.parseInt(getComputedStyle(e).zIndex, 10) || 0;
    const schritt = () => {
      if (!laeuft) return;
      bilder++;
      const breite = window.innerWidth;
      const schichten = [
        ...document.querySelectorAll<HTMLElement>("[data-schicht]"),
      ];
      const oben = schichten.find((e) => e.hasAttribute("data-oben"));
      // Beim Ziehen liegt der untere Bildschirm absichtlich frei.
      const zieht = schichten.some((e) => e.style.transform !== "");
      for (const e of schichten) {
        const laufende = e
          .getAnimations()
          .filter((a) => a.playState === "running" || a.playState === "pending");
        for (const a of laufende) {
          if (!gezaehlt.has(a)) animiert++;
          gezaehlt.add(a);
        }
        if (laufende.length > 0) {
          gesehen.add(e);
          continue;
        }
        if (zieht || !oben || e === oben || !gesehen.has(e)) continue;
        const stil = getComputedStyle(e);
        const r = e.getBoundingClientRect();
        const sichtbar =
          stil.visibility !== "hidden" &&
          Number(stil.opacity) >= 0.99 &&
          r.width >= breite * 0.99 &&
          r.left >= -1 &&
          r.right <= breite + 1;
        if (!sichtbar) continue;
        // Unter dem neuen Bildschirm ist es kein Befund.
        const zOben = zIndex(oben);
        const zE = zIndex(e);
        const verdeckt =
          zOben > zE ||
          (zOben === zE &&
            Boolean(
              e.compareDocumentPosition(oben) &
                Node.DOCUMENT_POSITION_FOLLOWING,
            ));
        if (!verdeckt) {
          verstoesse.push({
            bild: bilder,
            schicht: e.dataset.schicht ?? "?",
            grund: "gegangener Bildschirm liegt nach seiner Animation sichtbar",
          });
        }
      }
      requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
    window.__ruhe = {
      aus: () => {
        laeuft = false;
      },
      daten: () => ({ bilder, animiert, verstoesse }),
    };
  });
  return async (): Promise<AlteSeite> =>
    page.evaluate(() => {
      window.__ruhe?.aus();
      return window.__ruhe?.daten() as AlteSeite;
    });
}

for (const bewegung of ["no-preference", "reduce"] as const) {
  test(`Ruhe alte Seite (${bewegung === "reduce" ? "reduzierte Bewegung" : "volle Bewegung"})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: bewegung });
    await page.goto("");
    await expect(titel(page, "Chapter 1")).toBeVisible();
    await steht(page);

    const ende = await messeAlteSeite(page);
    await wechsle(page);
    await altesWerkzeug(page);
    const befund = await ende();

    // Ein Messer ohne Beute misst nichts.
    expect(befund.bilder).toBeGreaterThan(100);
    expect(befund.animiert).toBeGreaterThanOrEqual(10);
    expect(befund.verstoesse).toEqual([]);
  });
}

interface Probe {
  t: number;
  gesamt: number;
  html: number;
  body: number;
  oberste: number;
}

/** Misst in jedem Bild die mittlere Helligkeit (L*) und die der obersten Schicht. */
async function messeHelligkeit(page: Page) {
  await page.evaluate(() => {
    const proben: Probe[] = [];
    let laeuft = true;

    const farbe = (text: string): [number, number, number, number] => {
      const zahlen = (text.match(/-?\d*\.?\d+/g) ?? []).map(Number);
      if (text.startsWith("color(")) {
        const [r, g, b, a = 1] = zahlen;
        return [r * 255, g * 255, b * 255, a];
      }
      const [r = 0, g = 0, b = 0, a = 1] = zahlen;
      return [r, g, b, a];
    };
    const linear = (c: number) => {
      const x = c / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    const lstern = ([r, g, b]: number[]) => {
      const y = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
      return y > 216 / 24389 ? 116 * y ** (1 / 3) - 16 : (24389 / 27) * y;
    };
    const deckkraft = new Map<Element, number>();
    const wirksam = (e: Element | null): number => {
      if (!e) return 1;
      const bekannt = deckkraft.get(e);
      if (bekannt !== undefined) return bekannt;
      const wert = Number(getComputedStyle(e).opacity) * wirksam(e.parentElement);
      deckkraft.set(e, wert);
      return wert;
    };
    const stapel = (e: Element): number[] => {
      const kette: number[] = [];
      for (let k: Element | null = e; k; k = k.parentElement) {
        const stil = getComputedStyle(k);
        const z = Number.parseInt(stil.zIndex, 10);
        if (!Number.isNaN(z) && stil.position !== "static") kette.unshift(z);
      }
      return kette;
    };
    const vergleiche = (a: number[], b: number[]) => {
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        const d = (a[i] ?? 0) - (b[i] ?? 0);
        if (d !== 0) return d;
      }
      return 0;
    };

    const schritt = (t: number) => {
      if (!laeuft) return;
      deckkraft.clear();
      const b = window.innerWidth;
      const h = window.innerHeight;
      const flaeche = b * h;
      const wurzel = getComputedStyle(document.documentElement);
      const grundWeiss: [number, number, number] = [255, 255, 255];
      const mische = (
        unten: [number, number, number],
        oben: [number, number, number, number],
        a: number,
      ): [number, number, number] => {
        const alpha = oben[3] * a;
        return [
          unten[0] * (1 - alpha) + oben[0] * alpha,
          unten[1] * (1 - alpha) + oben[1] * alpha,
          unten[2] * (1 - alpha) + oben[2] * alpha,
        ];
      };
      const htmlFarbe = mische(
        grundWeiss,
        farbe(wurzel.backgroundColor),
        1,
      );
      const bodyFarbe = mische(
        htmlFarbe,
        farbe(getComputedStyle(document.body).backgroundColor),
        1,
      );

      type Schicht = {
        links: number;
        oben: number;
        rechts: number;
        unten: number;
        farbe: [number, number, number, number];
        alpha: number;
        ordnung: number;
        kette: number[];
      };
      const schichten: Schicht[] = [];
      let ordnung = 0;
      for (const e of document.body.querySelectorAll("*")) {
        ordnung++;
        const klasse = typeof e.className === "string" ? e.className : "";
        const wichtig = /abdeckung|toast|flaeche/.test(klasse);
        const r = e.getBoundingClientRect();
        if (!wichtig && r.width * r.height < flaeche * 0.25) continue;
        if (r.width === 0 || r.height === 0) continue;
        const stil = getComputedStyle(e);
        if (stil.visibility === "hidden" || stil.display === "none") continue;
        const f = farbe(stil.backgroundColor);
        if (f[3] === 0) continue;
        const alpha = wirksam(e);
        if (alpha === 0) continue;
        schichten.push({
          links: r.left,
          oben: r.top,
          rechts: r.right,
          unten: r.bottom,
          farbe: f,
          alpha,
          ordnung,
          kette: stapel(e),
        });
      }
      schichten.sort((x, y) => vergleiche(x.kette, y.kette) || x.ordnung - y.ordnung);

      const SPALTEN = 6;
      const ZEILEN = 12;
      let summe = 0;
      let oberste = lstern(bodyFarbe);
      for (let zeile = 0; zeile < ZEILEN; zeile++) {
        for (let spalte = 0; spalte < SPALTEN; spalte++) {
          const x = ((spalte + 0.5) / SPALTEN) * b;
          const y = ((zeile + 0.5) / ZEILEN) * h;
          let punkt = bodyFarbe;
          let deckend: [number, number, number] | null = null;
          for (const s of schichten) {
            if (x < s.links || x > s.rechts || y < s.oben || y > s.unten)
              continue;
            punkt = mische(punkt, s.farbe, s.alpha);
            if (s.farbe[3] * s.alpha >= 0.99)
              deckend = [s.farbe[0], s.farbe[1], s.farbe[2]];
          }
          summe += lstern(punkt);
          if (zeile === ZEILEN / 2 && spalte === SPALTEN / 2 && deckend)
            oberste = lstern(deckend);
        }
      }
      proben.push({
        t,
        gesamt: summe / (SPALTEN * ZEILEN),
        html: lstern(htmlFarbe),
        body: lstern(bodyFarbe),
        oberste,
      });
      requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
    (window as unknown as { __helle: unknown }).__helle = {
      aus: () => {
        laeuft = false;
      },
      proben: () => proben,
    };
  });
  return async (): Promise<Probe[]> =>
    page.evaluate(() => {
      const messer = (
        window as unknown as {
          __helle: { aus: () => void; proben: () => Probe[] };
        }
      ).__helle;
      messer.aus();
      return messer.proben();
    });
}

type Reihe = "gesamt" | "html" | "body" | "oberste";
const REIHEN: Reihe[] = ["gesamt", "html", "body", "oberste"];

/** R2: ΔL* über 20 in unter 150 ms. */
function spruenge(proben: Probe[], reihe: Reihe) {
  const funde: string[] = [];
  for (let i = 0; i < proben.length; i++) {
    for (let j = i + 1; j < proben.length; j++) {
      if (proben[j].t - proben[i].t >= 150) break;
      const d = Math.abs(proben[j][reihe] - proben[i][reihe]);
      if (d > 20) {
        funde.push(
          `${reihe}: ΔL* ${d.toFixed(1)} in ${(proben[j].t - proben[i].t).toFixed(0)} ms bei t=${proben[i].t.toFixed(0)}`,
        );
        break;
      }
    }
  }
  return funde;
}

/** R4: höchstens drei Helligkeitswechsel (Richtungswechsel ab 10 L*) je Sekunde. */
function wechselJeSekunde(proben: Probe[], reihe: Reihe) {
  const SCHWELLE = 10;
  const wechsel: number[] = [];
  let extrem = proben[0]?.[reihe] ?? 0;
  let richtung = 0;
  for (const probe of proben) {
    const v = probe[reihe];
    if (richtung === 0) {
      if (v - extrem >= SCHWELLE) {
        richtung = 1;
        extrem = v;
        wechsel.push(probe.t);
      } else if (extrem - v >= SCHWELLE) {
        richtung = -1;
        extrem = v;
        wechsel.push(probe.t);
      }
    } else if (richtung === 1) {
      if (v > extrem) extrem = v;
      else if (extrem - v >= SCHWELLE) {
        richtung = -1;
        extrem = v;
        wechsel.push(probe.t);
      }
    } else if (v < extrem) extrem = v;
    else if (v - extrem >= SCHWELLE) {
      richtung = 1;
      extrem = v;
      wechsel.push(probe.t);
    }
  }
  let meiste = 0;
  for (const anfang of wechsel) {
    meiste = Math.max(
      meiste,
      wechsel.filter((t) => t >= anfang && t < anfang + 1000).length,
    );
  }
  return meiste;
}

function pruefe(proben: Probe[]) {
  expect(proben.length).toBeGreaterThan(100);
  const funde = REIHEN.flatMap((reihe) => spruenge(proben, reihe));
  expect(funde).toEqual([]);
  for (const reihe of REIHEN) {
    expect(wechselJeSekunde(proben, reihe), reihe).toBeLessThanOrEqual(3);
  }
}

for (const thema of ["dark", "light"] as const) {
  test(`Ruhe Helligkeit (${thema === "dark" ? "dunkel" : "hell"})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: thema });
    await page.goto("");
    await expect(titel(page, "Chapter 1")).toBeVisible();
    await steht(page);

    // Die App: Kapitel, Werkbank, zurück, Tabs, altes Werkzeug.
    const endeApp = await messeHelligkeit(page);
    await wechsle(page);
    await altesWerkzeug(page);
    pruefe(await endeApp());

    // Blatt, Modal und Randnotiz im Katalog, mit Thema der Seite.
    await page.goto("katalog");
    await page.waitForFunction(() => window.__katalog);
    const zeige = (id: string) =>
      page.evaluate(
        ([id, thema]) =>
          window.__katalog?.zeige(id, {
            theme: thema as "light" | "dark",
            schrift: 17,
            locale: "en",
          }),
        [id, thema] as const,
      );

    // Der Katalog startet hell: Das Umschalten auf das Thema zählt nicht mit.
    await zeige("ebenen/blatt/geschlossen");
    await steht(page);
    const endeEbenen = await messeHelligkeit(page);
    for (const id of ["ebenen/blatt/geschlossen", "ebenen/modal/geschlossen"]) {
      await zeige(id);
      await page.getByRole("button", { name: "Öffnen" }).tap();
      await expect(page.getByRole("dialog")).toBeVisible();
      // Erst nach dem Einschieben und dem Doppeltipp nimmt die Ebene Tipps an.
      await page.waitForTimeout(1100);
      await page
        .getByRole("dialog")
        .getByRole("button", { name: /^(Done|Cancel)$/ })
        .tap();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await steht(page);
      await page.waitForTimeout(1100);
    }
    await zeige("ui/toast/kurz");
    await page.waitForTimeout(1100);
    const proben = await endeEbenen();
    pruefe(proben);

    // Der Messer sieht die Abdeckung: hell ändert sich das Bild messbar.
    if (thema === "light") {
      const werte = proben.map((p) => p.gesamt);
      expect(Math.max(...werte) - Math.min(...werte)).toBeGreaterThan(3);
    }
  });
}
