// Eine alte Werkzeugseite mit allem, was sie braucht: Pico, React Router, die
// Laufleiste und die Statuszeile. Sie steht in der Hülle WerkzeugBildschirm.
import { Trans } from "@lingui/react/macro";
import { Suspense, useContext, useEffect, useState } from "react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { ErrorBoundary, RenderError } from "../ErrorBoundary";
import { PageContext } from "../Page.context";
import URLs from "../urls";
import Footer from "./footer";
import { usePico } from "./pico_blatt";
import { DockContext } from "./segments";
import "../pico/flex.scss";
import "./mobile.scss";

/** Führt eine Seite zu einem anderen Werkzeug, öffnet das Gerüst dieses. */
function Weiterleitung({
  eigen,
  onWerkzeug,
}: {
  eigen: string;
  onWerkzeug: (id: string) => void;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (pathname === eigen) return;
    onWerkzeug(pathname.slice(1));
    navigate(eigen, { replace: true });
  }, [pathname, eigen, onWerkzeug, navigate]);
  return null;
}

export default function AltesWerkzeug({
  id,
  sichtbar,
  onWerkzeug,
}: {
  id: string;
  sichtbar: boolean;
  onWerkzeug: (id: string) => void;
}) {
  const { setTool } = useContext(PageContext);
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const url = Object.hasOwn(URLs, id) ? URLs[id] : undefined;
  usePico(sichtbar);
  // Der Titel in der Seite folgt dem Werkzeug, das oben liegt.
  useEffect(() => {
    if (sichtbar) setTool(url?.tool);
  }, [sichtbar, url, setTool]);

  return (
    <div className="altseite">
      <MemoryRouter initialEntries={[`/${id}`]}>
        <Weiterleitung eigen={`/${id}`} onWerkzeug={onWerkzeug} />
        <DockContext.Provider value={dock}>
          <div className="seite flex flex-1">
            <ErrorBoundary fallback={RenderError}>
              <Suspense
                fallback={
                  <div>
                    <Trans>Loading...</Trans>
                  </div>
                }
              >
                {url?.target}
              </Suspense>
            </ErrorBoundary>
          </div>
          <div className="dock" ref={setDock} />
          <Footer />
        </DockContext.Provider>
      </MemoryRouter>
    </div>
  );
}
