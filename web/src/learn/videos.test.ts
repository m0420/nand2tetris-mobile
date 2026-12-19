import { describe, expect, it } from "vitest";
import { linkVideos } from "./videos";

const LIST = JSON.stringify({
  videos: [
    { file: "unit-1-3.mp4", project: 1, unit: "Unit 1.3" },
    { file: "unit-5-1.mp4", project: 5, unit: "Unit 5.1" },
  ],
});

describe("linkVideos", () => {
  it("ordnet nur Dateien mit Eintrag zu, in Reihenfolge der Dateiliste", () => {
    const result = linkVideos(
      ["unit-5-1.mp4", "notiz.txt", "unit-1-3.mp4"],
      LIST,
    );
    expect(result).toEqual({
      videos: [
        { file: "unit-5-1.mp4", project: 5, unit: "Unit 5.1" },
        { file: "unit-1-3.mp4", project: 1, unit: "Unit 1.3" },
      ],
      issues: [],
    });
  });

  it("ignoriert Dateien ohne Eintrag ohne Meldung", () => {
    const result = linkVideos(["unbekannt.mov"], LIST);
    expect(result.videos).toEqual([]);
    expect(result.issues).toEqual([]);
  });

  it("zeigt Einträge ohne Datei im Ordner nicht an und meldet sie nicht", () => {
    const result = linkVideos([], LIST);
    expect(result).toEqual({ videos: [], issues: [] });
  });

  it("ohne videos.json gibt es keine Zuordnung und keinen Fehler", () => {
    expect(linkVideos(["unit-1-3.mp4"], undefined)).toEqual({
      videos: [],
      issues: [],
    });
  });

  it("meldet ungültiges JSON", () => {
    const result = linkVideos(["unit-1-3.mp4"], "{ kaputt");
    expect(result.videos).toEqual([]);
    expect(result.issues).toHaveLength(1);
  });

  it("meldet falsche Einträge und behält die gültigen", () => {
    const json = JSON.stringify({
      videos: [
        { file: "a.mp4", project: 13, unit: "Unit 13.1" },
        { file: "b.mp4", project: 2, unit: "" },
        { file: "c.mp4", project: 2, unit: "Unit 2.1" },
      ],
    });
    const result = linkVideos(["a.mp4", "b.mp4", "c.mp4"], json);
    expect(result.videos).toEqual([
      { file: "c.mp4", project: 2, unit: "Unit 2.1" },
    ]);
    expect(result.issues).toHaveLength(2);
  });

  it("nimmt bei doppeltem Dateinamen den ersten Eintrag", () => {
    const json = JSON.stringify({
      videos: [
        { file: "a.mp4", project: 1, unit: "Unit 1.1" },
        { file: "a.mp4", project: 2, unit: "Unit 2.1" },
      ],
    });
    const result = linkVideos(["a.mp4"], json);
    expect(result.videos).toEqual([
      { file: "a.mp4", project: 1, unit: "Unit 1.1" },
    ]);
    expect(result.issues).toHaveLength(1);
  });

  it("meldet ein Dokument ohne Liste unter videos", () => {
    const result = linkVideos(["a.mp4"], JSON.stringify([]));
    expect(result.videos).toEqual([]);
    expect(result.issues).toHaveLength(1);
  });
});
