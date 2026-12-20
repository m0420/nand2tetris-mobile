// Prüft die Farbpaare aus tokens.json gegen WCAG 2.2 AA.
// Text: mindestens 4.5:1. Grafische Bedeutungsträger (Drähte): mindestens 3:1.
// Aufruf: node docs/design/kontrast.mjs   → Exit 0, wenn alles reicht.
import { readFileSync } from "node:fs";

const tokens = JSON.parse(
  readFileSync(new URL("./tokens.json", import.meta.url), "utf8"),
);

const channel = (v) =>
  v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) =>
    channel(Number.parseInt(hex.slice(i, i + 2), 16) / 255),
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// Jede Variante: Hell und Dunkel, dazu beide mit „Kontrast erhöhen“ (color-more).
const variants = Object.entries(tokens.color).flatMap(([mode, colors]) => [
  [mode, colors],
  [`${mode}+`, { ...colors, ...tokens["color-more"][mode] }],
]);

let failures = 0;
for (const [mode, colors] of variants) {
  for (const [kind, min] of [
    ["text", 4.5],
    ["graphic", 3],
  ]) {
    for (const [fg, bg] of tokens.contrast[kind]) {
      const r = ratio(colors[fg], colors[bg]);
      const ok = r >= min;
      if (!ok) failures++;
      console.log(
        `${ok ? "ok  " : "FAIL"} ${mode.padEnd(6)} ${kind.padEnd(7)} ${fg} auf ${bg}: ${r.toFixed(2)} (min ${min})`,
      );
    }
  }
}
console.log(failures ? `${failures} Paare zu schwach` : "alle Paare erfüllen WCAG AA");
process.exit(failures ? 1 : 0);
