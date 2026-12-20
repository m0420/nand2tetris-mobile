import { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { BACKUPS, timestamp } from "@nand2tetris/components/stores/mirror.js";
import { resetFiles, resetTests } from "@nand2tetris/projects/loader.js";

const VERSION_KEY = "version";
const CURRENT_VERSION = 13;

export function getVersion() {
  return Number(localStorage.getItem(VERSION_KEY) ?? "0");
}

export function setVersion(version: number) {
  localStorage.setItem(VERSION_KEY, version.toString());
}

// Loading and migrating files replaces them without asking. Whatever changes or
// disappears is copied to BACKUPS first; if that fails, the file stays.
function keepingReplaced(fs: FileSystem): FileSystem {
  const folder = `${BACKUPS}/${timestamp()}`;
  // Only the first copy of a file is the user's.
  const kept = new Set<string>();
  const keep = async (path: string, replacement?: string) => {
    if (kept.has(path)) return;
    const content = await fs.readFile(path).catch(() => undefined);
    if (content === undefined || content === replacement) return;
    await fs.writeFile(`${folder}${path}`, content);
    kept.add(path);
  };
  return new FileSystem({
    stat: (path) => fs.stat(path),
    scandir: (path) => fs.scandir(path),
    readdir: (path) => fs.readdir(path),
    mkdir: (path) => fs.mkdir(path),
    readFile: (path) => fs.readFile(path),
    async writeFile(path, contents) {
      await keep(path, contents);
      await fs.writeFile(path, contents);
    },
    async copyFile(from, to) {
      await keep(to);
      await fs.copyFile(from, to);
    },
    async rm(path) {
      await keep(path);
      await fs.rm(path);
    },
  });
}

let version: number | undefined = undefined;

export async function updateVersion(fs: FileSystem) {
  if (version !== undefined) return version == CURRENT_VERSION;
  version = getVersion();
  const files = keepingReplaced(fs);

  try {
    await fs.stat("/projects/01/Not.hdl");
    for (; version < CURRENT_VERSION; version++) {
      try {
        await versionUpdates[version](files);
      } catch (e) {
        console.warn(`Error loading files at version ${version}`, e);
      }
    }
  } catch (_e) {
    await resetFiles(files);
    // New files need no migration. Migrating them on the next start would
    // overwrite what the user has written by then.
    version = CURRENT_VERSION;
  }

  setVersion(version);
  return version == CURRENT_VERSION;
}

const versionUpdates: Record<number, (fs: FileSystem) => Promise<void>> = {
  0: async (fs: FileSystem) => {
    for (const suffix of ["hdl", "cmp", "tst"]) {
      try {
        await fs.writeFile(
          `/projects/01/Xor/Xor.${suffix}`,
          await fs.readFile(`/projects/01/XOr/XOr.${suffix}`),
        );
      } catch (_e) {
        // The XOr file was probably never loaded
      }
    }
  },
  1: async (fs: FileSystem) => {
    await resetFiles(fs, ["4"]);
  },
  2: async (fs: FileSystem) => {
    await resetTests(fs, ["1"]);
  },
  3: async (fs: FileSystem) => {
    await resetTests(fs);
  },
  4: async (fs: FileSystem) => {
    await resetFiles(fs, ["7", "8"]);
  },
  5: async (fs: FileSystem) => {
    await resetTests(fs, ["3", "5"]);
  },
  6: async (fs: FileSystem) => {
    await resetTests(fs, ["4"]);
  },
  7: async (fs: FileSystem) => {
    await resetTests(fs, ["1"]);
  },
  8: async (fs: FileSystem) => {
    await resetFiles(fs, ["6"]);
  },
  9: async (fs: FileSystem) => {
    await resetTests(fs, ["5"]);
  },
  10: async (fs: FileSystem) => {
    await resetTests(fs, ["5"]);
  },
  11: async (fs: FileSystem) => {
    await resetTests(fs, ["1"]);
  },
  12: async (fs: FileSystem) => {
    for (const suffix of ["hdl", "cmp", "tst"]) {
      try {
        await fs.rm(`/projects/01/Xor/Xor.${suffix}`);
      } catch (_e) {
        // The XOr file was probably never loaded
      }
    }
  },
  //   13: async (fs: FileSystem) => {
  //     await resetFiles(fs, ["0", "9", "10", "11", "12", "13"]);
  //   },
};
