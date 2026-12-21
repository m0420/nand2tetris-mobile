import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// R1 (docs/design/theme.md): Papier und color-scheme stehen statisch da, bevor
// ein Bundle läuft. Pfade relativ zu web/, wie in tokens.test.ts.
const lies = (pfad: string) => readFileSync(resolve(pfad), "utf8");
const tokens = JSON.parse(lies("../docs/design/tokens.json")) as {
  color: { light: { paper: string }; dark: { paper: string } };
};
const HELL = tokens.color.light.paper;
const DUNKEL = tokens.color.dark.paper;

const hex = (text: string) => text.toLowerCase();
const komponenten = (farbe: string) =>
  [1, 3, 5].map((i) => Number.parseInt(farbe.slice(i, i + 2), 16) / 255);

describe("Start ohne Blitz (R1)", () => {
  it("index.html: Papier hell und dunkel und color-scheme stehen im Kopf", () => {
    const html = hex(lies("index.html"));
    expect(html).toContain('<meta name="color-scheme" content="light dark"');
    const stil = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
    expect(stil).toContain(`background: ${hex(HELL)}`);
    expect(stil).toContain(`background: ${hex(DUNKEL)}`);
    expect(stil).toContain("color-scheme: light");
    expect(stil).toContain("color-scheme: dark");
    // Die Leistenfarbe der Seite ist Papier, nicht das alte Blau.
    expect(html).not.toContain("rgb(16, 149, 193)");
    expect(html).toContain(`content="${hex(HELL)}"`);
    expect(html).toContain(`content="${hex(DUNKEL)}"`);
  });

  it("index.html: data-theme steht vor Stylesheet und Bundle", () => {
    const html = lies("index.html");
    const skript = html.indexOf("dataset.theme");
    expect(skript).toBeGreaterThan(0);
    expect(skript).toBeLessThan(html.indexOf('href="/root.css"'));
    expect(skript).toBeLessThan(html.indexOf('src="/src/index.tsx"'));
    // Dieselbe Einstellung wie shell/theme_store.ts.
    expect(html).toContain('localStorage.getItem("/theme")');
  });

  it("root.css: Papier und color-scheme für Hell, Dunkel und das System", () => {
    const css = hex(lies("public/root.css"));
    expect(css).toContain(`background: ${hex(HELL)}`);
    expect(css).toContain(`background: ${hex(DUNKEL)}`);
    expect(css).toContain("prefers-color-scheme: dark");
    expect(css).toContain('html[data-theme="dark"]');
    expect(css).toContain("color-scheme: light");
    expect(css).toContain("color-scheme: dark");
  });

  it("Pico färbt :root nie", () => {
    const css = lies("public/pico_ebene.css");
    expect(css).toMatch(/:root\s*{[^}]*background-color: var\(--farbe-paper\)/);
  });

  it("capacitor.config.ts: backgroundColor ist Papier", () => {
    expect(lies("capacitor.config.ts")).toContain(
      `backgroundColor: "${HELL.toUpperCase()}"`,
    );
  });

  it("LaunchScreen: keine Farbe außer Papier, hell und dunkel", () => {
    const storyboard = lies("ios/App/App/Base.lproj/LaunchScreen.storyboard");
    // Jede Farbe im Storyboard ist die benannte Papierfarbe.
    const farben = [...storyboard.matchAll(/<color [^>]*>/g)].map((m) => m[0]);
    for (const farbe of farben) {
      if (farbe.includes("key=")) expect(farbe).toContain('name="Papier"');
    }
    const [r, g, b] = komponenten(HELL).map((v) => v.toFixed(3));
    const wert = storyboard.match(
      /<namedColor name="Papier">\s*<color red="([\d.]+)" green="([\d.]+)" blue="([\d.]+)"/,
    );
    expect(wert?.slice(1).map((v) => Number(v).toFixed(3))).toEqual([r, g, b]);
    expect(storyboard).not.toContain("systemBackgroundColor");

    const satz = JSON.parse(
      lies("ios/App/App/Assets.xcassets/Papier.colorset/Contents.json"),
    ) as {
      colors: {
        appearances?: { value: string }[];
        color: { components: Record<"red" | "green" | "blue", string> };
      }[];
    };
    const fuer = (dunkel: boolean) =>
      satz.colors.find((c) => (c.appearances?.[0]?.value === "dark") === dunkel)
        ?.color.components;
    for (const [dunkel, soll] of [
      [false, HELL],
      [true, DUNKEL],
    ] as const) {
      const c = fuer(dunkel);
      expect(c, soll).toBeDefined();
      const gelesen = ["red", "green", "blue"].map((k) =>
        Number.parseInt(c?.[k as "red"] ?? "", 16)
          .toString(16)
          .padStart(2, "0"),
      );
      expect(`#${gelesen.join("")}`, soll).toBe(hex(soll));
    }
  });

  it("der Web-View nimmt die Asset-Farbe, solange die Seite lädt", () => {
    expect(lies("ios/App/App/CapacitorView.swift")).toContain(
      'UIColor(named: "Papier")',
    );
  });
});
