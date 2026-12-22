import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Einheit (F3, docs/design/theme.md „Kartenfamilie“ und docs/design/regeln.md):
// Was kein Muster im Quelltext hat, das die Lint-Regeln S18 bis S25 fänden,
// sichern diese Tests: Karten, Antippbares, Textauswahl und die Tabelle der
// Ursachen. Der Test am laufenden Bild ist „Einheit Karten“ in
// e2e/tests/mobile/einheit.spec.ts.
const web = resolve(".");
const repo = resolve("..");
const mobil = join(web, "src/mobil");
const lies = (pfad: string) => readFileSync(pfad, "utf8");

function dateien(ordner: string, endung: RegExp): string[] {
  return readdirSync(ordner, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && endung.test(e.name))
    .map((e) => join(e.parentPath, e.name));
}
const rel = (pfad: string) => relative(web, pfad);

// Dieselben Dateien, die S18 und theme.md nennen.
const KARTEN_AUSNAHMEN = [
  "src/mobil/ui/karte.module.css",
  "src/mobil/ui/baustein.module.css",
  "src/mobil/ui/spickzettel.module.css",
  "src/mobil/ui/toast.module.css",
  "src/mobil/ui/bildschirm_fokus.module.css",
  "src/mobil/ebenen/ebene.module.css",
  "src/mobil/theme/tokens.gen.css",
];

describe("Einheit Karten (Quelltext)", () => {
  const css = dateien(mobil, /\.css$/);

  it("`--radius-card` steht nur in ui/karte und den dokumentierten Ausnahmen", () => {
    const treffer = css
      .filter((f) => /var\(--radius-card\)/.test(lies(f)))
      .map(rel)
      .sort();
    for (const datei of treffer) {
      expect(KARTEN_AUSNAHMEN, `${datei} baut eine eigene Karte`).toContain(
        datei,
      );
    }
    expect(treffer).toContain("src/mobil/ui/karte.module.css");
  });

  it("jede Ausnahme wird gebraucht und steht in theme.md", () => {
    const theme = lies(join(repo, "docs/design/theme.md"));
    for (const datei of KARTEN_AUSNAHMEN.slice(1, -1)) {
      expect(
        lies(join(web, datei)),
        `${datei} braucht keine Ausnahme mehr`,
      ).toMatch(/var\(--(?:radius-card|schatten-float)\)/);
      const name = datei.replace("src/mobil/", "").replace(".module.css", "");
      expect(theme, `theme.md nennt ${name} nicht`).toContain(
        `${name}.module.css`,
      );
    }
  });

  it("jede Kartenart der Tabelle hat eine Klasse und einen Katalogzustand", () => {
    const stil = lies(join(mobil, "ui/karte.module.css"));
    const zustaende = lies(join(mobil, "ui/karte.zustaende.tsx"));
    const theme = lies(join(repo, "docs/design/theme.md"));
    for (const art of [
      "still",
      "betont",
      "hinweis",
      "aktion",
      "zeile",
      "kachel",
      "liste",
    ]) {
      expect(stil, `.${art} fehlt in karte.module.css`).toMatch(
        new RegExp(`\\.${art}\\b`),
      );
      expect(zustaende).toContain(`"${art}"`);
      expect(theme).toContain(`| \`${art}\` |`);
    }
  });

  it("Karten tragen `data-karte`: Wer die Klassen von Hand setzt, fällt auf", () => {
    // Nur karte.tsx kennt karte.module.css; alles andere geht über karteAttr.
    const verbot = dateien(mobil, /\.tsx?$/).filter(
      (f) =>
        /from "\.\/karte\.module\.css"/.test(lies(f)) &&
        !f.endsWith("ui/karte.tsx"),
    );
    expect(verbot.map(rel)).toEqual([]);
  });
});

