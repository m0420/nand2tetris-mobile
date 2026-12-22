// Die Katalogseite (docs/architektur/qualitaet.md 5.1): jeder Grundbaustein in
// jedem Zustand aus seiner `*.zustaende.tsx`, nur im Dev-Server und
// im Build des Katalog-Laufs. Sie hängt neben der App am Body, damit weder
// ihre Einstellungen (Sprache, Theme) noch die Regeln für `#root` hineinwirken.
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { type ReactNode, useEffect, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { messages } from "../../locales";
import { setEnabled } from "../../shell/feedback";
import { EbenenWurzel } from "../ebenen/ebenen_wurzel";
import "../theme/tokens.gen.css";
import { pruefeSchrift } from "../theme/schrift";
import { dynamik } from "../theme/tokens.gen";
import { fehlerproben } from "./fehlerprobe";
import { aktiviereLang } from "./lang_locale";
import stile from "./seite.module.css";

export interface Variante {
  theme: "light" | "dark";
  /** Wurzelgröße in px. */
  schrift: number;
  locale: "en" | "lang";
  bewegung?: "aus";
}

declare global {
  interface Window {
    __katalog?: {
      zustaende(): string[];
      zeige(id: string, variante: Variante): void;
    };
  }
}

interface Modul {
  zustaende?: { id: string; darstellung: ReactNode }[];
}

const dateien = import.meta.glob<Modul>("../**/*.zustaende.tsx", {
  eager: true,
});

// Schlüssel: `ui/knopf/primaer`.
const zustaende = new Map<string, ReactNode>(
  Object.entries(dateien).flatMap(([pfad, modul]) => {
    if (!modul.zustaende) throw new Error(`${pfad}: kein Export "zustaende"`);
    const name = pfad.replace(/^\.\.\//, "").replace(/\.zustaende\.tsx$/, "");
    return modul.zustaende.map(
      (z) => [`${name}/${z.id}`, z.darstellung] as const,
    );
  }),
);

// Diese Bausteine reichen in der App bis an den Bildschirmrand.
const RANDLOS =
  /^(nav|bauplan|platine|ich|lektionen|werkbank\/werkbank|ui\/(bildschirm|bildschirm_fokus|bildschirm_stapel|navigationsleiste|tab_leiste|tastaturzeile))\//;

function stelleEin({ theme, schrift, locale, bewegung }: Variante) {
  const wurzel = document.documentElement;
  wurzel.dataset.theme = theme;
  // Wie in der App: die Einstellung und das Attribut, das ihr folgt (theme.ts).
  setEnabled("animations", bewegung !== "aus");
  if (bewegung) wurzel.dataset.bewegung = bewegung;
  else delete wurzel.dataset.bewegung;
  wurzel.style.fontSize = `${schrift}px`;
  pruefeSchrift(wurzel);
  if (locale === "lang") aktiviereLang(i18n, messages.en);
  else i18n.activate("en");
}

export default function Katalog() {
  const suche = new URLSearchParams(window.location.search);
  const [alle] = useState(() =>
    suche.has("fehlerprobe")
      ? new Map([...zustaende, ...fehlerproben])
      : zustaende,
  );
  const [stand, setStand] = useState({ id: suche.get("zustand"), lauf: 0 });
  const [halter] = useState(() => document.createElement("div"));

  useEffect(() => {
    document.body.append(halter);
    return () => halter.remove();
  }, [halter]);

  useEffect(() => {
    stelleEin({ theme: "light", schrift: dynamik.base, locale: "en" });
    let lauf = 0;
    window.__katalog = {
      zustaende: () => [...alle.keys()],
      // Sofort gerendert, und jedes Mal neu montiert: kein Rest vom Vorigen.
      zeige(id, variante) {
        if (!alle.has(id)) throw new Error(`Unbekannter Zustand: ${id}`);
        flushSync(() => setStand({ id: null, lauf: ++lauf }));
        stelleEin(variante);
        flushSync(() => setStand({ id, lauf: ++lauf }));
      },
    };
    return () => {
      delete window.__katalog;
    };
  }, [alle]);

  const { id, lauf } = stand;
  return createPortal(
    <I18nProvider i18n={i18n}>
      <EbenenWurzel>
        <div
          className={`${stile.buehne} ${id && RANDLOS.test(id) ? "" : stile.rand}`}
          data-buehne
          // Scrollt bei großer Schrift, wie ein Bildschirm.
          // biome-ignore lint/a11y/noNoninteractiveTabindex: siehe oben
          tabIndex={0}
        >
          {id ? (
            <div key={`${id}/${lauf}`}>{alle.get(id)}</div>
          ) : (
            <ul>
              {[...alle.keys()].map((schluessel) => (
                <li key={schluessel}>
                  <a href={`?zustand=${encodeURIComponent(schluessel)}`}>
                    {schluessel}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </EbenenWurzel>
    </I18nProvider>,
    halter,
  );
}
