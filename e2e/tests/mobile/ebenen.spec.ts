// Ebenen öffnen, sperren, schließen (docs/architektur/qualitaet.md 6, F2 und
// F3), für jedes Blatt und Modal des Katalogs.
// `npm test -w e2e -- --project=iphone15 --grep "Ebenen"`.
import { expect, type Locator, type Page, test } from "@playwright/test";

/** Ein Finger von `von` nach `bis`; die Gesten lesen Zeigerereignisse. */
async function ziehe(
  page: Page,
  von: { x: number; y: number },
  bis: { x: number; y: number },
) {
  await page.mouse.move(von.x, von.y);
  await page.mouse.down();
  await page.mouse.move(bis.x, bis.y, { steps: 8 });
  await page.mouse.up();
}

/**
 * Nach dem Öffnen: länger als jedes Einschieben (380 ms) und als ein
 * Doppeltipp (300 ms), in dem die Ebene noch keine Tipps annimmt.
 */
const steht = (page: Page) => page.waitForTimeout(400);

async function mitte(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error("Das Element ist nicht zu sehen");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

// Einmal laden je Test; der Dev-Server braucht dafür jedes Mal eine Sekunde.
test.beforeEach(async ({ page }) => {
  await page.goto("katalog");
  await page.waitForFunction(() => window.__katalog);
});
test.describe.configure({ mode: "parallel" });

// Der Knopf im Kopf; ein Blatt mit Liste hat darunter noch mehr Knöpfe.
const schliessKnopf = (page: Page) =>
  page.getByRole("dialog").getByRole("button", { name: /^(Done|Cancel)$/ });

/** Zeigt den Zustand mit geschlossener Ebene und liefert ihren Auslöser. */
async function zeigeGeschlossen(page: Page, id: string) {
  await page.evaluate(
    (id) =>
      window.__katalog?.zeige(id, {
        theme: "light",
        schrift: 17,
        locale: "en",
      }),
    id,
  );
  const ausloeser = page.getByRole("button", {
    name: "Öffnen",
    includeHidden: true,
  });
  await expect(ausloeser).toBeAttached();
  // Manche Zustände sind von Anfang an offen; dann gab es keinen Auslöser.
  if (!id.endsWith("geschlossen")) {
    await steht(page);
    await schliessKnopf(page).tap();
  }
  await expect(page.getByRole("dialog")).toHaveCount(0);
  return ausloeser;
}

const SCHLIESSWEGE: Record<
  string,
  (page: Page, hinten: { x: number; y: number }) => Promise<void>
> = {
  // Der Roller unter dem Finger: ganz oben ist das Blatt hinausgeschoben.
  async Hinausschieben(page) {
    await page.evaluate(() => {
      const roller = document.querySelector("[data-roller]") as HTMLElement;
      roller.dispatchEvent(new Event("touchstart", { bubbles: true }));
      // Unter einem Finger rastet nichts ein; gesetzte Rollstellungen schon.
      roller.style.scrollSnapType = "none";
      roller.scrollTop = 0;
    });
  },
  // Dort, wo dahinter der Auslöser liegt.
  async Abdeckung(page, hinten) {
    await page.mouse.click(hinten.x, hinten.y);
  },
  async Knopf(page) {
    await schliessKnopf(page).tap();
  },
  // Das Modal hat keinen; dort bleibt es bei seinem Knopf.
  async Griff(page) {
    const griff = page.getByRole("dialog").getByRole("button", {
      name: "Close",
      exact: true,
    });
    await ((await griff.count()) ? griff : schliessKnopf(page)).tap();
  },
};

/** Öffnen sperrt die Seite, der Schließweg gibt sie frei. */
async function pruefeF2(
  page: Page,
  id: string,
  schliesse: (typeof SCHLIESSWEGE)[string],
) {
  const ausloeser = await zeigeGeschlossen(page, id);
  const hinten = await mitte(ausloeser);
  await ausloeser.tap();
  const ebene = page.getByRole("dialog");
  await expect(ebene).toHaveCount(1);
  await expect(ebene.locator(":focus")).toHaveCount(1);
  await steht(page);

  // Die Seite dahinter ist gesperrt.
  const gesperrt = await ausloeser.evaluate((element: HTMLElement) => {
    element.addEventListener("click", () => {
      element.dataset.geklickt = "";
    });
    element.focus();
    return {
      inert: element.closest("[inert]") !== null,
      fokus: document.activeElement === element,
    };
  });
  expect(gesperrt).toEqual({ inert: true, fokus: false });

  await schliesse(page, hinten);
  await expect(ebene).toHaveCount(0);
  await expect(ausloeser).toBeFocused();
  await expect(ausloeser).not.toHaveAttribute("data-geklickt");
  await expect(page.locator("[inert], body > [aria-hidden]")).toHaveCount(0);
}

for (const [weg, schliesse] of Object.entries(SCHLIESSWEGE)) {
  test(`Ebenen F2: öffnen sperrt die Seite, ${weg} gibt sie frei`, async ({
    page,
  }) => {
    const ids = (
      await page.evaluate(() => window.__katalog?.zustaende() ?? [])
    ).filter((id) => /^ebenen\/(blatt|modal)\/(?!dauer|nichtmodal)/.test(id));
    expect(ids.length).toBeGreaterThanOrEqual(6);

    for (const id of ids) {
      await test.step(id, () => pruefeF2(page, id, schliesse));
    }
  });
}

for (const [name, id] of [
  ["Bauteil-Blatt", "werkbank/bauteil_blatt/geschlossen"],
  ["Zeilenmenü", "werkbank/zeilen_menue/geschlossen"],
]) {
  test(`Ebenen F2: ${name}, jeder Schließweg gibt die Seite frei`, async ({
    page,
  }) => {
    for (const [weg, schliesse] of Object.entries(SCHLIESSWEGE)) {
      await test.step(weg, () => pruefeF2(page, id, schliesse));
    }
  });
}

test("Ebenen F3: ein Doppeltipp öffnet genau eine Ebene", async ({ page }) => {
  for (const art of ["blatt", "modal"]) {
    const ausloeser = await zeigeGeschlossen(
      page,
      `ebenen/${art}/geschlossen`,
    );
    const { x, y } = await mitte(ausloeser);
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    // Lange genug, dass ein Zuklappen auffiele.
    await steht(page);
    await expect(page.getByRole("dialog")).toHaveCount(1);
  }
});

// Den Bildschirm darunter schließt das Zurück-Wischen erst mit der Navigation
// (K1); hier muss er stehen bleiben.
test("Ebenen F3: Zurück-Wischen schließt zuerst nur die Ebene", async ({
  page,
}) => {
  for (const art of ["blatt", "modal"]) {
    const ausloeser = await zeigeGeschlossen(
      page,
      `ebenen/${art}/geschlossen`,
    );
    await ausloeser.tap();
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await steht(page);
    const breite = page.viewportSize()?.width ?? 0;
    const { y } = await mitte(page.getByRole("dialog"));
    await ziehe(page, { x: 4, y }, { x: breite / 2, y });
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(ausloeser).toBeFocused();
  }
});

test("Ebenen F2: nicht-modales Blatt sperrt nichts und geht nur über Knopf oder Griff", async ({
  page,
}) => {
  const ausloeser = await zeigeGeschlossen(
    page,
    "ebenen/blatt/nichtmodal-geschlossen",
  );
  const hinten = await mitte(ausloeser);
  const ebene = page.getByRole("dialog");
  const offen = async () => {
    await ausloeser.tap();
    await expect(ebene).toHaveCount(1);
    await expect(ebene.locator(":focus")).toHaveCount(1);
    await expect(page.locator("[inert]")).toHaveCount(0);
    await steht(page);
  };
  const zu = async () => {
    await expect(ebene).toHaveCount(0);
    await expect(ausloeser).toBeFocused();
  };

  await offen();
  // Ein Tipp daneben trifft die Seite, und das Blatt bleibt.
  await page.touchscreen.tap(hinten.x, hinten.y);
  await steht(page);
  await expect(ebene).toHaveCount(1);
  await ebene.getByRole("button", { name: "Done" }).tap();
  await zu();

  await offen();
  await ebene.getByRole("button", { name: "Close" }).tap();
  await zu();

  await offen();
  await SCHLIESSWEGE.Hinausschieben(page, hinten);
  await zu();
});

test("Ebenen F2: Hack-Tastatur lässt die Seite bedienbar und gibt den Fokus zurück", async ({
  page,
}) => {
  await page.goto("bauen/werkzeug/cpu");
  await page.getByRole("tab", { name: "Screen", exact: true }).tap();
  const ausloeser = page.getByRole("button", {
    name: "Keyboard",
    exact: true,
  });
  await ausloeser.tap();

  const ebene = page.getByRole("dialog");
  await expect(ebene).toHaveCount(1);
  await expect(ebene.locator(":focus")).toHaveCount(1);
  // Verdeckte Bildschirme sind immer inert, der offene darf es nicht sein.
  await expect(page.locator("[inert] canvas")).toHaveCount(0);

  await steht(page);
  await page.locator("canvas").tap();
  await steht(page);
  await expect(ebene).toHaveCount(1);
  await ebene.getByRole("button", { name: "Done" }).tap();
  await expect(ebene).toHaveCount(0);
  await expect(ausloeser).toBeFocused();
});
