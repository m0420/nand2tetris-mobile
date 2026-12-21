// Prüft die Farbpaare aus tokens.json gegen WCAG 2.2 AA.
// Text: mindestens 4.5:1. Grafische Bedeutungsträger (Drähte): mindestens 3:1.
// Signalfarben (contrast.distinct): je zwei mit CIEDE2000 mindestens 15, auch
// unter simulierter Deuteranopie und Protanopie.
// Aufruf: node docs/design/kontrast.mjs   → Exit 0, wenn alles reicht.
import { readFileSync } from "node:fs";

const tokens = JSON.parse(
  readFileSync(new URL("./tokens.json", import.meta.url), "utf8"),
);

const channel = (v) =>
  v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const linear = (hex) =>
  [1, 3, 5].map((i) =>
    channel(Number.parseInt(hex.slice(i, i + 2), 16) / 255),
  );
const luminance = (hex) => {
  const [r, g, b] = linear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// Rot-Grün-Schwäche nach Machado u. a. (2009), volle Stärke, auf linearem RGB.
const sehweisen = {
  normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  deuteranopie: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  protanopie: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
};
// CIELAB (D65) einer Farbe, wie sie in der Sehweise erscheint.
const lab = (hex, matrix) => {
  const rgb = linear(hex);
  const [r, g, b] = matrix.map((zeile) =>
    Math.min(1, Math.max(0, zeile[0] * rgb[0] + zeile[1] * rgb[1] + zeile[2] * rgb[2])),
  );
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const grad = Math.PI / 180;
// Farbabstand nach CIEDE2000.
const deltaE = ([l1, a1, b1], [l2, a2, b2]) => {
  const mittel7 = ((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2) ** 7;
  const s = 1 + 0.5 * (1 - Math.sqrt(mittel7 / (mittel7 + 25 ** 7)));
  const [c1, c2] = [Math.hypot(s * a1, b1), Math.hypot(s * a2, b2)];
  const winkel = (b, a) => (a === 0 && b === 0 ? 0 : (Math.atan2(b, a) / grad + 360) % 360);
  const [h1, h2] = [winkel(b1, s * a1), winkel(b2, s * a2)];
  const bunt = c1 * c2 !== 0;
  let dh = bunt ? h2 - h1 : 0;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  let hm = h1 + h2;
  if (bunt) {
    if (Math.abs(h1 - h2) <= 180) hm /= 2;
    else hm = hm < 360 ? (hm + 360) / 2 : (hm - 360) / 2;
  }
  const l = (l1 + l2) / 2;
  const c = (c1 + c2) / 2;
  const t =
    1 -
    0.17 * Math.cos((hm - 30) * grad) +
    0.24 * Math.cos(2 * hm * grad) +
    0.32 * Math.cos((3 * hm + 6) * grad) -
    0.2 * Math.cos((4 * hm - 63) * grad);
  const sl = 1 + (0.015 * (l - 50) ** 2) / Math.sqrt(20 + (l - 50) ** 2);
  const sc = 1 + 0.045 * c;
  const sh = 1 + 0.015 * c * t;
  const rt =
    -2 *
    Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7)) *
    Math.sin(60 * grad * Math.exp(-(((hm - 275) / 25) ** 2)));
  const x = (l2 - l1) / sl;
  const y = (c2 - c1) / sc;
  const z = (2 * Math.sqrt(c1 * c2) * Math.sin((dh / 2) * grad)) / sh;
  return Math.sqrt(x * x + y * y + z * z + rt * y * z);
};

// Jede Variante: Hell und Dunkel, dazu beide mit „Kontrast erhöhen“ (color-more).
// Die Farben des Spickzettels stehen als spick-<name> neben den übrigen.
const spick = (mode) =>
  Object.fromEntries(
    Object.entries(tokens.spick.color[mode]).map(([k, v]) => [`spick-${k}`, v]),
  );
const variants = Object.entries(tokens.color).flatMap(([mode, colors]) => [
  [mode, { ...colors, ...spick(mode) }],
  [`${mode}+`, { ...colors, ...spick(mode), ...tokens["color-more"][mode] }],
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
  const reihe = tokens.contrast.distinct;
  for (const [sehweise, matrix] of Object.entries(sehweisen)) {
    for (const [i, a] of reihe.entries()) {
      for (const b of reihe.slice(i + 1)) {
        const d = deltaE(lab(colors[a], matrix), lab(colors[b], matrix));
        const ok = d >= 15;
        if (!ok) failures++;
        console.log(
          `${ok ? "ok  " : "FAIL"} ${mode.padEnd(6)} ${sehweise.padEnd(12)} ${a} / ${b}: ΔE ${d.toFixed(1)} (min 15)`,
        );
      }
    }
  }
}
console.log(failures ? `${failures} Paare zu schwach` : "alle Paare erfüllen WCAG AA");
process.exit(failures ? 1 : 0);
