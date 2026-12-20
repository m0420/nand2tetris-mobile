// Eingabe der Leitungsführung (Aufgabe H1): was im eigenen HDL steht, als
// Netze mit einem Treiber und seinen Senken. K4 baut sie aus dem HDL-Modell.

export interface Pin {
  name: string;
  breite: number;
  /** Busteil am Pin, z. B. "[0..7]"; wird als Marke gezeichnet. */
  teil?: string;
}

/**
 * Ein Baustein mit Eingängen links und Ausgängen rechts. Jede Zeile gehört zu
 * höchstens einem Netz: Wird ein Pin mehrfach verbunden (`a[0..7]=x,
 * a[8..15]=y`), steht er hier als eine Zeile je Verbindung mit eigenem `teil`.
 */
export interface Baustein {
  /** Schlüssel der gespeicherten Lage; bleibt bei Textänderungen gleich. */
  id: string;
  name: string;
  eingaenge: Pin[];
  ausgaenge: Pin[];
  /** Wertet erst nach dem Takt aus; Schleifen dürfen hierüber führen. */
  getaktet: boolean;
}

/** `baustein: null` ist der Chip-Rahmen: Treiber = Eingang, Senke = Ausgang. */
export interface Anschluss {
  baustein: string | null;
  /** Index in `eingaenge` (Senke) bzw. `ausgaenge` (Treiber). */
  pin: number;
}

export interface Netz {
  /** Name aus dem HDL; bei Konstanten "true" oder "false". */
  name: string;
  treiber: Anschluss | null;
  senken: Anschluss[];
  konstante?: 0 | 1;
}

export interface Netzliste {
  eingaenge: Pin[];
  ausgaenge: Pin[];
  bausteine: Baustein[];
  netze: Netz[];
}

export interface Punkt {
  x: number;
  y: number;
}

/** Gespeicherte Lage (linke obere Ecke) je `Baustein.id`. */
export type Lagen = Record<string, Punkt>;

/**
 * Gibt es eine Schleife, die über keinen getakteten Baustein führt? Kanten aus
 * getakteten Bausteinen zählen nicht, weil sie die Schleife auftrennen.
 */
export function kombinatorischeSchleife(netzliste: Netzliste): boolean {
  const nach = new Map<string, string[]>();
  const getaktet = new Set(
    netzliste.bausteine.filter((b) => b.getaktet).map((b) => b.id),
  );
  for (const netz of netzliste.netze) {
    const von = netz.treiber?.baustein;
    if (!von || getaktet.has(von)) continue;
    for (const senke of netz.senken) {
      if (senke.baustein === null) continue;
      const ziele = nach.get(von) ?? [];
      ziele.push(senke.baustein);
      nach.set(von, ziele);
    }
  }
  // 1 = auf dem Pfad, 2 = fertig
  const zustand = new Map<string, number>();
  const besuche = (id: string): boolean => {
    const stand = zustand.get(id);
    if (stand !== undefined) return stand === 1;
    zustand.set(id, 1);
    const schleife = (nach.get(id) ?? []).some(besuche);
    zustand.set(id, 2);
    return schleife;
  };
  return netzliste.bausteine.some((b) => besuche(b.id));
}