describe("Einheit Antippbares", () => {
  const grund = lies(join(mobil, "ui/grund.css"));

  it("alles Antippbare hat `touch-action: manipulation` und keinen Tipp-Schimmer", () => {
    expect(grund).toMatch(/touch-action:\s*manipulation/);
    expect(grund).toMatch(/button,[\s\S]*?\[role="button"\][\s\S]*?\{/);
    expect(grund).toMatch(/-webkit-tap-highlight-color:\s*transparent/);
  });

  it("die Wurzel zieht kein Gummiband", () => {
    expect(grund).toMatch(/html,\s*body\s*\{\s*overscroll-behavior:\s*none;/);
  });

  it("jeder rollende Bildschirm hält das Rollen bei sich", () => {
    const stil = lies(join(mobil, "ui/bildschirm.module.css"));
    expect(stil).toMatch(
      /overflow-y:\s*auto;\s*overscroll-behavior:\s*contain/,
    );
  });

  it("Text ist app-weit nicht auswählbar, Eingaben schon", () => {
    expect(grund).toMatch(/body\s*\{[^}]*user-select:\s*none/);
    expect(grund).toMatch(/textarea[\s\S]*?user-select:\s*text/);
  });

  it("jeder Knopf hat eine Druckrückmeldung aus Skalierung und Abdunkeln", () => {
    for (const datei of ["ui/knopf.module.css", "ui/karte.module.css"]) {
      const stil = lies(join(mobil, datei));
      expect(stil, datei).toMatch(
        /:active[^{]*\{[^}]*transform:\s*scale\(0\.9\d?\)[^}]*opacity:/,
      );
    }
  });
});

// Menüs und Rückfragen haben je einen Baustein (U3). Ein Blatt voller Zeilen
// ist ein Menü, ein Knopf in Koralle fragt etwas Unumkehrbares: Beides entsteht
// nur in ui/menue und ui/rueckfrage.
const MENUE_AUSNAHMEN: Record<string, string> = {
  "src/mobil/werkbank/bauteil_blatt.tsx":
    "Auswahlliste mit Unterzeile und Haken, kein Menü",
  "src/mobil/werkbank/schaltplan/blaetter.tsx":
    "Menü im Schaltplan, wird dort umgestellt",
};
const ZERSTOEREND_AUSNAHMEN: Record<string, string> = {
  "src/mobil/werkbank/schaltplan/schaltplan.tsx":
    "Werkzeugleiste des Schaltplans, wird dort umgestellt",
  "src/mobil/lektionen/lektion.tsx": "Antwortfarbe einer falschen Antwort",
  "src/mobil/ich/dateien.tsx":
    "Import ist ein Formular mit Ordnerwahl; rot, sobald es überschreibt",
  "src/mobil/ui/knopf.tsx": "der Knopf selbst",
};
const EIGENE_BAUSTEINE = /ui\/(menue|rueckfrage)\.tsx$/;
// Kataloge zeigen jede Variante.
const KATALOG = /\.(zustaende|test)\.tsx$|\/katalog\//;

/** Ob zwischen `<Blatt` und `</Blatt>` eine Zeile aus ui/liste steht. */
function blattMitZeile(quelle: string): boolean {
  const namen = quelle
    .match(/import \{([^}]*)\} from "[./]*(?:ui\/|\.\/)liste"/)?.[1]
    .match(/\bZeile(?: as (\w+))?/);
  if (!namen) return false;
  const zeile = new RegExp(`<${namen[1] ?? "Zeile"}[\\s/>]`);
  return [...quelle.matchAll(/<Blatt\b[\s\S]*?<\/Blatt>/g)].some(([blatt]) =>
    zeile.test(blatt),
  );
}
const zerstoerend = (quelle: string) => /["']zerstoerend["']/.test(quelle);

describe("Einheit Menü und Rückfrage (Quelltext)", () => {
  const quellen = dateien(mobil, /\.tsx$/).filter(
    (f) => !KATALOG.test(f) && !EIGENE_BAUSTEINE.test(f),
  );
  const treffer = (pruefe: (quelle: string) => boolean) =>
    quellen.filter((f) => pruefe(lies(f))).map(rel);

  it("Umkehrprobe: ein eigenes Menü und ein eigener roter Knopf fallen auf", () => {
    const menue = `import { Liste, Zeile as Z } from "../ui/liste";
      <Blatt id="x"><Liste><Z titel="y" /></Liste></Blatt>`;
    expect(blattMitZeile(menue)).toBe(true);
    expect(blattMitZeile(menue.replace("<Z titel", "<p title"))).toBe(false);
    expect(zerstoerend(`<Knopf variante="zerstoerend">`)).toBe(true);
    expect(zerstoerend(`<Knopf variante="primaer">`)).toBe(false);
  });

  it("kein Blatt mit Zeilen außerhalb von ui/menue", () => {
    expect(treffer(blattMitZeile).sort()).toEqual(
      Object.keys(MENUE_AUSNAHMEN).sort(),
    );
  });

  it('kein `variante="zerstoerend"` außerhalb von ui/menue und ui/rueckfrage', () => {
    expect(treffer(zerstoerend).sort()).toEqual(
      Object.keys(ZERSTOEREND_AUSNAHMEN).sort(),
    );
  });
});

describe("Ursachen und Regeln", () => {
  const tabelle = lies(join(repo, "docs/design/regeln.md"));
  const regeln = readdirSync(join(repo, "biome/regeln"))
    .map((n) => n.match(/^s(\d+)-([a-z-]+?)(?:-js)?\.grit$/))
    .filter((m): m is RegExpMatchArray => m !== null);
  const beispiele = dateien(join(repo, "biome/beispiele/src"), /./).map(
    (f) => f.split("/").pop() ?? "",
  );

  it("jede Lint-Regel steht mit Ursache und Probe in regeln.md", () => {
    expect(regeln.length).toBeGreaterThanOrEqual(25);
    for (const [, nr, name] of regeln) {
      const regel = `S${Number(nr)} \`s${nr}-${name}\``;
      expect(tabelle, `${regel} fehlt in regeln.md`).toContain(regel);
    }
  });

  it("jede Regel hat eine Umkehrprobe und ist in biome.json eingetragen", () => {
    const biome = lies(join(repo, "biome.json"));
    for (const [datei, nr] of regeln) {
      expect(biome, `${datei} fehlt in biome.json`).toContain(
        `./biome/regeln/${datei}`,
      );
      expect(
        beispiele.some((b) => b.startsWith(`s${nr}-schlecht.`)),
        `s${nr}-schlecht.* fehlt`,
      ).toBe(true);
      expect(
        beispiele.some((b) => b.startsWith(`s${nr}-gut.`)),
        `s${nr}-gut.* fehlt`,
      ).toBe(true);
    }
  });

  it("jede in regeln.md genannte Probe und jeder Wächter gibt es", () => {
    for (const [, datei] of tabelle.matchAll(/`(s\d+-schlecht\.[\w.]+)`/g)) {
      expect(beispiele, `${datei} fehlt`).toContain(datei);
    }
    for (const [, pfad] of tabelle.matchAll(
      /`((?:e2e\/tests\/mobile|web\/src\/mobil)\/[\w./-]+)`/g,
    )) {
      expect(() => lies(join(repo, pfad)), `${pfad} fehlt`).not.toThrow();
    }
  });

  // Modal und Toast halten Abstand zu Notch und Home-Balken (Welle D, N3).
  // S6 fängt nur `env()` am falschen Ort, nicht das Fehlen.
  const haeltSicherheitsbereich = (block: string, seiten: string[]) =>
    seiten.every((seite) => block.includes(`env(safe-area-inset-${seite})`));
  const cssBlock = (css: string, selektor: string) => {
    const start = css.indexOf(`${selektor} {`);
    return start < 0 ? "" : css.slice(start, css.indexOf("\n}", start));
  };

  it("Umkehrprobe: ein Block ohne Sicherheitsbereich fällt auf", () => {
    expect(
      haeltSicherheitsbereich("inset: 8px 16px auto 16px;", ["top", "left"]),
    ).toBe(false);
  });

  it("der Toast hält oben und seitlich den Sicherheitsbereich, das Modal an allen vier Seiten", () => {
    const css = lies(join(mobil, "ebenen/ebene.module.css"));
    expect(
      haeltSicherheitsbereich(cssBlock(css, ".toast"), [
        "top",
        "right",
        "left",
      ]),
    ).toBe(true);
    // Oben hält ihn der Roller, denn dort rollt ein langer Kasten hinaus.
    expect(haeltSicherheitsbereich(cssBlock(css, ".roller"), ["top"])).toBe(
      true,
    );
    expect(
      haeltSicherheitsbereich(cssBlock(css, '.ebene[data-art="modal"] .halt'), [
        "right",
        "bottom",
        "left",
      ]),
    ).toBe(true);
  });

  // Im Dunkeln wäre die Tinte fast weiß; der Toast liegt dort wie ein Blatt (R2).
  const dunkelAufBlatt = (css: string) =>
    /:root\[data-theme="dark"\]\s*&\s*{[^}]*background:\s*var\(--farbe-sheet\)/.test(
      css,
    );

  it("Umkehrprobe: ein Toast, der im Dunkeln bei der Tinte bleibt, fällt auf", () => {
    expect(dunkelAufBlatt(".toast { background: var(--farbe-ink); }")).toBe(
      false,
    );
  });

  it("der Toast nimmt im Dunkelmodus die Blattfläche statt der Tinte", () => {
    expect(dunkelAufBlatt(lies(join(mobil, "ui/toast.module.css")))).toBe(true);
  });
});
