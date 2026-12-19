/// <reference types="@capacitor/keyboard" />
import type { CapacitorConfig } from "@capacitor/cli";
import { KeyboardResize } from "@capacitor/keyboard";

// Inline video playback needs no option here: Capacitor always allows it.
const config: CapacitorConfig = {
  appId: process.env.N2T_BUNDLE_ID || "local.nand2tetris.mobile",
  appName: "Nand2Tetris",
  webDir: "build",
  plugins: {
    Keyboard: { resize: KeyboardResize.Body },
  },
  // The minimum version iOS 26 needs a newer manifest than the default 5.9.
  experimental: { ios: { spm: { swiftToolsVersion: "6.2" } } },
};

export default config;
