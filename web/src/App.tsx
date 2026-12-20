import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import { SheetContext } from "@nand2tetris/components/sheet.js";
import {
  BaseContext,
  useBaseContext,
} from "@nand2tetris/components/stores/base.context.js";
import type { MirrorFileSystemAdapter } from "@nand2tetris/components/stores/mirror.js";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Route, BrowserRouter as Router, Routes } from "react-router-dom";
import { AppContext, useAppContext } from "./App.context";
import { ErrorBoundary, RenderError } from "./ErrorBoundary";
import { registerLanguages } from "./languages/loader";
import { messages } from "./locales";
import { EbenenWurzel } from "./mobil/ebenen/ebenen_wurzel";
import { anwenden, startTheme } from "./mobil/theme/theme";
import { PageContextProvider } from "./Page.context";
import { Redirect } from "./pages/redirect";
import { Celebration } from "./shell/celebration";
import { FilePicker } from "./shell/file_select";
import Footer from "./shell/footer";
import Header from "./shell/header";
import { DockContext } from "./shell/segments";
import { Settings } from "./shell/settings";
import { SHEET_HOST } from "./shell/sheet_host";
import { Tooltip } from "./shell/Tooltip";
import TabBar from "./shell/tabbar";
import urls from "./urls";
import "./pico/flex.scss";
import "./pico/pico.scss";
import "./shell/mobile.scss";
import { TrackingBanner } from "./tracking";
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

type STATE = "none" | "initializing" | "initialized";

function App(props: { mirror?: MirrorFileSystemAdapter }) {
  if (
    Katalog &&
    window.location.pathname === `${import.meta.env.BASE_URL}katalog`
  ) {
    return (
      <Suspense fallback={null}>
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
  const [dock, setDock] = useState<HTMLDivElement | null>(null);

  const fs = baseContext.fs;

  useEffect(() => {
    registerLanguages();
  }, []);

  useEffect(() => {
    if (state.current != "none") return;
    state.current = "initializing";
    Promise.resolve().then(async () => {
      await updateVersion(fs);
      state.current = "initialized";
      setInitialized(true);
    });
  }, [fs, state]);

  // theme.ts ist der einzige Schreiber von data-theme, data-kontrast und data-bewegung.
  useEffect(() => startTheme(), []);
  useEffect(
    () => anwenden(document.documentElement, appContext.theme),
    [appContext.theme],
  );

  return (
    <I18nProvider i18n={i18n}>
      <BaseContext.Provider value={baseContext}>
        <AppContext.Provider value={appContext}>
          {initialized ? (
            <PageContextProvider>
              <Settings />
              <FilePicker />
              <Router basename={import.meta.env.BASE_URL}>
                <DockContext.Provider value={dock}>
                  <Header />
                  <main className="flex flex-1">
                    <ErrorBoundary fallback={RenderError}>
                      <Suspense
                        fallback={
                          <div>
                            <Trans>Loading...</Trans>
                          </div>
                        }
                      >
                        <Routes>
                          <Route path="/" element={<Redirect />} />
                          {Object.values(urls).map(({ href, target }) => (
                            <Route key={href} path={href} element={target} />
                          ))}
                        </Routes>
                      </Suspense>
                    </ErrorBoundary>
                  </main>
                  <div className="dock" ref={setDock} />
                  <Footer />
                  <TrackingBanner />
                  <TabBar />
                </DockContext.Provider>
              </Router>
              <Tooltip />
              <Celebration />
            </PageContextProvider>
          ) : (
            <div>
              <Trans>Initializing...</Trans>
            </div>
          )}
        </AppContext.Provider>
      </BaseContext.Provider>
    </I18nProvider>
  );
}

export default App;
