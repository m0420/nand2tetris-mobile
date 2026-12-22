// Die Messfunktionen des UI-Wächters: die Fehlerklassen aus
// docs/aufgaben/h-hardware-simulator.md, Abschnitt 4, an dem gemessen, was
// gerade auf dem Bildschirm steht.
import type { Page } from "@playwright/test";

export type Klasse =
  | "ueberlauf"
  | "klein"
  | "verdeckt"
  | "rand"
  | "abgeschnitten"
  | "marke"
  | "konsole";

export interface Befund {
  klasse: Klasse;
  element: string;
  text: string;
}

/** Safe Area in pt, wie `env(safe-area-inset-*)`. */
export interface Rand {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** iPhone 15 in voller Höhe, wie die App ihn sieht. */
export const FORMATE = {
  hoch: {
    viewport: { width: 393, height: 852 },
    rand: { top: 59, right: 0, bottom: 34, left: 0 },
  },
  quer: {
    viewport: { width: 852, height: 393 },
    rand: { top: 0, right: 59, bottom: 21, left: 59 },
  },
};
export type Format = keyof typeof FORMATE;

/**
 * Richtet eine Seite vor dem Laden ein. WebKit kennt am Schreibtisch keine
 * Safe Area und `env()` lässt sich nicht setzen, darum ersetzt ein
 * Beobachter es in jedem Stylesheet durch die Maße des iPhones. Gibt eine
 * Funktion zurück, die die seit dem letzten Aufruf gesehenen Konsolenfehler
 * herausgibt.
 */
export async function richteEin(
  page: Page,
  format: Format,
): Promise<() => Befund[]> {
  const fehler: Befund[] = [];
  const melde = (text: string) =>
    fehler.push({ klasse: "konsole", element: "Konsole", text });
  page.on("console", (meldung) => {
    if (meldung.type() === "error") melde(meldung.text());
  });
  page.on("pageerror", (ausnahme) => melde(ausnahme.message));

  await page.setViewportSize(FORMATE[format].viewport);
  await page.addInitScript((rand: Rand) => {
    const ersetze = (knoten: Node | null) => {
      if (!(knoten instanceof HTMLStyleElement)) return;
      const alt = knoten.textContent ?? "";
      const neu = alt.replace(
        /env\(\s*safe-area-inset-(top|right|bottom|left)[^()]*\)/g,
        (_, seite: keyof Rand) => `${rand[seite]}px`,
      );
      if (neu !== alt) knoten.textContent = neu;
    };
    new MutationObserver((aenderungen) => {
      for (const { target, addedNodes } of aenderungen) {
        ersetze(target);
        ersetze(target.parentNode);
        addedNodes.forEach(ersetze);
      }
    }).observe(document, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  }, FORMATE[format].rand);

  return () => fehler.splice(0);
}

/**
 * Misst, was gerade dasteht. Läuft in der Seite (Playwright schickt nur den
 * Quelltext dieser Funktion hinüber), deshalb stehen alle Helfer innen.
 *
 * Ausgenommen ist, was die Person nicht erreicht: `inert`, unsichtbar und nur
 * für VoiceOver Gedachtes. Quer rollen darf nur, was `data-rollt-quer` trägt.
 */
export async function messe(rand: Rand): Promise<Befund[]> {
  const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));
  // Verzögerte Anzeigen (Laden: 300 ms) und endliche Animationen abwarten.
  await warte(350);
  await Promise.race([
    warte(1500),
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  ]);

  // Ein Katalog-Zustand ohne eigenen Bildschirm (`main`) steht in der App auf
  // einem: Die Bühne gibt ihm die Safe Area.
  const buehne = document.querySelector<HTMLElement>("[data-buehne]");
  if (buehne) {
    buehne.style.padding = "";
    if (!buehne.querySelector("main")) {
      const stil = getComputedStyle(buehne);
      const seiten = ["top", "right", "bottom", "left"] as const;
      const neu = seiten.map(
        (seite) =>
          `${Number.parseFloat(stil.getPropertyValue(`padding-${seite}`)) + rand[seite]}px`,
      );
      buehne.style.padding = neu.join(" ");
    }
  }

