// Kennfarben für kreuzende Netze: DSATUR auf dem Kreuzungsgraphen.

/**
 * Färbt die Knoten mit Kanten mit 1 bis `farben`. Reihenfolge: höchste
 * Sättigung, bei Gleichstand kleinster Index (Reihenfolge im Text), damit die
 * Farben stabil bleiben. Ist keine Farbe frei, hilft erst ein Kempe-Tausch.
 * `null`: kein Nachbar, oder auch danach keine Farbe frei.
 */
export function dsatur(
  anzahl: number,
  kanten: readonly (readonly [number, number])[],
  farben: number,
): (number | null)[] {
  const nachbarn = Array.from({ length: anzahl }, () => new Set<number>());
  for (const [a, b] of kanten) {
    nachbarn[a].add(b);
    nachbarn[b].add(a);
  }
  const ergebnis: (number | null)[] = Array(anzahl).fill(null);
  const satt = Array.from({ length: anzahl }, () => new Set<number>());
  const offen = new Set<number>();
  nachbarn.forEach((n, i) => {
    if (n.size > 0) offen.add(i);
  });
  while (offen.size > 0) {
    let wahl = -1;
    // Das Set behält die Einfügereihenfolge, also aufsteigende Indizes.
    for (const i of offen) {
      if (wahl < 0 || satt[i].size > satt[wahl].size) wahl = i;
    }
    offen.delete(wahl);
    let farbe = 1;
    while (satt[wahl].has(farbe)) farbe++;
    if (farbe > farben) {
      farbe = tausche(wahl, farben, nachbarn, ergebnis);
      if (farbe === 0) continue;
      // Nach dem Tausch stimmen die Sättigungen nicht mehr: neu zählen.
      satt.forEach((menge, i) => {
        menge.clear();
        for (const n of nachbarn[i]) {
          const c = ergebnis[n];
          if (c !== null) menge.add(c);
        }
      });
    }
    ergebnis[wahl] = farbe;
    for (const n of nachbarn[wahl]) satt[n].add(farbe);
  }
  return ergebnis;
}

/**
 * Kempe-Tausch: Macht für `knoten` eine Farbe frei, indem in einer Kette zweier
 * Farben beide vertauscht werden. Gibt die freie Farbe zurück, sonst 0.
 */
function tausche(
  knoten: number,
  farben: number,
  nachbarn: Set<number>[],
  ergebnis: (number | null)[],
): number {
  for (let a = 1; a <= farben; a++) {
    for (let b = 1; b <= farben; b++) {
      if (a === b) continue;
      // Kette aus den Nachbarn der Farbe a; trifft sie einen mit b, geht es nicht.
      const kette = new Set(
        [...nachbarn[knoten]].filter((n) => ergebnis[n] === a),
      );
      for (const i of kette) {
        const andere = ergebnis[i] === a ? b : a;
        for (const n of nachbarn[i]) {
          if (ergebnis[n] === andere) kette.add(n);
        }
      }
      if (
        [...nachbarn[knoten]].some((n) => ergebnis[n] === b && kette.has(n))
      ) {
        continue;
      }
      for (const i of kette) ergebnis[i] = ergebnis[i] === a ? b : a;
      return a;
    }
  }
  return 0;
}

/**
 * Färbt wie `dsatur`, behält aber die Farben von vorher (`alt`). Kreuzen sich
 * zwei gleich gefärbte Netze, gibt das neu geführte seine ab, nicht eines aus
 * `vorrang`. Wer danach ohne Farbe kreuzt, bekommt die kleinste freie.
 */
export function behalte(
  anzahl: number,
  kanten: readonly (readonly [number, number])[],
  farben: number,
  alt: ReadonlyMap<number, number>,
  vorrang: ReadonlySet<number>,
): (number | null)[] {
  const nachbarn = Array.from({ length: anzahl }, () => new Set<number>());
  for (const [a, b] of kanten) {
    nachbarn[a].add(b);
    nachbarn[b].add(a);
  }
  const ergebnis = nachbarn.map((n, i) =>
    n.size > 0 ? (alt.get(i) ?? null) : null,
  );
  for (const [a, b] of kanten) {
    if (ergebnis[a] === null || ergebnis[a] !== ergebnis[b]) continue;
    const weicht =
      vorrang.has(a) === vorrang.has(b)
        ? Math.max(a, b)
        : vorrang.has(a)
          ? b
          : a;
    ergebnis[weicht] = null;
  }
  nachbarn.forEach((n, i) => {
    if (n.size === 0 || ergebnis[i] !== null) return;
    const vergeben = new Set([...n].map((m) => ergebnis[m]));
    for (let farbe = 1; farbe <= farben; farbe++) {
      if (!vergeben.has(farbe)) {
        ergebnis[i] = farbe;
        return;
      }
    }
  });
  return ergebnis;
}
