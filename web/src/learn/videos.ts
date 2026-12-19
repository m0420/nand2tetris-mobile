/** Ein Eintrag in `Videos/videos.json`. */
export interface VideoEntry {
  /** Dateiname im Ordner `Videos/`, genau so geschrieben. */
  file: string;
  /** Projektnummer 1 bis 12. */
  project: number;
  /** Einheit, frei benannt, z. B. „Unit 1.3 Boolean Functions Synthesis“. */
  unit: string;
}

export interface LinkResult {
  /** Zugeordnete Videos, in der Reihenfolge der übergebenen Dateinamen. */
  videos: VideoEntry[];
  /** Fehler in `videos.json`. Dateien ohne Eintrag stehen hier nicht. */
  issues: string[];
}

/**
 * Ordnet die Videodateien über `videos.json` den Einheiten zu.
 *
 * Liest keine Dateien: der Aufrufer gibt die Dateinamen des Ordners und den
 * Text von `videos.json` (oder `undefined`, wenn es die Datei nicht gibt).
 * Dateien ohne Eintrag werden übergangen, ohne Meldung. Einträge mit falscher
 * Form werden übergangen und in `issues` gemeldet.
 */
export function linkVideos(
  files: readonly string[],
  json: string | undefined,
): LinkResult {
  if (json === undefined) return { videos: [], issues: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { videos: [], issues: ["videos.json ist kein gültiges JSON"] };
  }

  const list =
    typeof parsed === "object" && parsed !== null && "videos" in parsed
      ? parsed.videos
      : undefined;
  if (!Array.isArray(list)) {
    return {
      videos: [],
      issues: ['videos.json braucht eine Liste unter dem Schlüssel "videos"'],
    };
  }

  const issues: string[] = [];
  const byFile = new Map<string, VideoEntry>();
  list.forEach((raw: unknown, index) => {
    const entry = asVideoEntry(raw);
    if (entry === undefined) {
      issues.push(
        `Eintrag ${index}: braucht file (Text), project (1 bis 12) und unit (Text)`,
      );
    } else if (byFile.has(entry.file)) {
      issues.push(`Eintrag ${index}: „${entry.file}“ steht schon in der Liste`);
    } else {
      byFile.set(entry.file, entry);
    }
  });

  const videos = files.flatMap((file) => {
    const entry = byFile.get(file);
    return entry === undefined ? [] : [entry];
  });
  return { videos, issues };
}

function asVideoEntry(raw: unknown): VideoEntry | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { file, project, unit } = raw as Record<string, unknown>;
  if (typeof file !== "string" || file === "") return undefined;
  if (typeof unit !== "string" || unit === "") return undefined;
  if (
    typeof project !== "number" ||
    !Number.isInteger(project) ||
    project < 1 ||
    project > 12
  ) {
    return undefined;
  }
  return { file, project, unit };
}
