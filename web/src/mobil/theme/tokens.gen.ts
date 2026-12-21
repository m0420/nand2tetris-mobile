// Erzeugt aus docs/design/tokens.json durch npm run tokens -w web. Nicht von Hand ändern.

export type Farbe =
  | "paper"
  | "sheet"
  | "sunken"
  | "rule"
  | "ink"
  | "ink-2"
  | "ink-3"
  | "blue"
  | "blue-wash"
  | "on-blue"
  | "signal-0"
  | "signal-1"
  | "green"
  | "green-wash"
  | "coral"
  | "coral-wash"
  | "gold"
  | "marker"
  | "scrim"
  | "wire-1"
  | "wire-2"
  | "wire-3"
  | "wire-4"
  | "wire-5";
export type Abstand = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";
export type Radius = "control" | "card" | "sheet" | "pill";
export type Schriftart = "display" | "text" | "rounded" | "mono";
export type Typo =
  | "title-large"
  | "title"
  | "title-small"
  | "reading"
  | "body"
  | "callout"
  | "footnote"
  | "group"
  | "code"
  | "code-gutter"
  | "digits";
export type Strich =
  | "hair"
  | "part"
  | "part-more"
  | "signal-0"
  | "current"
  | "signal-1"
  | "symbol";
export type Schatten = "sheet" | "float";
export type Groesse =
  | "target"
  | "key-width"
  | "key-height"
  | "key-gap"
  | "part"
  | "part-button"
  | "continue-card"
  | "builtin-row"
  | "nav-bar"
  | "tab-bar"
  | "home-indicator"
  | "keyboard-row"
  | "toolbar"
  | "segment"
  | "sheet-small"
  | "sheet-medium"
  | "sheet-large-top"
  | "grab-width"
  | "grab-height"
  | "symbol-small"
  | "symbol"
  | "symbol-tab"
  | "focus-width"
  | "focus-offset";
export type Deckkraft = "scrim" | "bar";
export type Ebene = "page" | "bar" | "bar-over" | "sheet" | "modal" | "toast";
export type Kurve = "ease-out" | "ease-in-out";
export type Dauer =
  | "tap"
  | "ui"
  | "fade"
  | "sheet"
  | "row-stagger"
  | "row-stagger-long"
  | "row-stagger-max"
  | "row-write"
  | "signal-step"
  | "signal-max"
  | "stamp"
  | "celebrate";
export type Beruehrung =
  | "target-min"
  | "pin-dot"
  | "pin-dot-active"
  | "pin-hit"
  | "pin-pitch"
  | "part-width"
  | "part-gap"
  | "io-size"
  | "io-stub"
  | "wire-hit"
  | "snap-radius"
  | "drag-slop"
  | "loupe-size"
  | "loupe-zoom"
  | "loupe-offset"
  | "edge-pan"
  | "edge-pan-speed"
  | "zoom-min"
  | "zoom-max"
  | "zoom-max-ax"
  | "zoom-edit-min"
  | "long-press"
  | "double-tap"
  | "pulse";

export const dauerMs: Record<Dauer, number> = {
  tap: 120,
  ui: 220,
  fade: 150,
  sheet: 350,
  "row-stagger": 120,
  "row-stagger-long": 30,
  "row-stagger-max": 1500,
  "row-write": 60,
  "signal-step": 70,
  "signal-max": 600,
  stamp: 500,
  celebrate: 900,
};

export const anzahl = {
  "row-stagger-threshold": 8,
};

export const beruehrung = {
  "target-min": 44,
  "pin-dot": 10,
  "pin-dot-active": 16,
  "pin-hit": 44,
  "pin-pitch": 48,
  "part-width": 112,
  "part-gap": 64,
  "io-size": 44,
  "io-stub": 48,
  "wire-hit": 24,
  "snap-radius": 32,
  "drag-slop": 8,
  "loupe-size": 96,
  "loupe-zoom": 1.75,
  "loupe-offset": 72,
  "edge-pan": 40,
  "edge-pan-speed": 600,
  "zoom-min": 0.5,
  "zoom-max": 2,
  "zoom-max-ax": 3,
  "zoom-edit-min": 0.75,
  "long-press": 500,
  "double-tap": 300,
  pulse: 600,
};

export const dynamik = {
  base: 17,
  "ax-from": 23,
  ax5: 53,
  "bar-max-scale": 1.35,
};
