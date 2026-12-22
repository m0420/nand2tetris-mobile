// Das Blatt ist ein Stück und eine Rollfläche (docs/aufgaben/u1-ui-politur.md,
// U1). WebKit rollt unter Playwright nicht mit dem Finger: Hier wird die
// Rollstellung gesetzt und das Loslassen gemeldet, wie der Roller es tut. Das
// Gefühl prüft nur der iOS-Simulator (docs/mobil/uebergabe/u1-sicht.md).
// `CI=true npm test -w e2e -- --project=iphone15 --grep "Blatt "`.
import { expect, type Page, test } from "@playwright/test";

/** Ein Bild: Zeit in ms, Oberkante der Fläche in pt (`null`: keine Fläche). */
type Bild = { zeit: number; lage: number | null };
type Fenster = Window & { __bilder?: Bild[] };

test.describe.configure({ mode: "parallel" });

async function zeige(page: Page, id: string) {
  await page.evaluate(
    (id) =>
      window.__katalog?.zeige(id, {
        theme: "light",
        schrift: 17,
        locale: "en",
      }),
    id,
  );
  await page.waitForTimeout(450);
}

async function katalog(page: Page) {
  await page.goto("katalog");
  await page.waitForFunction(() => window.__katalog);
}

/** Ein Finger rollt um `weg` pt (negativ: Blatt nach unten), dann loslassen. */
const schiebe = (page: Page, weg: number, halten = 200) =>
  page.evaluate(
    async ([weg, halten]) => {
      const roller = document.querySelector("[data-roller]") as HTMLElement;
      const melde = (art: string) =>
        roller.dispatchEvent(
          Object.assign(new Event(art, { bubbles: true }), {
            touches: [],
            targetTouches: [],
            changedTouches: [],
          }),
        );
      const bild = () => new Promise((r) => requestAnimationFrame(r));
      melde("touchstart");
      // Unter einem Finger rastet nichts ein; gesetzte Rollstellungen schon.
      roller.style.scrollSnapType = "none";
      const von = roller.scrollTop;
      for (let i = 1; i <= 10; i++) {
        roller.scrollTop = von + (weg * i) / 10;
        await bild();
      }
      await new Promise((r) => setTimeout(r, halten));
      melde("touchend");
      roller.style.scrollSnapType = "";
    },
    [weg, halten],
  );

const lage = (page: Page) =>
  page.evaluate(() => {
    const roller = document.querySelector("[data-roller]") as HTMLElement;
    const flaeche = document.querySelector("[data-flaeche]") as HTMLElement;
    return {
      gerollt: roller.scrollTop,
      oben:
        flaeche.getBoundingClientRect().top -
        roller.getBoundingClientRect().top,
      hoehe: roller.clientHeight,
    };
  });

