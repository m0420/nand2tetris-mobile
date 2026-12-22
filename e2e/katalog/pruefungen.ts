// Die Prüfungen Z1–Z5, Z7, Z8 und B2–B4 des Katalog-Laufs
// (docs/architektur/qualitaet.md 5 und 7). Z6 ist axe und steht im Lauf selbst.
// Playwright schickt jede Funktion einzeln als Quelltext in die Seite, deshalb
// stehen alle Helfer innen.

export interface Variante {
  theme: "light" | "dark";
  schrift: number;
  locale: "en" | "lang";
  bewegung?: "aus";
}

export interface Fund {
  pruefung: string;
  text: string;
}

declare global {
  interface Window {
    __katalog?: {
      zustaende(): string[];
      zeige(id: string, variante: Variante): void;
    };
  }
}

export interface Auftrag {
  id: string;
  variante: Variante;
  /** Namen der CSS-Variablen aus tokens.gen.css. */
  tokens: string[];
  /** Erlaubte Dauern laufender Animationen in ms. */
  dauern: number[];
  /** Name der Bewegungsprüfung: B2 Token-Dauern, B3 und B4 reduziert. */
  bewegungsPruefung: "B2" | "B3" | "B4";
  /** `false`: nur die Bewegung prüfen. */
  alles: boolean;
}