  const funde: Befund[] = [];
  const gemeldet = new Set<string>();
  const name = (e: Element) => {
    const klasse = e
      .getAttribute("class")
      ?.trim()
      .split(/\s+/)[0]
      ?.replace(/^_(.+?)_[\w-]{5,}_\d+$/, "$1");
    const text = (e.getAttribute("aria-label") || e.textContent || "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 30);
    return `${e.tagName.toLowerCase()}${klasse ? `.${klasse}` : ""}${text ? ` „${text}“` : ""}`;
  };
  const melde = (klasse: Befund["klasse"], e: Element, text: string) => {
    const element = name(e);
    const schluessel = `${klasse} ${element} ${text}`;
    if (gemeldet.has(schluessel)) return;
    gemeldet.add(schluessel);
    funde.push({ klasse, element, text });
  };

  const kette = (e: Element) => {
    const liste: Element[] = [];
    for (let p: Element | null = e; p; p = p.parentElement) liste.push(p);
    return liste;
  };
  const rollt = (ueberlauf: string) => /auto|scroll/.test(ueberlauf);
  const schneidet = (ueberlauf: string) => /hidden|clip/.test(ueberlauf);
  const rolltQuer = (e: Element) =>
    e.matches("[data-rollt-quer]") && rollt(getComputedStyle(e).overflowX);
  const nurVorgelesen = (e: Element) => {
    const stil = getComputedStyle(e);
    if (stil.clipPath.startsWith("inset(50%")) return true;
    const r = e.getBoundingClientRect();
    return stil.overflow === "hidden" && r.width <= 1.5 && r.height <= 1.5;
  };
  const elemente = [
    ...document.querySelectorAll<HTMLElement | SVGSVGElement>("body *"),
  ].filter(
    (e) =>
      (e instanceof HTMLElement || e instanceof SVGSVGElement) &&
      e.tagName !== "STYLE" &&
      e.tagName !== "SCRIPT" &&
      !e.closest("[inert]") &&
      e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
      !kette(e).some(nurVorgelesen),
  );
  const textknoten = (e: Element) =>
    [...e.childNodes].filter(
      (k) => k.nodeType === Node.TEXT_NODE && k.textContent?.trim(),
    );
  const textflaechen = (e: Element) =>
    textknoten(e).flatMap((knoten) => {
      const bereich = document.createRange();
      bereich.selectNodeContents(knoten);
      return [...bereich.getClientRects()].filter((r) => r.width > 0);
    });
  const BEDIENBAR =
    "button, a[href], input, select, textarea, summary, [role=button], [role=link], [role=switch], [role=tab], [role=checkbox], [role=radio], [role=slider], [role=menuitem], [role=option], [data-ziel]";

  // Marke: Die Zeichen, mit denen Meldungen Code-Namen und Fachbegriffe
  // auszeichnen (ui/markiert.tsx), stehen nirgends da. Code darf sie tragen.
  const MARKE = /`|\*\p{L}|\p{L}\*/u;
  for (const e of elemente) {
    if (e.closest(".cm-line, pre")) continue;
    const roh = [
      ...textknoten(e).map((k) => k.textContent),
      ...["aria-label", "placeholder", "title"].map((a) => e.getAttribute(a)),
    ].find((text) => text && MARKE.test(text));
    if (roh) melde("marke", e, `sichtbare Marke in „${roh.slice(0, 60)}“`);
  }

  // Überlauf: Die Seite steht still, nichts ragt hinaus oder über seinen Kasten.
  const wurzel = document.documentElement;
  if (wurzel.scrollWidth > window.innerWidth + 1) {
    melde("ueberlauf", wurzel, `Seite ${wurzel.scrollWidth} px breit`);
  }
  const ragtHinaus = new Set<Element>();
  for (const e of elemente) {
    if (!(e instanceof HTMLElement)) continue;
    const stil = getComputedStyle(e);
    const gekuerzt =
      stil.webkitLineClamp !== "none" || stil.textOverflow === "ellipsis";
    const feld = e.matches("input, textarea, select");
    if (
      !feld &&
      !gekuerzt &&
      !rolltQuer(e) &&
      e.clientWidth > 0 &&
      e.scrollWidth > e.clientWidth + 1
    ) {
      melde(
        "ueberlauf",
        e,
        `Inhalt ${e.scrollWidth} px in ${e.clientWidth} px`,
      );
    }
    const r = e.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const vorfahren = kette(e).slice(1);
    const quer = kette(e).some(rolltQuer);
    const hoch = vorfahren.some((v) => rollt(getComputedStyle(v).overflowY));
    const hinaus =
      (!quer && (r.left < -1 || r.right > window.innerWidth + 1)) ||
      (!hoch && (r.top < -1 || r.bottom > window.innerHeight + 1));
    if (hinaus) {
      ragtHinaus.add(e);
      // Nur das äußerste Element; seine Kinder ragen mit ihm.
      if (!vorfahren.some((v) => ragtHinaus.has(v))) {
        melde(
          "ueberlauf",
          e,
          `ragt aus dem Bildschirm (${r.left.toFixed(0)}/${r.top.toFixed(0)} bis ${r.right.toFixed(0)}/${r.bottom.toFixed(0)})`,
        );
      }
    }
    if (quer || gekuerzt || schneidet(stil.overflowX)) continue;
    for (const t of textflaechen(e)) {
      if (t.left < r.left - 1 || t.right > r.right + 1) {
        melde("ueberlauf", e, "Text läuft über seinen Kasten");
      }
    }
  }

  // Abgeschnitten: Kein Vorfahr schneidet Text ab, ohne es mit „…“ zu zeigen.
  for (const e of elemente) {
    if (e.matches("input, textarea, select, option")) continue;
    const flaechen = textflaechen(e);
    if (!flaechen.length) continue;
    let querOffen = true;
    let hochOffen = true;
    for (const vorfahr of kette(e)) {
      if (vorfahr === document.body || vorfahr === wurzel) break;
      const stil = getComputedStyle(vorfahr);
      // „…“ sagt, dass etwas fehlt.
      if (stil.webkitLineClamp !== "none") break;
      if (stil.textOverflow === "ellipsis") querOffen = false;
      // Die Kacheln des Schaltplans rollen mit einer Geste, nicht mit
      // `overflow`; „Schaltplan Kacheln rollen“ prüft, dass sie es tun.
      if (vorfahr.matches("[data-rollt-hoch]") && e.closest("[data-kachel]")) {
        hochOffen = false;
      }
      const r = vorfahr.getBoundingClientRect();
      if (
        querOffen &&
        schneidet(stil.overflowX) &&
        flaechen.some((t) => t.left < r.left - 2 || t.right > r.right + 2)
      ) {
        melde("abgeschnitten", e, `quer abgeschnitten an ${name(vorfahr)}`);
        querOffen = false;
      }
      if (
        hochOffen &&
        schneidet(stil.overflowY) &&
        flaechen.some((t) => t.top < r.top - 2 || t.bottom > r.bottom + 2)
      ) {
        melde("abgeschnitten", e, `oben/unten abgeschnitten an ${name(vorfahr)}`);
        hochOffen = false;
      }
      // Was rollt, ist erreichbar; was darüber liegt, schneidet es nicht mehr.
      if (rollt(stil.overflowX)) querOffen = false;
      if (rollt(stil.overflowY)) hochOffen = false;
    }
  }

  // Safe Area: Kein Text, Bild oder Feld liegt unter Dynamic Island,
  // Home-Indikator oder an den runden Ecken, und von jedem Bedienelement
  // bleiben 44 × 44 davon frei (Zeilen und Griffe dürfen bis zum Rand
  // reichen). Ausgenommen ist, was man herausrollen kann.
  const grenzen = {
    top: rand.top,
    left: rand.left,
    bottom: window.innerHeight - rand.bottom,
    right: window.innerWidth - rand.right,
  };
  /** Der Teil von `r`, den `vorfahren` nicht wegschneiden. */
  const sichtbarerTeil = (vorfahren: Element[], r: DOMRect) => {
    let { top, right, bottom, left } = r;
    for (const vorfahr of vorfahren) {
      // `overflow` an body und html gilt dem Fenster, nicht ihrem Kasten.
      if (vorfahr === document.body || vorfahr === wurzel) break;
      const stil = getComputedStyle(vorfahr);
      const v = vorfahr.getBoundingClientRect();
      if (rollt(stil.overflowX) || schneidet(stil.overflowX)) {
        left = Math.max(left, v.left);
        right = Math.min(right, v.right);
      }
      if (rollt(stil.overflowY) || schneidet(stil.overflowY)) {
        top = Math.max(top, v.top);
        bottom = Math.min(bottom, v.bottom);
      }
    }
    return right > left && bottom > top
      ? { top, right, bottom, left, width: right - left, height: bottom - top }
      : null;
  };
  const FELD = "input, textarea, select";
  for (const e of elemente) {
    // Die Tastaturzeile steht in der App über der Tastatur, nie auf dem
    // Home-Indikator; im Katalog gibt es keine Tastatur.
    const ueberTastatur = Boolean(e.closest('[style*="--tastatur-unten"]'));
    // Text wird auch vom eigenen Kasten beschnitten, ein Kasten nicht.
    const pruefe = (flaeche: DOMRect, ab: Element[], ziel: boolean) => {
      const r = sichtbarerTeil(ab, flaeche);
      if (!r) return;
      const hoch = ab.filter((v) => rollt(getComputedStyle(v).overflowY));
      const quer = ab.filter(rolltQuer);
      // Wie viel innen liegen muss: vom Ziel 44, sonst alles.
      const noetigQuer = ziel ? Math.min(43.5, r.width) : r.width - 0.5;
      const noetigHoch = ziel ? Math.min(43.5, r.height) : r.height - 0.5;
      const unter = [
        r.bottom - grenzen.top < noetigHoch &&
          !hoch.some((v) => v.scrollTop >= grenzen.top - r.top - 0.5) &&
          "oben (Dynamic Island)",
        !ueberTastatur &&
          grenzen.bottom - r.top < noetigHoch &&
          !hoch.some(
            (v) =>
              v.scrollHeight - v.clientHeight - v.scrollTop >=
              r.bottom - grenzen.bottom - 0.5,
          ) &&
          "unten (Home-Indikator)",
        r.right - grenzen.left < noetigQuer &&
          !quer.some((v) => v.scrollLeft >= grenzen.left - r.left - 0.5) &&
          "links",
        grenzen.right - r.left < noetigQuer &&
          !quer.some(
            (v) =>
              v.scrollWidth - v.clientWidth - v.scrollLeft >=
              r.right - grenzen.right - 0.5,
          ) &&
          "rechts",
      ].filter(Boolean);
      if (unter.length) melde("rand", e, `in der Safe Area ${unter.join(", ")}`);
    };
    const vorfahren = kette(e).slice(1);
    for (const t of textflaechen(e)) pruefe(t, kette(e), false);
    if (e.matches(`${FELD}, img, canvas, svg`)) {
      pruefe(e.getBoundingClientRect(), vorfahren, false);
    } else if (e.matches(BEDIENBAR)) {
      pruefe(e.getBoundingClientRect(), vorfahren, true);
    }
  }

  // Ziele: mindestens 44 × 44 und in der Mitte selbst getroffen. Die runden
  // Ecken der Kapseln zählen nicht gegen die Fläche, Erweiterungen über
  // ::before zählen mit.
  const eckig = document.createElement("style");
  eckig.textContent =
    "*, *::before, *::after { border-radius: 0 !important; }";
  document.head.append(eckig);
  const staende = [...document.querySelectorAll("*")].map(
    (e) => [e, e.scrollTop, e.scrollLeft] as const,
  );
  // Was mit `overflow: hidden` schneidet, rollt die Person nicht, wohl aber
  // `scrollIntoView`: Danach steht es wieder wie vorher.
  const fest = staende.filter(([e]) => {
    const stil = getComputedStyle(e);
    return schneidet(stil.overflowX) || schneidet(stil.overflowY);
  });
  for (const ziel of elemente.filter((e) => e.matches(BEDIENBAR))) {
    const roller = ziel.closest("[data-roller]");
    const lageVorher = roller?.scrollTop;
    ziel.scrollIntoView({ block: "center", inline: "center" });
    // Rollt das Werkbank-Blatt, wächst es in die nächste Stufe und gleitet.
    if (roller && roller.scrollTop !== lageVorher) await warte(450);
    for (const [e, top, left] of fest) {
      const stil = getComputedStyle(e);
      if (schneidet(stil.overflowY)) e.scrollTop = top;
      if (schneidet(stil.overflowX)) e.scrollLeft = left;
    }
    const r = ziel.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    // Eine Kachel am Rand der gerollten Spalte holt die Geste herein.
    const spalte =
      ziel.matches("[data-kachel]") && ziel.closest("[data-rollt-hoch]");
    if (spalte) {
      const s = spalte.getBoundingClientRect();
      if (r.top < s.top || r.bottom > s.bottom) continue;
    }
    // Gesperrte Knöpfe nehmen keinen Druck an (`pointer-events`), sollen aber
    // so groß und frei sein wie die anderen.
    const vorher = ziel.style.pointerEvents;
    if (ziel.matches(":disabled, [aria-disabled='true']")) {
      ziel.style.pointerEvents = "auto";
    }
    const beschriftungen = [
      ...((ziel as HTMLInputElement).labels ?? []),
    ] as Element[];
    const treffer = (x: number, y: number) => {
      const getroffen = document.elementFromPoint(x, y);
      const gut =
        getroffen &&
        [ziel, ...beschriftungen].some((z) => z.contains(getroffen));
      return gut ? null : (getroffen ?? "nichts");
    };
    const inDerMitte = treffer(r.x + r.width / 2, r.y + r.height / 2);
    // Die äußersten ganzen Pixel im mittigen 44-Quadrat: WebKit trifft mit
    // einem Punkt das ganze Pixel, ein angeschnittenes gehört auch dem
    // Nachbarn.
    const enden = (mitte: number) => [
      Math.ceil(mitte - 22),
      Math.floor(mitte + 22) - 1,
    ];
    const daneben = enden(r.x + r.width / 2)
      .flatMap((x) => enden(r.y + r.height / 2).map((y) => treffer(x, y)))
      .find((getroffen) => getroffen !== null);
    ziel.style.pointerEvents = vorher;
    const wer = (getroffen: Element | string) =>
      typeof getroffen === "string" ? getroffen : name(getroffen);
    if (inDerMitte) {
      melde("verdeckt", ziel, `die Mitte trifft ${wer(inDerMitte)}`);
    } else if (daneben) {
      melde(
        "klein",
        ziel,
        `Trefferfläche unter 44×44 (sichtbar ${r.width.toFixed(0)}×${r.height.toFixed(0)}, getroffen: ${wer(daneben)})`,
      );
    }
  }
  eckig.remove();
  for (const [e, top, left] of staende) {
    e.scrollTop = top;
    e.scrollLeft = left;
  }
  return funde;
}