/** Zeichnet die Lage der Fläche in jedem Bild auf, bis sie ruht. */
async function zeichneAuf(page: Page, tu: () => Promise<unknown>) {
  await page.evaluate(() => {
    const bilder: Bild[] = [];
    (window as Fenster).__bilder = bilder;
    // Erst nach dem Zeichnen: Vorher hat der ResizeObserver nicht gestellt.
    const bild = (zeit: number) => {
      setTimeout(() => {
        const flaeche = document.querySelector("[data-flaeche]");
        const oben = flaeche?.getBoundingClientRect().top;
        // Unter dem Bildrand sieht man nichts: Dort zählt kein Weg.
        const lage =
          oben === undefined ? null : Math.min(oben, window.innerHeight);
        bilder.push({ zeit, lage });
      });
      if ((window as Fenster).__bilder === bilder) requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
  });
  await tu();
  await page.waitForTimeout(700);
  return page.evaluate(() => {
    const bilder = (window as Fenster).__bilder ?? [];
    (window as Fenster).__bilder = undefined;
    return bilder;
  });
}

/**
 * Weg, Zahl der Lagen und größter Schritt als Anteil des Wegs. Lässt der
 * Rechner unter Last Bilder aus, ist der Schritt darüber kein Sprung der App:
 * Gemessen wird nur zwischen Bildern, die einander direkt folgen.
 */
function miss(bilder: Bild[]) {
  const da = bilder.flatMap(({ zeit, lage }) =>
    lage === null ? [] : [{ zeit, lage }],
  );
  const lagen = da.map((b) => b.lage);
  const weg = Math.max(...lagen) - Math.min(...lagen);
  const schritte = da
    .slice(1)
    .map((b, i) => ({
      zeit: b.zeit - da[i].zeit,
      weit: Math.abs(b.lage - da[i].lage),
    }))
    .filter((s) => s.zeit < 25);
  return {
    weg,
    lagen: new Set(lagen).size,
    folgen: schritte.length,
    sprung: Math.max(...schritte.map((s) => s.weit)) / weg,
  };
}

/** Wie weit ein Bild höchstens tiefer steht als das davor. */
function rueckschritt(bilder: Bild[]) {
  const lagen = bilder.flatMap(({ lage }) => (lage === null ? [] : [lage]));
  return Math.max(...lagen.slice(1).map((l, i) => l - lagen[i]));
}

/** Mindestens fünf Zwischenlagen, kein Schritt über 40 % des Wegs. */
function gleitet(bilder: Bild[], was: string) {
  const { weg, lagen, folgen, sprung } = miss(bilder);
  expect(weg, `${was}: bewegt sich`).toBeGreaterThan(20);
  expect(lagen, `${was}: Zwischenlagen`).toBeGreaterThan(5);
  expect(folgen, `${was}: Bilder in Folge`).toBeGreaterThan(5);
  expect(sprung, `${was}: Sprung`).toBeLessThan(0.4);
}

/** Zählt je Blatt, wer senkrecht rollt und wer den Finger schluckt. */
async function pruefeBlaetter(page: Page) {
  const blaetter = await page.evaluate(() =>
      [...document.querySelectorAll("[role=dialog]")].map((dialog) => {
        const rollt = (e: Element) =>
          /auto|scroll/.test(getComputedStyle(e).overflowY);
        const aussen: Element[] = [];
        for (let e = dialog.parentElement; e; e = e.parentElement) {
          if (rollt(e)) aussen.push(e);
        }
        return {
          aussen: aussen.length,
          titel: Boolean(aussen[0]?.contains(dialog.querySelector("h2"))),
          // iOS rollt nur, was selbst Zeiger annimmt; Kinder reichen nicht.
          ziehbar:
            aussen[0] && getComputedStyle(aussen[0]).pointerEvents !== "none",
          // Nur der große Hack-Bildschirm rollt, in beide Richtungen, weil
          // man in ihn hineinzoomt.
          innen: [...dialog.querySelectorAll("*")].filter(
            (e) =>
              rollt(e) &&
              e.scrollHeight > e.clientHeight + 1 &&
              !e.querySelector("canvas"),
          ).length,
          // Wer Berührungen für sich behält, an dem lässt sich das Blatt nicht
          // ziehen. Nur Tasten dürfen das: Wer abrutscht, tippt noch.
          taub: [...dialog.querySelectorAll("*")].filter(
            (e) =>
              getComputedStyle(e).touchAction === "none" &&
              !e.closest(".hack-keys, [data-tasten]"),
          ).length,
        };
      }),
  );
  const funde = blaetter
    .filter((b) => b.aussen !== 1 || !b.titel || !b.ziehbar || b.innen || b.taub)
    .map((blatt) => JSON.stringify(blatt));
  return { zahl: blaetter.length, funde };
}

test("Blatt ein Stück: genau ein Roller, die Überschrift rollt mit", async ({
  page,
}) => {
  await katalog(page);
  const ids = (
    await page.evaluate(() => window.__katalog?.zustaende() ?? [])
  ).filter((id) => !id.includes("geschlossen"));
  const funde: string[] = [];
  let blaetter = 0;
  for (const id of ids) {
    await page.evaluate(
      (id) =>
        window.__katalog?.zeige(id, {
          theme: "light",
          schrift: 17,
          locale: "en",
          bewegung: "aus",
        }),
      id,
    );
    const befund = await pruefeBlaetter(page);
    blaetter += befund.zahl;
    funde.push(...befund.funde.map((fund) => `${id}: ${fund}`));
  }
  expect(blaetter).toBeGreaterThanOrEqual(10);
  expect(funde).toEqual([]);
});

test("Blatt ein Stück Umkehrprobe: Rahmen im Rahmen und taube Stellen fallen auf", async ({
  page,
}) => {
  await katalog(page);
  const stoere = async (tu: (blatt: HTMLElement) => void) => {
    await zeige(page, "ebenen/blatt/geschlossen");
    await zeige(page, "ebenen/blatt/lang");
    await page.locator("[data-flaeche]").evaluate(tu);
    return (await pruefeBlaetter(page)).funde.length;
  };
  expect(await stoere(() => {})).toBe(0);
  // So war es bis U1: Der Inhalt rollt für sich unter der Überschrift.
  expect(
    await stoere((blatt) => {
      const inhalt = blatt.lastElementChild as HTMLElement;
      inhalt.style.cssText = "overflow-y: auto; max-height: 200px";
    }),
  ).toBe(1);
  expect(
    await stoere((blatt) => {
      (blatt.lastElementChild as HTMLElement).style.touchAction = "none";
    }),
  ).toBe(1);
  expect(
    await stoere((blatt) => {
      const roller = blatt.closest("[data-roller]") as HTMLElement;
      roller.style.pointerEvents = "none";
    }),
  ).toBe(1);
});

test("Blatt zuziehen: aus gerolltem Inhalt in einem Zug", async ({ page }) => {
  await katalog(page);
  await zeige(page, "ebenen/blatt/lang");
  const ruhe = await lage(page);
  expect(ruhe.oben).toBeCloseTo(0, 0);
  // Inhalt rollt, das Blatt bleibt an der Oberkante stehen.
  await schiebe(page, 100);
  expect((await lage(page)).gerollt).toBeCloseTo(ruhe.gerollt + 100, 0);
  await expect(page.getByRole("dialog")).toHaveCount(1);
  // Derselbe Zug zurück und weiter schiebt das ganze Blatt hinaus.
  await schiebe(page, -100 - ruhe.hoehe * 0.6);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("[data-roller]")).toHaveCount(0);
});

