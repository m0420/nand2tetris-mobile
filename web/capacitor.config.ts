/// <reference types="@capacitor/keyboard" />
import type { CapacitorConfig } from "@capacitor/cli";
import { KeyboardResize } from "@capacitor/keyboard";

// Inline video playback needs no option here: Capacitor always allows it.
const config: CapacitorConfig = {
  appId: process.env.N2T_BUNDLE_ID || "local.nand2tetris.mobile",
  appName: "Nand2Tetris",
  webDir: "build",
  // Papier (hell), solange die Seite lädt; im Dunkeln gibt BridgeViewController
  // (ios/App/App/CapacitorView.swift) die Asset-Farbe „Papier“ dazu. Der Wert
  // ist der von paper in docs/design/tokens.json (start_farben.test.ts).
  backgroundColor: "#F8F4EA",
  plugins: {
    // The page keeps its size; the layers and the keyboard row lift themselves
    // by the reported height (ebenen/use_verdeckt.ts).
    Keyboard: { resize: KeyboardResize.None },
  },
  // The minimum version iOS 26 needs a newer manifest than the default 5.9.
  experimental: { ios: { spm: { swiftToolsVersion: "6.2" } } },
};

export default config;
