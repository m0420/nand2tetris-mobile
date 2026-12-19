/**
 * Projekt 1 bis 12 mit Buchkapitel. Projekt n gehört zu Kapitel n.
 *
 * `title`: Projekttitel. Er bleibt `null`, weil weder die Vorlagen im Paket
 * `projects` noch eine README dort einen Titel nennen. Keine Titel erfinden.
 *
 * `units`: Einheiten-Titel. Leer, bis B3-O sie aus der Videoliste füllt.
 */
export interface ProjectUnits {
  project: number;
  chapter: number;
  title: string | null;
  units: readonly string[];
}

export const PROJECT_UNITS: readonly ProjectUnits[] = [
  { project: 1, chapter: 1, title: null, units: [] },
  { project: 2, chapter: 2, title: null, units: [] },
  { project: 3, chapter: 3, title: null, units: [] },
  { project: 4, chapter: 4, title: null, units: [] },
  { project: 5, chapter: 5, title: null, units: [] },
  { project: 6, chapter: 6, title: null, units: [] },
  { project: 7, chapter: 7, title: null, units: [] },
  { project: 8, chapter: 8, title: null, units: [] },
  { project: 9, chapter: 9, title: null, units: [] },
  { project: 10, chapter: 10, title: null, units: [] },
  { project: 11, chapter: 11, title: null, units: [] },
  { project: 12, chapter: 12, title: null, units: [] },
];