test("Blatt zuziehen: ein kurzer Zug kehrt zurück, ein schneller schließt", async ({
  page,
}) => {
  await katalog(page);
  for (const id of ["ebenen/blatt/lang", "ebenen/blatt/offen"]) {
    await zeige(page, id);
    const ruhe = await lage(page);
    await schiebe(page, -0.2 * ruhe.gerollt);
    await page.waitForTimeout(450);
    expect(await lage(page), id).toEqual(ruhe);
    await schiebe(page, -0.3 * ruhe.hoehe, 0);
    await expect(page.getByRole("dialog"), id).toHaveCount(0);
  }
});

test("Blatt zuziehen: der Schwung des Inhalts schließt nicht", async ({
  page,
}) => {
  await katalog(page);
  await zeige(page, "ebenen/blatt/lang");
  const ruhe = await lage(page);
  await schiebe(page, 100);
  // Nach dem Loslassen rollt WebKit ohne Finger weiter. Ein Rollen im Skript
  // rastet nach denselben Regeln ein: an der Oberkante des Blatts.
  await page.evaluate(() => {
    const roller = document.querySelector("[data-roller]") as HTMLElement;
    roller.scrollTo({ top: roller.scrollTop - 160 });
  });
  await page.waitForTimeout(450);
  await expect(page.getByRole("dialog")).toHaveCount(1);
  expect(await lage(page)).toEqual(ruhe);
});

test("Blatt gleitet: öffnen, zurückfedern, schließen", async ({ page }) => {
  await katalog(page);
  for (const id of ["ebenen/blatt/geschlossen", "ebenen/blatt/lang"]) {
    await zeige(page, id);
    if (id.endsWith("lang")) {
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Done" })
        .tap();
      await expect(page.locator("[data-roller]")).toHaveCount(0);
    }
    const auf = await zeichneAuf(page, () =>
      page.getByRole("button", { name: "Öffnen" }).tap(),
    );
    gleitet(auf, `${id} öffnen`);
    const { gerollt } = await lage(page);
    gleitet(
      await zeichneAuf(page, () => schiebe(page, -0.35 * gerollt)),
      `${id} zurückfedern`,
    );
    const zu = await zeichneAuf(page, () =>
      page
        .getByRole("dialog")
        .getByRole("button", { name: "Close" })
        .tap(),
    );
    gleitet(zu, `${id} schließen`);
    expect(zu.at(-1)?.lage).toBeNull();
  }
});

test("Blatt gleitet: nachgeladener Inhalt schiebt es sanft hoch", async ({
  page,
}) => {
  await katalog(page);
  await zeige(page, "ebenen/blatt/offen");
  const bilder = await zeichneAuf(page, () =>
    page.evaluate(() => {
      const mehr = document.createElement("div");
      mehr.style.height = "200px";
      document.querySelector("[data-flaeche]")?.append(mehr);
    }),
  );
  expect(miss(bilder).weg).toBeCloseTo(200, 0);
  gleitet(bilder, "wachsen");
});

