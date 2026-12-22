// Das Symbol eines eingebauten Chips für den Spickzettel: ein Baustein zwischen
// seinen Eingängen links und Ausgängen rechts, wie im Schaltplan gezeichnet. Nur
// Anschlüsse und Namen: Das Innere bleibt verborgen (Lernschutz).
import {
  type Flaeche,
  type Kachel,
  masse,
  pinHoehe,
  type Szene,
} from "./leitung";
import type { LeitungBild } from "./schaltbild";

export interface ChipPin {
  name: string;
  /** Zahl der Bits; ein Bus bleibt ohne Farbe im Bild. */
  breite: number;
  wert: number;
}

/**
 * Zeichnet einen Chip als einen Baustein, mittig auf der Fläche. Die Leitungen
 * am Ausgang liegen eine Stufe hinter denen am Eingang: Das Signal läuft von
 * links nach rechts durch.
 */
export function chipZeichnung(
  name: string,
  eingaenge: readonly ChipPin[],
  ausgaenge: readonly ChipPin[],
  flaeche: Flaeche,
  faktor = 1,
) {
  const kachel = (p: ChipPin): Kachel => ({
    schluessel: `:${p.name}`,
    text: String(p.wert),
    ...p,
  });
  const pin = (p: ChipPin) => ({
    schluessel: `chip:${p.name}`,
    text: p.name,
    belegt: true,
  });
  const leitung =
    (tiefe: 0 | 1) =>
    (p: ChipPin, i: number): LeitungBild => ({
      id: p.name,
      netz: tiefe * eingaenge.length + i,
      von: tiefe === 0 ? `:${p.name}` : `chip:${p.name}`,
      nach: tiefe === 0 ? `chip:${p.name}` : `:${p.name}`,
      wert: p.breite > 1 ? undefined : p.wert & 1 ? 1 : 0,
      bus: p.breite > 1,
      tiefe,
    });
  const teil = {
    id: "chip",
    name,
    ein: eingaenge.map(pin),
    aus: ausgaenge.map(pin),
  };
  const szene: Szene = {
    teile: [teil],
    ein: eingaenge.map(kachel),
    aus: ausgaenge.map(kachel),
    faktor,
  };
  const { breite } = masse(teil, faktor);
  return {
    szene,
    leitungen: [...eingaenge.map(leitung(0)), ...ausgaenge.map(leitung(1))],
    stand: {
      sicht: { zoom: 1, x: 0, y: 0 },
      lagen: {
        chip: {
          x: Math.round((flaeche.breite - breite) / 2),
          // Die Mitte der Pins steht auf der Mitte der Kacheln, nicht die des
          // Kastens: Ein einzelner Anschluss läuft gerade, mehrere spiegelgleich.
          // Sonst knickt eine Leitung um wenige Punkte.
          y: Math.round(flaeche.hoehe / 2 - pinHoehe(teil, 0, 1)),
        },
      },
      roll: { ein: 0, aus: 0 },
    },
  };
}
