import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { SheetContext } from "@nand2tetris/components/sheet.js";
import {
  BaseContext,
  useBaseContext,
} from "@nand2tetris/components/stores/base.context.js";
import type { MirrorFileSystemAdapter } from "@nand2tetris/components/stores/mirror.js";
import { progressStore } from "@nand2tetris/components/stores/progress.store.js";
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { AppContext, useAppContext } from "./App.context";
import { messages } from "./locales";
import { EbenenWurzel } from "./mobil/ebenen/ebenen_wurzel";
import { Geruest } from "./mobil/nav/geruest";
import { anwenden, startTheme } from "./mobil/theme/theme";
import "./mobil/theme/tokens.gen.css";
import { nachDemStart } from "./mobil/nav/vorladen";
import { PageContextProvider } from "./Page.context";
import { Celebration } from "./shell/celebration";
import { FilePicker } from "./shell/file_select";
import { usePico } from "./shell/pico_blatt";
import { SHEET_HOST } from "./shell/sheet_host";
import { Tooltip } from "./shell/Tooltip";
import "./pico/pico.scss";
import { updateVersion } from "./versions";

i18n.load(messages);
i18n.load("en-US", messages.en);
i18n.activate(navigator.language);

// Der Katalog der mobilen Grundbausteine: nur im Dev-Server und im Build des
// Katalog-Laufs (`vite build --mode katalog`), in keinem Web- oder iOS-Build.
const Katalog =
  import.meta.env.DEV || import.meta.env.MODE === "katalog"
    ? lazy(() => import("./mobil/katalog/seite"))
    : null;

// Erst nach dem Start geladen, samt React Router, und vorgeladen, sobald die App
// still steht: Der Weg in ein Werkzeug wartet dann nicht (R7, theme.md).
const ladeAltesWerkzeug = () => import("./shell/altes_werkzeug");
const AltesWerkzeug = lazy(ladeAltesWerkzeug);

/** Deckender Bildschirm in Papierfarbe: Fallback und Start, nie leer und nie Text (R7). */
function PapierSchirm() {
  return <div className="papierschirm" aria-busy="true" />;
}

type STATE = "none" | "initializing" | "initialized";

function App(props: { mirror?: MirrorFileSystemAdapter }) {
  if (
    Katalog &&
    window.location.pathname === `${import.meta.env.BASE_URL}katalog`
  ) {
    return (
      <Suspense fallback={<PapierSchirm />}>
        <Katalog />
      </Suspense>
    );
  }
  return (
    <EbenenWurzel>
      <SheetContext.Provider value={SHEET_HOST}>
        <Anwendung {...props} />
      </SheetContext.Provider>
    </EbenenWurzel>
  );
}

function Anwendung({ mirror }: { mirror?: MirrorFileSystemAdapter }) {
  const baseContext = useBaseContext(mirror);
  const appContext = useAppContext();
  const state = useRef<STATE>("none");
  const [initialized, setInitialized] = useState(false);
  // Die alten Dialoge brauchen Pico.
  usePico(appContext.filePicker.isOpen);

  const fs = baseContext.fs;

  useEffect(() => {
    if (state.current != "none") return;
    state.current = "initializing";
    Promise.resolve().then(async () => {
      await updateVersion(fs);
      // Das Gerüst braucht beim ersten Rendern das zuletzt geöffnete Kapitel.
      await progressStore(fs)
        .load()
        .catch((e) => console.error("Could not load progress", e));
      state.current = "initialized";
      setInitialized(true);
    });
  }, [fs, state]);

  useEffect(() => {
    if (!initialized) return;
    return nachDemStart(() => void ladeAltesWerkzeug());
  }, [initialized]);

  // Die gemerkte Sprache gilt vor der des Geräts; ohne Merker ist es Englisch.
  useEffect(() => {
    fs.readFile("/locale")
      .then((locale) => i18n.activate(locale))
      .catch(() => {
        i18n.activate("en");
        return fs.writeFile("/locale", "en");
      });
  }, [fs]);

  // theme.ts ist der einzige Schreiber von data-theme, data-kontrast und data-bewegung.
  // Vor dem ersten Bild: index.html setzt data-theme schon vorher, der Rest folgt hier.
  useLayoutEffect(() => startTheme(), []);
  useLayoutEffect(
    () => anwenden(document.documentElement, appContext.theme),
    [appContext.theme],
  );

  return (
    <I18nProvider i18n={i18n}>
      <BaseContext.Provider value={baseContext}>
        <AppContext.Provider value={appContext}>
          {initialized ? (
            <PageContextProvider>
              <FilePicker />
              <Geruest
                werkzeug={(id, sichtbar, oeffne) => (
                  <Suspense fallback={<PapierSchirm />}>
                    <AltesWerkzeug
                      id={id}
                      sichtbar={sichtbar}
                      onWerkzeug={oeffne}
                    />
                  </Suspense>
                )}
              />
              <Tooltip />
              <Celebration />
            </PageContextProvider>
          ) : (
            <PapierSchirm />
          )}
        </AppContext.Provider>
      </BaseContext.Provider>
    </I18nProvider>
  );
}

export default App;
