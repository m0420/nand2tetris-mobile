import { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { MirrorFileSystemAdapter } from "@nand2tetris/components/stores/mirror.js";
import React from "react";
import ReactDOM from "react-dom/client";
import { appFiles } from "./platform";
import { installPreloadErrorReload } from "./preloadError";
import { registerServiceWorker } from "./registerServiceWorker";

import "./pico/pico.scss";

import App from "./App";

installPreloadErrorReload();

const root = ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement,
);
async function start() {
  // The app backs up its files; see MirrorFileSystemAdapter.open for why this
  // has to finish before the first render.
  const mirror = appFiles
    ? await MirrorFileSystemAdapter.open(new FileSystem(appFiles))
    : undefined;
  root.render(
    <React.StrictMode>
      <App mirror={mirror} />
    </React.StrictMode>,
  );
}

start();

window.addEventListener("load", () => {
  registerServiceWorker();
});