export async function pruefe({
  id,
  variante,
  tokens,
  dauern,
  bewegungsPruefung,
  alles,
}: Auftrag): Promise<Fund[]> {
  const funde: Fund[] = [];
  const gemeldet = new Set<string>();
  const melde = (pruefung: string, element: Element | null, text: string) => {
    let wo = "";
    if (element) {
      const klassen = element.getAttribute("class")?.trim().split(/\s+/);
      const inhalt = element.textContent?.trim().slice(0, 30);
      wo = `${element.tagName.toLowerCase()}${klassen?.[0] ? `.${klassen[0]}` : ""}${inhalt ? ` „${inhalt}“` : ""}: `;
    }
    const fund = `${wo}${text}`;
    if (gemeldet.has(pruefung + fund)) return;
    gemeldet.add(pruefung + fund);
    funde.push({ pruefung, text: fund });
  };

  const alleElemente = () =>
    [
      ...document.querySelectorAll(
        "[data-buehne] *, [data-ebenen], [data-ebenen] *",
      ),
    ].filter(
      (e): e is HTMLElement =>
        e instanceof HTMLElement && e.tagName !== "STYLE",
    );
  const sichtbar = (e: Element) =>
    e.getClientRects().length > 0 &&
    getComputedStyle(e).visibility !== "hidden";
  const eigenerText = (e: Element) =>
    [...e.childNodes].filter(
      (k): k is Text =>
        k.nodeType === Node.TEXT_NODE && Boolean(k.textContent?.trim()),
    );
  const istFeld = (e: Element) => e.matches("input, textarea, select");
  const eltern = (e: Element) => {
    const kette: Element[] = [];
    for (let p = e.parentElement; p; p = p.parentElement) kette.push(p);
    return kette;
  };
  // Quer scrollen darf nur, was es erklärt: `overflow: auto` an einer
  // senkrechten Scrollfläche entschuldigt keinen Überlauf zur Seite.
  const scrollt = (e: Element) =>
    e.matches("[data-rollt-quer]") &&
    /auto|scroll/.test(getComputedStyle(e).overflowX);
  // Gerechnete Stile zeigen statt `auto` den Wert. Nur ein `auto`-Rand wächst,
  // wenn das Element schmaler wird.
  const randIstAuto = (element: HTMLElement) => {
    const links = () => Number.parseFloat(getComputedStyle(element).marginLeft);
    const vorher = links();
    const stil = element.getAttribute("style");
    for (const [name, wert] of [
      ["width", "0px"],
      ["min-width", "0px"],
      ["flex", "none"],
    ]) {
      element.style.setProperty(name, wert, "important");
    }
    const waechst = links() > vorher + 0.5;
    if (stil === null) element.removeAttribute("style");
    else element.setAttribute("style", stil);
    return waechst;
  };
  const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const bewegung = () => {
    for (const animation of document.getAnimations()) {
      const effekt = animation.effect as KeyframeEffect | null;
      const dauer = Number(effekt?.getTiming().duration);
      // Unter reduzierter Bewegung (B3, B4) darf nur die Deckkraft wechseln (R6).
      const versetzt =
        bewegungsPruefung !== "B2" &&
        dauer > 120 &&
        effekt
          ?.getKeyframes()
          .some((bild) => (bild.transform ?? "none") !== "none");
      if (!dauern.includes(dauer) || versetzt) {
        melde(
          bewegungsPruefung,
          effekt?.target ?? null,
          `Animation dauert ${dauer} ms`,
        );
      }
    }
  };

  // Eine bewegte Fläche darf sich bewegen, ihr Inhalt darf darin nicht
  // springen: Er wird von ihrer Ecke aus gemessen.
  const rechtecke = () =>
    new Map(
      alleElemente()
        .filter((e) => sichtbar(e) && !e.matches("[data-animiert]"))
        .map((e) => {
          const r = e.getBoundingClientRect();
          const von = e.closest("[data-animiert]")?.getBoundingClientRect();
          const x = r.x - (von?.x ?? 0);
          const y = r.y - (von?.y ?? 0);
          return [e, new DOMRect(x, y, r.width, r.height)];
        }),
    );

  window.__katalog?.zeige(id, variante);
  // Der beschäftigte Knopf entsteht erst durch einen Druck.
  if (id.endsWith("-nach-druck")) {
    document.querySelector<HTMLElement>("[data-buehne] button")?.click();
  }
  const vorher = rechtecke();
  bewegung();
  // Lang genug für verzögerte Anzeigen (Laden: 300 ms) und Übergänge.
  await warte(1000);
  bewegung();
  if (!alles) return funde;

  // Z7: Was sofort stand, steht nach einer Sekunde noch dort.
  for (const [element, neu] of rechtecke()) {
    const alt = vorher.get(element);
    if (!alt) continue;
    const weg = Math.max(
      Math.abs(neu.x - alt.x),
      Math.abs(neu.y - alt.y),
      Math.abs(neu.width - alt.width),
      Math.abs(neu.height - alt.height),
    );
    if (weg > 1) melde("Z7", element, `springt um ${weg.toFixed(1)} px`);
  }

  const elemente = alleElemente().filter(sichtbar);

  // Z1: kein Überlauf.
  for (const element of elemente) {
    const stil = getComputedStyle(element);
    const rechteck = element.getBoundingClientRect();
    const gekuerzt = stil.webkitLineClamp !== "none";
    if (
      !istFeld(element) &&
      !gekuerzt &&
      element.clientWidth > 0 &&
      element.scrollWidth > element.clientWidth + 1 &&
      !scrollt(element)
    ) {
      melde(
        "Z1",
        element,
        `Inhalt ${element.scrollWidth} px in ${element.clientWidth} px`,
      );
    }
    if (eltern(element).some(scrollt)) continue;
    if (rechteck.left < -1 || rechteck.right > window.innerWidth + 1) {
      melde(
        "Z1",
        element,
        `ragt aus dem Bildschirm (${rechteck.left.toFixed(0)}…${rechteck.right.toFixed(0)})`,
      );
    }
    if (scrollt(element) || gekuerzt) continue;
    const rahmen = element.getBoundingClientRect();
    for (const text of eigenerText(element)) {
      const bereich = document.createRange();
      bereich.selectNodeContents(text);
      for (const r of bereich.getClientRects()) {
        if (r.left < rahmen.left - 1 || r.right > rahmen.right + 1) {
          melde(
            "Z1",
            element,
            `Text läuft über den Rand (${r.left.toFixed(1)}…${r.right.toFixed(1)} in ${rahmen.left.toFixed(1)}…${rahmen.right.toFixed(1)})`,
          );
        }
      }
    }
  }

  // Z2: keine Überlappung unter Geschwistern.
  const bedienbar =
    "button, a[href], input, textarea, select, [role], [data-ziel]";
  const eltern2 = new Set(elemente.map((e) => e.parentElement));
  for (const vater of eltern2) {
    if (!vater || vater.closest("[data-ueberlagert]")) continue;
    const kinder = [...vater.children].filter(
      (k) =>
        k.tagName !== "STYLE" &&
        sichtbar(k) &&
        !k.matches("[data-ueberlagert]") &&
        (k.textContent?.trim() ||
          k.matches(bedienbar) ||
          k.querySelector(bedienbar)),
    );
    for (let i = 0; i < kinder.length; i++) {
      for (let j = i + 1; j < kinder.length; j++) {
        const a = kinder[i].getBoundingClientRect();
        const b = kinder[j].getBoundingClientRect();
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (x > 1 && y > 1) {
          melde(
            "Z2",
            kinder[i],
            `überlappt „${kinder[j].textContent?.trim().slice(0, 30)}“ um ${x.toFixed(0)}×${y.toFixed(0)} px`,
          );
        }
      }
    }
  }

  // Z3: nur Werte aus den Tokens. Erlaubt ist, wozu die Variablen in dieser
  // Variante aufgelöst werden, in Leisten auch gedeckelt.
  const messpunkte = ["div", "div"].map((art, i) => {
    const messpunkt = document.createElement(art);
    if (i === 1) messpunkt.dataset.leiste = "";
    document.querySelector("[data-buehne]")?.append(messpunkt);
    return messpunkt;
  });
  const werte = (muster: RegExp, eigenschaft: string, ...dazu: string[]) => {
    const menge = new Set(dazu);
    for (const name of tokens.filter((t) => muster.test(t))) {
      for (const messpunkt of messpunkte) {
        messpunkt.style.setProperty(eigenschaft, `var(${name})`);
        menge.add(
          getComputedStyle(messpunkt).getPropertyValue(eigenschaft).trim(),
        );
        messpunkt.style.removeProperty(eigenschaft);
      }
    }
    return menge;
  };
  const erlaubt = {
    farbe: werte(/^--farbe-/, "color", "rgba(0, 0, 0, 0)"),
    abstand: werte(/^--(abstand|strich)-/, "padding-left", "0px"),
    radius: werte(/^--radius-/, "border-top-left-radius", "0px"),
    groesse: werte(/^--schrift-(.+-groesse|code-min|code-max)$/, "font-size"),
    zeile: werte(/^--schrift-.+-zeile$/, "line-height"),
    gewicht: werte(/^--schrift-.+-gewicht(-stark)?$/, "font-weight"),
    familie: werte(/^--schrift-(display|text|rounded|mono)$/, "font-family"),
    schatten: werte(/^--schatten-/, "box-shadow", "none"),
    dauer: werte(/^--dauer-/, "transition-duration", "0s"),
  };
  for (const messpunkt of messpunkte) messpunkt.remove();

  const pruefeWert = (
    element: Element,
    name: string,
    wert: string,
    menge: Set<string>,
  ) => {
    if (menge.has(wert)) return;
    // Browser runden Längen verschieden.
    const zahl = /^-?[\d.]+px$/.test(wert) ? Number.parseFloat(wert) : null;
    if (
      zahl !== null &&
      [...menge].some(
        (m) => m.endsWith("px") && Math.abs(Number.parseFloat(m) - zahl) < 0.05,
      )
    ) {
      return;
    }
    melde("Z3", element, `${name}: ${wert}`);
  };
  const SEITEN = ["top", "right", "bottom", "left"];
  const ECKEN = ["top-left", "top-right", "bottom-right", "bottom-left"];
  for (const element of elemente) {
    for (const pseudo of [null, "::before", "::after"]) {
      const stil = getComputedStyle(element, pseudo);
      if (pseudo && /^(none|normal)$/.test(stil.content)) continue;
      const wert = (name: string) => stil.getPropertyValue(name);
      const pruefeStil = (name: string, menge: Set<string>) =>
        pruefeWert(element, `${pseudo ?? ""}${name}`, wert(name), menge);
      const hatText = pseudo
        ? stil.content !== '""'
        : eigenerText(element).length > 0 || istFeld(element);

      if (hatText || element.querySelector(":scope > svg")) {
        pruefeStil("color", erlaubt.farbe);
      }
      if (hatText) {
        pruefeStil("font-size", erlaubt.groesse);
        pruefeStil("line-height", erlaubt.zeile);
        pruefeStil("font-weight", erlaubt.gewicht);
        pruefeStil("font-family", erlaubt.familie);
      }
      pruefeStil("background-color", erlaubt.farbe);
      pruefeStil("box-shadow", erlaubt.schatten);
      for (const seite of SEITEN) {
        pruefeStil(`padding-${seite}`, erlaubt.abstand);
        // `auto` zum Zentrieren liefert den ausgerechneten Wert.
        const zentriert =
          !pseudo &&
          (seite === "left" || seite === "right") &&
          Number.parseFloat(wert("margin-left")) > 0 &&
          Math.abs(
            Number.parseFloat(wert("margin-left")) -
              Number.parseFloat(wert("margin-right")),
          ) < 0.05 &&
          randIstAuto(element);
        if (!zentriert) pruefeStil(`margin-${seite}`, erlaubt.abstand);
        if (
          wert(`border-${seite}-style`) !== "none" &&
          Number.parseFloat(wert(`border-${seite}-width`)) > 0
        ) {
          pruefeStil(`border-${seite}-color`, erlaubt.farbe);
        }
      }
      for (const name of ["row-gap", "column-gap"]) {
        if (wert(name) !== "normal") pruefeStil(name, erlaubt.abstand);
      }
      for (const ecke of ECKEN) {
        pruefeStil(`border-${ecke}-radius`, erlaubt.radius);
      }
      for (const name of ["transition-duration", "animation-duration"]) {
        for (const dauer of wert(name).split(", ")) {
          pruefeWert(element, name, dauer, erlaubt.dauer);
        }
      }
    }
  }

  // Z5: unter 16 px zoomt iOS beim Antippen eines Felds.
  for (const feld of elemente.filter(istFeld)) {
    const groesse = Number.parseFloat(getComputedStyle(feld).fontSize);
    if (groesse < 16) melde("Z5", feld, `Schrift ${groesse} px`);
  }

  // Z8: Kontrast jedes Texts auf dem, was wirklich darunter liegt.
  type Farbe = [number, number, number, number];
  const lies = (farbe: string): Farbe => {
    const [r, g, b, a = 1] = (farbe.match(/[\d.]+/g) ?? []).map(Number);
    return [r, g, b, a];
  };
  const misch = (oben: Farbe, unten: Farbe): Farbe => [
    oben[0] * oben[3] + unten[0] * (1 - oben[3]),
    oben[1] * oben[3] + unten[1] * (1 - oben[3]),
    oben[2] * oben[3] + unten[2] * (1 - oben[3]),
    1,
  ];
  const helligkeit = ([r, g, b]: Farbe) => {
    const [R, G, B] = [r, g, b].map((wert) => {
      const c = wert / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * R + 0.7152 * G + 0.0722 * B;
  };
  // Auch Flächen aus ::before zählen (Spur des Segments), Punkte und Linien
  // nicht.
  const flaeche = (e: Element): Farbe => {
    const eigene = lies(getComputedStyle(e).backgroundColor);
    if (eigene[3] > 0) return eigene;
    const davor = getComputedStyle(e, "::before");
    const r = e.getBoundingClientRect();
    const deckt =
      davor.content !== "none" &&
      davor.position === "absolute" &&
      Number.parseFloat(davor.width) >= r.width / 2 &&
      Number.parseFloat(davor.height) >= r.height / 2;
    return deckt ? lies(davor.backgroundColor) : eigene;
  };
  const hintergrund = (element: Element): Farbe => {
    const schichten: Farbe[] = [];
    for (const e of [element, ...eltern(element)]) {
      const farbe = flaeche(e);
      if (farbe[3] > 0) schichten.push(farbe);
      if (farbe[3] === 1) break;
    }
    return schichten.reduceRight(
      (unten, oben) => misch(oben, unten),
      [255, 255, 255, 1] as Farbe,
    );
  };
  for (const element of elemente) {
    if (!eigenerText(element).length && !istFeld(element)) continue;
    // WCAG nimmt gesperrte Bedienelemente aus.
    if (element.closest(":disabled, [aria-disabled='true']")) continue;
    const stil = getComputedStyle(element);
    const grund = hintergrund(element);
    const vorn = lies(stil.color);
    for (const e of [element, ...eltern(element)]) {
      vorn[3] *= Number(getComputedStyle(e).opacity);
    }
    const [hell, dunkel] = [
      helligkeit(misch(vorn, grund)),
      helligkeit(grund),
    ].sort((a, b) => b - a);
    const kontrast = (hell + 0.05) / (dunkel + 0.05);
    const groesse = Number.parseFloat(stil.fontSize);
    const gross =
      groesse >= 24 || (groesse >= 18.66 && Number(stil.fontWeight) >= 700);
    const noetig = gross ? 3 : 4.5;
    if (kontrast < noetig) {
      melde("Z8", element, `Kontrast ${kontrast.toFixed(2)} < ${noetig}`);
    }
  }

  // Z4: Trefferflächen mindestens 44 × 44, auch über ::before erweitert. Die
  // runden Ecken der Kapseln zählen nicht gegen die Fläche.
  const eckig = document.createElement("style");
  eckig.textContent =
    "*, *::before, *::after { border-radius: 0 !important; }";
  document.head.append(eckig);
  const ziele =
    "button, a[href], [role=button], [role=link], [role=switch], [role=tab], [role=checkbox], [data-ziel]";
  for (const ziel of elemente.filter((e) => e.matches(ziele))) {
    // Gesperrtes hinter einer offenen Ebene ist kein Ziel.
    if (ziel.closest("[inert]")) continue;
    ziel.scrollIntoView({ block: "center", inline: "center" });
    const r = ziel.getBoundingClientRect();
    // Die äußersten ganzen Pixel in einem mittigen 44-Quadrat. WebKit trifft
    // mit einem Punkt das ganze Pixel, ein angeschnittenes gehört auch dem
    // Nachbarn.
    const enden = (mitte: number) => [
      Math.ceil(mitte - 22),
      Math.floor(mitte + 22) - 1,
    ];
    const xe = enden(r.x + r.width / 2);
    const ye = enden(r.y + r.height / 2);
    // Gesperrte Knöpfe nehmen keinen Druck an (`pointer-events`), sollen aber
    // so groß sein wie freie.
    const vorher = ziel.style.pointerEvents;
    if (ziel.matches(":disabled, [aria-disabled='true']")) {
      ziel.style.pointerEvents = "auto";
    }
    const daneben = xe
      .flatMap((x) => ye.map((y) => document.elementFromPoint(x, y)))
      .filter((getroffen) => !getroffen || !ziel.contains(getroffen));
    ziel.style.pointerEvents = vorher;
    if (daneben.length) {
      melde(
        "Z4",
        ziel,
        `Trefferfläche unter 44×44 (sichtbar ${r.width.toFixed(0)}×${r.height.toFixed(0)} bei ${r.x.toFixed(1)}/${r.y.toFixed(1)}, getroffen: ${daneben[0]?.tagName ?? "nichts"}.${daneben[0]?.getAttribute("class") ?? ""})`,
      );
    }
  }
  eckig.remove();
  return funde;
}
