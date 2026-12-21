// Einheit Karten (F3): Der Katalog zeigt jeden Zustand der App, hell und
// dunkel, in Standard und AX5. In jedem misst der Test jede Karte
// (`data-karte`) gegen die Kartenfamilie aus docs/design/theme.md und sucht
// Flächen, die wie eine Karte aussehen und keine sind. Jede Abweichung ist ein
// Fund; es dürfen 0 sein.
//   `CI=true npm test -w e2e -- --project=iphone15 --grep "Einheit"`
import { expect, test } from "@playwright/test";

interface Messung {
  funde: string[];
  karten: number;
}

/** Läuft in der Seite. */
function messeKarten(zustand: string): Messung {
  const stil = getComputedStyle(document.documentElement);
  const px = (name: string) => Number.parseFloat(stil.getPropertyValue(name));
  const RADIUS = px("--radius-card");
  const STRICH = px("--strich-part");
  const A = (n: number) => px(`--abstand-${n}`);
  const ax = document.documentElement.dataset.schrift === "ax";
  const probe = document.createElement("div");
  probe.style.backgroundColor = "var(--farbe-sheet)";
  document.body.append(probe);
  const SHEET = getComputedStyle(probe).backgroundColor;
  probe.remove();

  // Erwarteter Innenabstand seitlich je Art; AX ändert nur die Flächenkarten.
  const SEITLICH: Record<string, number> = {
    still: ax ? A(6) : A(4),
    betont: ax ? A(6) : A(4),
    hinweis: ax ? A(6) : A(4),
    aktion: A(4),
    zeile: A(4),
    kachel: A(3),
    liste: 0,
  };
  const funde: string[] = [];
  const name = (e: Element) => {
    const k = e.getAttribute("class")?.trim().split(/\s+/)[0] ?? "";
    return `${e.tagName.toLowerCase()}${k ? `.${k}` : ""}`;
  };
  const melde = (e: Element, was: string) =>
    funde.push(`${zustand} | ${name(e)} | ${was}`);

  const karten = Array.from(document.querySelectorAll("[data-karte]"));
  for (const e of karten) {
    const art = e.getAttribute("data-karte") ?? "";
    const s = getComputedStyle(e);
    const ecken = [
      s.borderTopLeftRadius,
      s.borderTopRightRadius,
      s.borderBottomRightRadius,
      s.borderBottomLeftRadius,
    ].map(Number.parseFloat);
    if (ecken.some((r) => r !== RADIUS)) {
      melde(e, `${art}: Radius ${ecken.join("/")} statt ${RADIUS}`);
    }
    const rand = Number.parseFloat(s.borderTopWidth);
    // WebKit rundet Ränder auf Gerätepixel (1,5 pt wird 1,33 pt).
    const erwartet = art === "liste" ? 0 : STRICH;
    if (Math.abs(rand - erwartet) > 0.25) {
      melde(e, `${art}: Rand ${rand} statt ${erwartet}`);
    }
    const innen = Number.parseFloat(s.paddingLeft);
    if (innen !== SEITLICH[art]) {
      melde(e, `${art}: Innenabstand seitlich ${innen} statt ${SEITLICH[art]}`);
    }
    // Eine schließbare Karte lässt rechts Platz für das ×.
    const rechts = e.hasAttribute("data-schliessbar") ? A(8) : innen;
    if (Number.parseFloat(s.paddingRight) !== rechts) {
      melde(e, `${art}: Innenabstand rechts ${s.paddingRight} statt ${rechts}`);
    }
    // Rand oder Schatten, nie beides.
    const sichtbarerRand =
      rand > 0 &&
      !/rgba\(0, 0, 0, 0\)|transparent/.test(s.borderTopColor) &&
      s.borderTopStyle !== "none";
    if (sichtbarerRand && s.boxShadow !== "none") {
      melde(e, `${art}: Rand und Schatten zugleich`);
    }
    // Fläche: das Blatt oder die Palette, die die Karte über --karte-flaeche setzt.
    const fl = document.createElement("i");
    fl.style.backgroundColor = "var(--karte-flaeche, var(--farbe-sheet))";
    e.append(fl);
    const erwarteteFlaeche = getComputedStyle(fl).backgroundColor;
    fl.remove();
    if (s.backgroundColor !== erwarteteFlaeche) {
      melde(e, `${art}: Fläche ${s.backgroundColor} statt ${erwarteteFlaeche}`);
    }
  }

  // Flächen, die wie eine Karte aussehen (Blattfarbe, Radius der Karte, so
  // groß wie eine Karte), aber keine sind. Ausnahmen stehen in theme.md:
  // Baustein-Gehäuse, Blatt des Grundsteins, Fenster der Ebene, Taste.
  const AUSNAHME = /gehaeuse|spick|ebene|taste|knopf|siegel|stift/i;
  for (const e of document.querySelectorAll("body *")) {
    if (e.closest("[data-karte]")) continue;
    const s = getComputedStyle(e);
    if (s.backgroundColor !== SHEET) continue;
    if (Number.parseFloat(s.borderTopLeftRadius) !== RADIUS) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 100 || r.height < 40) continue;
    if (AUSNAHME.test(e.getAttribute("class") ?? "")) continue;
    if (e.closest("[class*=gehaeuse],[class*=spick],[class*=ebene]")) continue;
    melde(e, "sieht aus wie eine Karte, ist aber keine (kein data-karte)");
  }
  return { funde, karten: karten.length };
}

