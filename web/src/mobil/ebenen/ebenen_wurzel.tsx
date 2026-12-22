import {
  createContext,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { hatModal, oberstes } from "./modell";
import { ebenen } from "./speicher";

/** Die Schicht, in die Blätter, Modale und Toasts gerendert werden. */
export const SchichtContext = createContext<HTMLElement | null>(null);

const FOKUSSIERBAR =
  "a[href], button, input, select, textarea, [tabindex], [contenteditable]";

// Safari fokussiert beim Antippen keine Knöpfe, `document.activeElement` nennt
// den Auslöser also nicht. Ein Klick (auch von VoiceOver) tut es.
let zuletztGedrueckt: HTMLElement | null = null;
// Eine Menüzeile verschwindet mit ihrem Menü; dann zählt, was das Menü öffnete.
let dessenAusloeser: HTMLElement | null = null;

export function ausloeser(): HTMLElement | null {
  if (zuletztGedrueckt?.isConnected) return zuletztGedrueckt;
  if (dessenAusloeser?.isConnected) return dessenAusloeser;
  const aktiv = document.activeElement;
  return aktiv instanceof HTMLElement && aktiv !== document.body ? aktiv : null;
}

function merke({ target }: Event) {
  const element = target instanceof Element ? target : null;
  const id = element?.closest<HTMLElement>("[data-ebene]")?.dataset.ebene;
  zuletztGedrueckt = element?.closest<HTMLElement>(FOKUSSIERBAR) ?? null;
  dessenAusloeser =
    ebenen.zustand().stapel.find((e) => e.id === id)?.ausloeser ?? null;
}

function fokussiere(element: HTMLElement) {
  if (!element.matches(FOKUSSIERBAR)) element.tabIndex = -1;
  element.focus({ preventScroll: true });
}

/** Zurück an den Auslöser, sonst an die sichtbare Navigationsleiste. */
function gibFokusZurueck(element: HTMLElement | null) {
  const erreichbar = (e: Element) => e.isConnected && !e.closest("[inert]");
  const ziel =
    element && erreichbar(element)
      ? element
      : [
          ...document.querySelectorAll<HTMLElement>("header [data-leiste]"),
        ].find(erreichbar);
  if (ziel) fokussiere(ziel);
}

/**
 * Liegt einmal um die App. Sperrt bei offener Ebene alles neben der Schicht mit
 * `inert` und führt den Fokus hinein und wieder zurück.
 */
export function EbenenWurzel({ children }: { children: ReactNode }) {
  const [schicht] = useState(() => {
    const div = document.createElement("div");
    div.dataset.ebenen = "";
    return div;
  });
  const zustand = useSyncExternalStore(ebenen.abonniere, ebenen.zustand);
  const vorher = useRef(zustand);

  useLayoutEffect(() => {
    document.body.append(schicht);
    document.addEventListener("click", merke, true);
    return () => {
      document.removeEventListener("click", merke, true);
      schicht.remove();
    };
  }, [schicht]);

  const gesperrt = hatModal(zustand);
  useLayoutEffect(() => {
    if (!gesperrt) return;
    const geschwister = [...document.body.children].filter(
      (e) => e !== schicht && !e.hasAttribute("inert"),
    );
    for (const element of geschwister) element.setAttribute("inert", "");
    return () => {
      for (const element of geschwister) element.removeAttribute("inert");
    };
  }, [gesperrt, schicht]);

  // Nach dem Effekt oben, denn Gesperrtes nimmt keinen Fokus an.
  useLayoutEffect(() => {
    const alt = vorher.current;
    vorher.current = zustand;
    const oben = oberstes(zustand);
    if (oben && !alt.stapel.some((e) => e.id === oben.id)) {
      const ebene = schicht.querySelector(
        `[data-ebene="${CSS.escape(oben.id)}"]`,
      );
      const ziel =
        ebene?.querySelector<HTMLElement>("[data-autofokus]") ??
        ebene?.querySelector<HTMLElement>("[data-titel]");
      if (ziel) fokussiere(ziel);
      return;
    }
    // Der unterste geschlossene Eintrag weiß, woher alles kam.
    const weg = alt.stapel.find(
      (e) => !e.dauerhaft && !zustand.stapel.some((n) => n.id === e.id),
    );
    if (weg) gibFokusZurueck(weg.ausloeser);
  }, [zustand, schicht]);

  return (
    <SchichtContext.Provider value={schicht}>
      {children}
    </SchichtContext.Provider>
  );
}
