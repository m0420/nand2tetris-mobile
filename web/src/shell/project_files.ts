// Packing the project files into a ZIP and placing imported files among them.

import type { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { listFiles } from "@nand2tetris/components/stores/mirror.js";
import { PROGRESS_PATH } from "@nand2tetris/components/stores/progress.store.js";
import { newZip } from "./zip";

const ROOT = "/projects";

/** What can be picked. A ZIP may hold all kinds of project files. */
export const IMPORT_ACCEPT = [".hdl", ".tst", ".asm", ".vm", ".jack", ".zip"];
const PROJECT_FILE = /\.(hdl|tst|cmp|out|asm|hack|vm|jack|txt|md)$/i;

// The name of the learning progress in a ZIP.
const PROGRESS_ENTRY = PROGRESS_PATH.slice(1);

// Projects 9 to 12 have no folder until the user adds a file.
const PROJECTS = Array.from({ length: 12 }, (_, i) => folder(i + 1));

function folder(project: number | string) {
  return `${ROOT}/${String(project).padStart(2, "0")}`;
}

export async function zipProjects(fs: FileSystem): Promise<Blob> {
  const zip = await newZip();
  for (const path of await listFiles(fs, ROOT)) {
    if (path.includes("/.")) continue;
    // Entries start with "projects/".
    zip.file(path.slice(1), await fs.readFile(path));
  }
  const progress = await fs.readFile(PROGRESS_PATH).catch(() => undefined);
  if (progress !== undefined) zip.file(PROGRESS_ENTRY, progress);
  return zip.generateAsync({ type: "blob" });
}

export interface ImportItem {
  /** The path below the project folder, or as much of it as is known. */
  name: string;
  content: string;
  /** Where the file goes. Missing if the user has to choose a folder. */
  target?: string;
  /** The folders to choose from. */
  folders?: string[];
}

export interface ImportPlan {
  items: ImportItem[];
  /** The project files there are now. */
  existing: Set<string>;
  /** Files that are not project files. */
  ignored: number;
}

async function readPicked(files: File[]) {
  const read: { segments: string[]; content: string }[] = [];
  let ignored = 0;
  for (const file of files) {
    if (!/\.zip$/i.test(file.name)) {
      if (!PROJECT_FILE.test(file.name)) ignored++;
      else read.push({ segments: [file.name], content: await file.text() });
      continue;
    }
    const zip = await (await newZip()).loadAsync(file);
    for (const entry of Object.values(zip.files)) {
      if (entry.dir) continue;
      const segments = entry.name.split("/").filter((s) => s !== "");
      // Hidden files, macOS resource forks, and paths leaving the folder.
      if (segments.some((s) => s.startsWith(".") || s === "__MACOSX")) {
        continue;
      }
      if (entry.name !== PROGRESS_ENTRY && !PROJECT_FILE.test(entry.name)) {
        ignored++;
        continue;
      }
      read.push({ segments, content: await entry.async("string") });
    }
  }
  return { read, ignored };
}

/**
 * Decides where each picked file goes. A path naming its project, such as
 * `projects/1/And.hdl` or `01/And.hdl`, is taken as it is. Otherwise the one
 * existing file of that name is replaced; without exactly one, the user picks.
 * Files that would not change anything are left out.
 */
export async function planImport(
  fs: FileSystem,
  files: File[],
): Promise<ImportPlan> {
  const existing = new Set(await listFiles(fs, ROOT));
  const { read, ignored } = await readPicked(files);
  const items: ImportItem[] = [];

  for (const { segments, content } of read) {
    if (segments.join("/") === PROGRESS_ENTRY) {
      // Only restored where there is none: an older copy must not take the
      // place of what has been learned since.
      const present = await fs.readFile(PROGRESS_PATH).then(
        () => true,
        () => false,
      );
      if (!present) {
        items.push({ name: PROGRESS_ENTRY, content, target: PROGRESS_PATH });
      }
      continue;
    }
    const projects = segments.indexOf("projects");
    const number =
      projects >= 0
        ? projects + 1
        : segments.findIndex((s) => /^\d{1,2}$/.test(s));
    let item: ImportItem;
    if (
      /^\d{1,2}$/.test(segments[number] ?? "") &&
      number < segments.length - 1
    ) {
      const name = segments.slice(number + 1).join("/");
      item = { name, content, target: `${folder(segments[number])}/${name}` };
    } else {
      const name = segments.join("/");
      const matches = [...existing].filter((path) => path.endsWith(`/${name}`));
      item =
        matches.length === 1
          ? { name, content, target: matches[0] }
          : {
              name,
              content,
              folders: matches.length
                ? matches.map((path) => path.slice(0, -name.length - 1))
                : PROJECTS,
            };
    }
    if (
      item.target &&
      existing.has(item.target) &&
      (await fs.readFile(item.target)) === content
    ) {
      continue;
    }
    items.push(item);
  }

  return { items, existing, ignored };
}

/** Writes the files. Returns the paths that could not be written. */
export async function writeImport(
  fs: FileSystem,
  files: { path: string; content: string }[],
): Promise<string[]> {
  const failed: string[] = [];
  for (const { path, content } of files) {
    try {
      const parts = path.split("/").slice(1, -1);
      for (let i = 1; i <= parts.length; i++) {
        // Fails if the folder exists, which is fine.
        await fs
          .mkdir(`/${parts.slice(0, i).join("/")}`)
          .catch(() => undefined);
      }
      await fs.writeFile(path, content);
    } catch (e) {
      // E.g. localStorage is full.
      console.warn(`Could not import ${path}`, e);
      failed.push(path);
    }
  }
  return failed;
}