test.describe("Einheit Karten", () => {
  test.describe.configure({ timeout: 300_000 });

  for (const theme of ["light", "dark"] as const) {
    for (const schrift of [17, 53]) {
      test(`Einheit Karten ${theme} ${schrift === 17 ? "Standard" : "AX5"}`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
        await page.goto("katalog");
        await page.waitForFunction(() => window.__katalog);
        const ids = await page.evaluate(() => window.__katalog?.zustaende() ?? []);
        expect(ids.length).toBeGreaterThan(50);
        const funde: string[] = [];
        let karten = 0;
        for (const id of ids) {
          const m = await page.evaluate(
            ([id, theme, schrift, messe]) => {
              window.__katalog?.zeige(id, {
                theme,
                schrift,
                locale: "en",
                bewegung: "aus",
              });
              // biome-ignore lint/security/noGlobalEval: Die Funktion kommt als Text in die Seite.
              return (0, eval)(`(${messe})`)(id) as Messung;
            },
            [id, theme, schrift, messeKarten.toString()] as const,
          );
          karten += m.karten;
          funde.push(...m.funde);
        }
        // Ohne Karten wäre der Lauf leer und trotzdem grün.
        expect(karten, "Karten im Katalog").toBeGreaterThan(20);
        for (const f of funde) console.log(`Fund [${theme} ${schrift}] ${f}`);
        expect(funde.length, "Abweichungen, siehe „Fund …“").toBe(0);
      });
    }
  }

  // Umkehrprobe: Ohne sie wäre der Test blind, wenn er nie etwas findet.
  test("Einheit Karten Probe: findet eine eigene Karte und eine verbogene", async ({
    page,
  }) => {
    await page.goto("katalog");
    await page.waitForFunction(() => window.__katalog);
    const funde = await page.evaluate(
      ([messe]) => {
        const eigene = document.createElement("div");
        eigene.textContent = "Eigene Karte";
        eigene.style.cssText =
          "background:var(--farbe-sheet);border-radius:var(--radius-card);width:200px;height:60px";
        const verbogen = document.createElement("div");
        verbogen.setAttribute("data-karte", "still");
        verbogen.style.cssText =
          "background:var(--farbe-sheet);border-radius:9px;padding:7px;width:200px;height:60px";
        document.body.append(eigene, verbogen);
        // biome-ignore lint/security/noGlobalEval: Die Funktion kommt als Text in die Seite.
        return ((0, eval)(`(${messe})`)("probe") as Messung).funde;
      },
      [messeKarten.toString()] as const,
    );
    expect(funde.some((f) => f.includes("kein data-karte"))).toBe(true);
    expect(funde.some((f) => f.includes("Radius 9"))).toBe(true);
    expect(funde.some((f) => f.includes("Innenabstand seitlich 7"))).toBe(true);
  });
});
