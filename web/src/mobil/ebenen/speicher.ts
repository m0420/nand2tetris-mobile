/**
 * Die eine Instanz des Ebenen-Stapels. `nav/` fragt `ebenen.hatModal()` und
 * schließt mit `ebenen.sende({ art: "zurueck" })`, die Komponenten hören über
 * `useSyncExternalStore` zu.
 */
import {
  type EbenenAktion,
  ebenenReducer,
  type Grund,
  hatModal,
  LEER,
} from "./modell";

let zustand = LEER;
const hoerer = new Set<() => void>();
const besitzer = new Map<string, (grund: Grund) => void>();

const ids = () => [
  ...zustand.stapel.map((e) => e.id),
  ...(zustand.toast ? [zustand.toast.id] : []),
];

function grundVon(aktion: EbenenAktion): Grund {
  if (aktion.art === "schliessen") return aktion.grund;
  return aktion.art === "oeffnen" ? "ersetzt" : "zurueck";
}

export const ebenen = {
  zustand: () => zustand,
  hatModal: () => hatModal(zustand),
  abonniere(hoere: () => void): () => void {
    hoerer.add(hoere);
    return () => hoerer.delete(hoere);
  },
  /** Der Besitzer einer Ebene erfährt, wenn der Stapel sie schließt. */
  besitze(id: string, geschlossen: (grund: Grund) => void): () => void {
    besitzer.set(id, geschlossen);
    return () => {
      if (besitzer.get(id) === geschlossen) besitzer.delete(id);
    };
  },
  sende(aktion: EbenenAktion): void {
    const vorher = ids();
    const alt = zustand;
    zustand = ebenenReducer(zustand, aktion);
    if (zustand === alt) return;
    for (const hoere of hoerer) hoere();
    const nachher = new Set(ids());
    for (const id of vorher) {
      if (!nachher.has(id)) besitzer.get(id)?.(grundVon(aktion));
    }
  },
};
