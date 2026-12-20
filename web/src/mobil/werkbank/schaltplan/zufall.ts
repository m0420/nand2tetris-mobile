// Zufällige Netzlisten mit Seed, nur für die Tests der Leitungsführung. Die
// Bausteine heißen P0, P1 …; keine Verdrahtung eines Kurs-Chips.
import type { Anschluss, Baustein, Netz, Netzliste, Pin } from "./netzliste";

/** Zufallszahlen in [0, 1) aus einem Seed (mulberry32). */
export function wuerfel(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MAX_FANOUT = 8;

export interface ZufallsOptionen {
  /** Netze, die sich in Schichten ohne Kreuzung zeichnen lassen. */
  planar?: boolean;
  /** Feste Zahl der Bausteine (sonst 1 bis 64). */
  bausteine?: number;
}

export function zufallsNetzliste(
  seed: number,
  { planar = false, bausteine }: ZufallsOptionen = {},
): Netzliste {
  const rnd = wuerfel(seed);
  const bis = (n: number) => Math.floor(rnd() * n);
  const zahl = bausteine ?? 1 + bis(64);
  return planar ? planareNetze(bis, zahl) : beliebigeNetze(rnd, bis, zahl);
}

const pin = (name: string, breite = 1): Pin => ({ name, breite });

function mische<T>(liste: T[], bis: (n: number) => number): T[] {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = bis(i + 1);
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

const eingangsName = (i: number) =>
  i < 26 ? String.fromCharCode(97 + i) : `e${i}`;

function beliebigeNetze(
  rnd: () => number,
  bis: (n: number) => number,
  zahl: number,
): Netzliste {
  const eingaenge = Array.from({ length: 1 + bis(8) }, (_, i) =>
    pin(eingangsName(i), rnd() < 0.2 ? 16 : 1),
  );
  const teile: Baustein[] = Array.from({ length: zahl }, (_, i) => {
    const ein = 1 + bis(rnd() < 0.1 ? 6 : 3);
    const aus = rnd() < 0.15 ? 2 : 1;
    return {
      id: `p${i}`,
      name: `P${i}`,
      eingaenge: Array.from({ length: ein }, (_, j) => pin(`i${j}`)),
      ausgaenge: Array.from({ length: aus }, (_, j) => pin(`o${j}`)),
      getaktet: rnd() < 0.15,
    };
  });

  interface Quelle {
    anschluss: Anschluss;
    name: string;
    teil: number;
    senken: Anschluss[];
  }
  const quellen: Quelle[] = eingaenge.map((p, i) => ({
    anschluss: { baustein: null, pin: i },
    name: p.name,
    teil: -1,
    senken: [],
  }));
  let draht = 0;
  teile.forEach((t, i) => {
    t.ausgaenge.forEach((_, j) => {
      draht++;
      quellen.push({
        anschluss: { baustein: t.id, pin: j },
        // Meist kurze Namen wie im HDL, selten lange.
        name: rnd() < 0.05 ? `summe${draht}` : `w${draht}`,
        teil: i,
        senken: [],
      });
    });
  });

  const konstanten: Anschluss[][] = [[], []];
  const waehle = (erlaubt: (q: Quelle) => boolean): Quelle | undefined => {
    const moeglich = quellen.filter(
      (q) => q.senken.length < MAX_FANOUT && erlaubt(q),
    );
    if (moeglich.length === 0) return undefined;
    // Vorzug für schon benutzte und für nahe Quellen.
    const nah = moeglich.slice(-12);
    return rnd() < 0.6 ? nah[bis(nah.length)] : moeglich[bis(moeglich.length)];
  };
  teile.forEach((t, i) => {
    t.eingaenge.forEach((p, j) => {
      const senke = { baustein: t.id, pin: j };
      const wurf = rnd();
      if (wurf < 0.05) {
        konstanten[bis(2)].push(senke);
        return;
      }
      // Rückkopplung nur aus getakteten Teilen: keine kombinatorische Schleife.
      const quelle =
        (wurf < 0.13
          ? waehle((q) => q.teil >= i && teile[q.teil].getaktet)
          : undefined) ?? waehle((q) => q.teil < i);
      if (!quelle) {
        konstanten[0].push(senke);
        return;
      }
      quelle.senken.push(senke);
      if (rnd() < 0.1) p.teil = rnd() < 0.5 ? "[0..7]" : `[${bis(16)}]`;
    });
  });
  const ausgaenge = Array.from({ length: 1 + bis(4) }, (_, i) =>
    pin(i === 0 ? "out" : `out${i}`),
  );
  ausgaenge.forEach((_, i) => {
    waehle((q) => q.teil >= 0)?.senken.push({ baustein: null, pin: i });
  });

  const netze: Netz[] = quellen
    .filter((q) => q.senken.length > 0)
    .map((q) => ({ name: q.name, treiber: q.anschluss, senken: q.senken }));
  konstanten.forEach((senken, wert) => {
    if (senken.length === 0) return;
    netze.push({
      name: wert ? "true" : "false",
      treiber: null,
      senken,
      konstante: wert as 0 | 1,
    });
  });
  return { eingaenge, ausgaenge, bausteine: mische(teile, bis), netze };
}

/**
 * Schicht für Schicht: Die Pins einer Schicht greifen in ihrer Reihenfolge auf
 * die Ausgänge der Schicht davor zu (monoton, jeder Ausgang belegt). So gibt es
 * eine Zeichnung ohne Kreuzung.
 */
function planareNetze(bis: (n: number) => number, zahl: number): Netzliste {
  const teile: Baustein[] = [];
  const netze: Netz[] = [];
  const eingaenge = Array.from({ length: 1 + bis(4) }, (_, i) =>
    pin(eingangsName(i)),
  );
  let quellen: { anschluss: Anschluss; name: string }[] = eingaenge.map(
    (p, i) => ({ anschluss: { baustein: null, pin: i }, name: p.name }),
  );
  while (teile.length < zahl) {
    const rest = zahl - teile.length;
    const mindestens = Math.ceil(quellen.length / 4);
    const anzahl = Math.min(rest, Math.max(mindestens, 1 + bis(6)));
    const pins = Array.from({ length: anzahl }, () => 1 + bis(3));
    let summe = pins.reduce((a, b) => a + b, 0);
    for (let i = 0; summe < quellen.length && i < 4 * anzahl; i++) {
      if (pins[i % anzahl] < 4) {
        pins[i % anzahl]++;
        summe++;
      }
    }
    // Höchstens MAX_FANOUT Pins je Ausgang.
    for (let i = 0; summe > MAX_FANOUT * quellen.length; i++) {
      if (pins[i % anzahl] > 1) {
        pins[i % anzahl]--;
        summe--;
      }
    }
    // Zu wenige Pins für alle Ausgänge: die unteren bleiben ungenutzt.
    const genutzt = quellen.slice(0, summe);
    const faecher = genutzt.map(() => 1);
    for (let frei = summe - genutzt.length; frei > 0; ) {
      const i = bis(faecher.length);
      if (faecher[i] >= MAX_FANOUT) continue;
      faecher[i]++;
      frei--;
    }
    const senken: Anschluss[] = [];
    const neue: typeof quellen = [];
    for (const n of pins) {
      const i = teile.length;
      teile.push({
        id: `p${i}`,
        name: `P${i}`,
        eingaenge: Array.from({ length: n }, (_, j) => pin(`i${j}`)),
        ausgaenge: [pin("o")],
        getaktet: false,
      });
      for (let j = 0; j < n; j++) senken.push({ baustein: `p${i}`, pin: j });
      neue.push({
        anschluss: { baustein: `p${i}`, pin: 0 },
        name: `w${i}`,
      });
    }
    let ab = 0;
    genutzt.forEach((q, i) => {
      netze.push({
        name: q.name,
        treiber: q.anschluss,
        senken: senken.slice(ab, ab + faecher[i]),
      });
      ab += faecher[i];
    });
    quellen = neue;
  }
  const ausgaenge = quellen.map((_, i) => pin(i === 0 ? "out" : `out${i}`));
  quellen.forEach((q, i) => {
    netze.push({
      name: q.name,
      treiber: q.anschluss,
      senken: [{ baustein: null, pin: i }],
    });
  });
  return { eingaenge, ausgaenge, bausteine: mische(teile, bis), netze };
}