test("Blatt gleitet: Nachladen mitten im Öffnen blitzt nicht", async ({
  page,
}) => {
  await katalog(page);
  await zeige(page, "ebenen/blatt/geschlossen");
  const bilder = await zeichneAuf(page, async () => {
    await page.evaluate(() => {
      const wurzel = document.querySelector("[data-ebenen]") as HTMLElement;
      const warte = new MutationObserver(() => {
        const flaeche = document.querySelector("[data-flaeche]");
        if (!flaeche) return;
        warte.disconnect();
        setTimeout(() => {
          const mehr = document.createElement("div");
          mehr.style.height = "200px";
          flaeche.append(mehr);
        }, 60);
      });
      warte.observe(wurzel, { childList: true, subtree: true });
    });
    await page.getByRole("button", { name: "Öffnen" }).tap();
  });
  expect(miss(bilder).weg).toBeGreaterThan(300);
  expect(rueckschritt(bilder)).toBeLessThan(1);
});

test("Blatt gleitet Umkehrprobe: zwei Bewegungen übereinander blitzen", async ({
  page,
}) => {
  await katalog(page);
  await zeige(page, "ebenen/blatt/offen");
  // Die obere endet zuerst; danach zeigt sich, wo die untere noch steht.
  const bilder = await zeichneAuf(page, () =>
    page.evaluate(() => {
      const roller = document.querySelector("[data-roller]") as HTMLElement;
      const auf = [
        { transform: "translateY(150px)" },
        { transform: "translateY(0)" },
      ];
      roller.animate(auf, { duration: 600 });
      roller.animate(auf, { duration: 200 });
    }),
  );
  expect(rueckschritt(bilder)).toBeGreaterThan(20);
});

test("Blatt gleitet: gleich wieder geöffnet ist es offen", async ({ page }) => {
  await katalog(page);
  await zeige(page, "ebenen/blatt/geschlossen");
  await page.getByRole("button", { name: "Öffnen" }).tap();
  await page.waitForTimeout(450);
  // Das Abbild gleitet noch hinaus, da steht das neue Blatt schon.
  await page.evaluate(async () => {
    const klick = (wahl: string) =>
      document.querySelector<HTMLElement>(wahl)?.click();
    klick("[data-flaeche] [data-leiste] button");
    await new Promise((r) => setTimeout(r, 100));
    klick("[data-buehne] button");
  });
  await expect(page.locator("[data-roller]")).toHaveCount(1);
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.getByRole("dialog").locator(":focus")).toHaveCount(1);
});

test("Blatt gleitet: sofort wieder geschlossen, erscheint es nie", async ({
  page,
}) => {
  await katalog(page);
  await zeige(page, "ebenen/blatt/geschlossen");
  const bilder = await zeichneAuf(page, () =>
    page.evaluate(() => {
      const wurzel = document.querySelector("[data-ebenen]") as HTMLElement;
      const warte = new MutationObserver(() => {
        const fertig = document.querySelector<HTMLElement>(
          "[data-flaeche] [data-leiste] button",
        );
        if (!fertig) return;
        warte.disconnect();
        fertig.click();
      });
      warte.observe(wurzel, { childList: true, subtree: true });
      const knoepfe = [...document.querySelectorAll("[data-buehne] button")];
      (knoepfe[0] as HTMLElement).click();
    }),
  );
  const hoehe = page.viewportSize()?.height ?? 0;
  const zuSehen = bilder.filter(({ lage }) => lage !== null && lage < hoehe);
  expect(zuSehen).toEqual([]);
  await expect(page.locator("[data-roller]")).toHaveCount(0);
});

test("Blatt gleitet: ohne Bewegung blendet es nur über", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await katalog(page);
  await zeige(page, "ebenen/blatt/geschlossen");
  const bilder = await zeichneAuf(page, async () => {
    await page.getByRole("button", { name: "Öffnen" }).tap();
    await page.waitForTimeout(450);
    await page.getByRole("dialog").getByRole("button", { name: "Done" }).tap();
  });
  const lagen = bilder.flatMap(({ lage }) => (lage === null ? [] : [lage]));
  expect(lagen.length).toBeGreaterThan(5);
  expect(new Set(lagen).size).toBe(1);
});

test("Blatt gleitet Umkehrprobe: ein Zurückspringen fällt auf", async ({
  page,
}) => {
  await katalog(page);
  await zeige(page, "ebenen/blatt/offen");
  // Ohne Web Animations steht das Blatt nach dem Loslassen sofort oben.
  await page.evaluate(() => {
    Object.assign(Element.prototype, { animate: undefined });
  });
  const { gerollt } = await lage(page);
  const { weg, sprung } = miss(
    await zeichneAuf(page, () => schiebe(page, -0.35 * gerollt)),
  );
  expect(weg).toBeGreaterThan(20);
  expect(sprung).toBeGreaterThan(0.4);
});
