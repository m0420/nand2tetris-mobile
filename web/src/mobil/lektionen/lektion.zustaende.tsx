import { kapitel01 } from "./kapitel01";
import { ANFANG, LektionAnsicht, type Stand } from "./lektion";
import { EINHEITEN } from "./verzeichnis";

const nichts = () => undefined;

const einheit = (nummer: string, stand: Partial<Stand>, fertig = false) => (
  <LektionAnsicht
    einheit={EINHEITEN.find((e) => e.nummer === nummer) ?? EINHEITEN[0]}
    lektion={kapitel01[nummer]}
    stand={{ ...ANFANG, ...stand }}
    onStand={nichts}
    fertig={fertig}
    onFertig={nichts}
    onZurueck={nichts}
    onBauen={nichts}
  />
);

export const zustaende = [
  { id: "text", darstellung: einheit("1.1", {}) },
  { id: "schalter", darstellung: einheit("1.1", { seite: 1 }) },
  {
    id: "tabelle-leer",
    darstellung: einheit("1.1", { seite: 2 }),
  },
  {
    id: "tabelle-falsch",
    darstellung: einheit("1.1", { seite: 2, zellen: { 2: [1, 1, 0, 0] } }),
  },
  {
    id: "schalter-tabelle",
    darstellung: einheit("1.2", { seite: 1, eingaenge: { 1: [1, 0] } }),
  },
  { id: "code-schalter", darstellung: einheit("1.3", { seite: 1 }) },
  { id: "code-zeile", darstellung: einheit("1.3", { seite: 2 }) },
  { id: "code-draht", darstellung: einheit("1.3", { seite: 3 }) },
  { id: "frage", darstellung: einheit("1.1", { seite: 4 }) },
  {
    id: "frage-falsch",
    darstellung: einheit("1.3", { seite: 7, antworten: { 0: 0 } }),
  },
  {
    id: "frage-richtig",
    darstellung: einheit("1.3", { seite: 8, antworten: { 1: 1 } }),
  },
  { id: "zur-frage", darstellung: einheit("1.1", { seite: 3, rueckweg: 4 }) },
  { id: "fertig", darstellung: einheit("1.1", {}, true) },
  { id: "fertig-bauen", darstellung: einheit("1.3", {}, true) },
];
