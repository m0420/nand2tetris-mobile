// Keeps a copy of the user's files (everything below /projects, and the
// learning progress) in a second file system, because iOS may evict the
// WebView's localStorage.
import {
  FileSystem,
  RecordFileSystemAdapter,
  Stats,
} from "@davidsouther/jiffies/fs.ts";
import { PROGRESS_PATH } from "./progress.store.js";

// The mirror's `stat` should report when a file was last modified, in
// milliseconds since the epoch. Without it, a change the app has not mirrored
// yet wins over the mirrored file.
export type MirrorStats = Stats & { mtime?: number };

const ROOT = "/projects";
// web/src/versions.ts keeps the version of the project files here. Restored
// files without it would be migrated, and so overwritten, again.
const VERSION_KEY = "version";
const VERSION_FILE = `${ROOT}/.version`;
// Versions that lost against another one are kept here: outside of ROOT, so
// they are never restored, and not hidden, so the Files app shows them.
const CONFLICTS = "/konflikte";
// Copies made before the app replaces its files on purpose.
export const BACKUPS = "/sicherungen";
// Storage key prefix holding when a file changed that the mirror doesn't have yet.
const CHANGED = "mirror:";
const DEBOUNCE_MS = 500;

export async function listFiles(
  fs: Pick<FileSystem, "scandir">,
  dir: string,
): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await fs.scandir(dir)) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) files.push(...(await listFiles(fs, path)));
    else files.push(path);
  }
  return files;
}

/** The current time as a folder name. */
export function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

/**
 * The localStorage file system, with every change to the user's files copied to
 * `target`, and every new file below BACKUPS. Nothing
 * is ever removed from `target`, and a version that would be replaced without
 * having been part of the app's history is copied to CONFLICTS first. So a
 * wrong guess about which side is newer never loses work.
 */
export class MirrorFileSystemAdapter extends RecordFileSystemAdapter {
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  private queue: Promise<void> = Promise.resolve();
  // Files and folders whose mirrored content could not be read. They are not
  // written to, so that content survives.
  private blocked: string[] = [];
  private localAtStart = new Set<string>();
  // The content of each file in `target` as this adapter last read or wrote it.
  private seen = new Map<string, string>();
  private listener?: (message: string) => void;
  private lastError?: string;

  private constructor(
    private target: FileSystem,
    private storage: Record<string, string>,
  ) {
    super(storage);
  }

  /**
   * Brings storage and `target` in line, then returns the adapter. Await this
   * before anything reads or writes the files. It does not reject; problems are
   * reported to `onError`.
   *
   * `target.writeFile` must create missing parent folders.
   */
  static async open(
    target: FileSystem,
    storage: Record<string, string> = localStorage,
  ): Promise<MirrorFileSystemAdapter> {
    const mirror = new MirrorFileSystemAdapter(target, storage);
    await mirror.restore().catch((e) => {
      mirror.blocked.push(ROOT, PROGRESS_PATH);
      mirror.report("Could not read the file mirror", e);
    });
    return mirror;
  }

  /** Reports the latest problem, if any, and all later ones. */
  onError(listener: (message: string) => void): () => void {
    this.listener = listener;
    if (this.lastError) listener(this.lastError);
    return () => {
      this.listener = undefined;
    };
  }

  /** Writes pending changes now, without waiting for the debounce. */
  flush(): Promise<void> {
    for (const [path, timer] of this.timers) {
      clearTimeout(timer);
      this.enqueue(path);
    }
    return this.queue;
  }

  override async writeFile(path: string, contents: string): Promise<void> {
    // Saving unchanged content must not count as newer than the mirror.
    const unchanged = this.storage[path] === contents;
    await super.writeFile(path, contents);
    if (!unchanged) this.changed(path);
  }

  override async copyFile(from: string, to: string): Promise<void> {
    await super.copyFile(from, to);
    this.changed(to);
  }

  override async rm(path: string): Promise<void> {
    await super.rm(path);
    delete this.storage[CHANGED + path];
  }

  /**
   * Copies the app's files aside in `target`, before they are replaced on
   * purpose. Rejects if that fails.
   */
  async backup(): Promise<void> {
    const folder = `${BACKUPS}/${timestamp()}`;
    const paths = await listFiles(this, ROOT);
    if (this.storage[PROGRESS_PATH] !== undefined) paths.push(PROGRESS_PATH);
    for (const path of paths) {
      if (path.includes("/.")) continue;
      await this.target.writeFile(`${folder}${path}`, this.storage[path]);
    }
  }

  private async restore(): Promise<void> {
    const local = await listFiles(this, ROOT);
    this.localAtStart = new Set(local);
    // Fails if the folder exists, which is fine; reading it must not fail.
    await this.target.mkdir(ROOT).catch(() => undefined);
    const mirrored = new Set(await listFiles(this.target, ROOT));

    for (const path of new Set([...local, ...mirrored])) {
      // Hidden files are ours (the version) or the system's.
      if (path.includes("/.")) continue;
      await this.sync(path, mirrored.has(path));
    }

    const version = this.storage[VERSION_KEY];
    if (version !== undefined) {
      // It may have changed without a later change of a file.
      await this.target
        .writeFile(VERSION_FILE, version)
        .catch((e) => this.report("Could not mirror the version", e));
    } else if (mirrored.has(VERSION_FILE)) {
      this.storage[VERSION_KEY] = await this.target.readFile(VERSION_FILE);
    }

    // A restore into empty storage that is incomplete may be followed by the
    // app writing fresh project files. None of those may reach the mirror.
    if (this.blocked.length > 0 && local.length === 0) this.blocked.push(ROOT);

    const progress = await this.target.stat(PROGRESS_PATH).then(
      () => true,
      () => false,
    );
    const inStorage = this.storage[PROGRESS_PATH] !== undefined;
    if (inStorage) this.localAtStart.add(PROGRESS_PATH);
    if (inStorage || progress) await this.sync(PROGRESS_PATH, progress);

    // Backups the app ended before writing.
    for (const path of await listFiles(this, BACKUPS)) {
      if (this.storage[CHANGED + path] !== undefined) this.schedule(path);
    }
  }

  // Brings one file in line. A failure leaves both sides as they are.
  private async sync(path: string, isMirrored: boolean): Promise<void> {
    try {
      if (isMirrored) await this.reconcile(path);
      else this.schedule(path);
    } catch (e) {
      this.blocked.push(path);
      this.report(`Could not restore ${path}`, e);
    }
  }

  // The newer side wins. A file without a pending change is as it was last
  // mirrored, so a different mirrored file is the newer one. That is a guess:
  // the change may not have been recorded, and the clock may have been moved.
  private async reconcile(path: string): Promise<void> {
    const ours = this.storage[path];
    const theirs = await this.target.readFile(path);
    if (ours !== theirs) {
      const changedAt = this.storage[CHANGED + path];
      if (ours !== undefined && changedAt !== undefined) {
        const { mtime = 0 }: MirrorStats = await this.target.stat(path);
        // push() sets their version aside, as it has not been seen.
        if (mtime <= Number(changedAt)) return this.schedule(path);
      }
      if (ours !== undefined) await this.keep(path, ours);
      await super.writeFile(path, theirs);
    }
    this.seen.set(path, theirs);
    delete this.storage[CHANGED + path];
  }

  private async keep(path: string, content: string): Promise<void> {
    await this.target.writeFile(`${CONFLICTS}/${timestamp()}${path}`, content);
  }

  private isBlocked(path: string): boolean {
    return this.blocked.some((b) => path === b || path.startsWith(`${b}/`));
  }

  private changed(path: string): void {
    if (
      path !== PROGRESS_PATH &&
      !path.startsWith(`${ROOT}/`) &&
      !path.startsWith(`${BACKUPS}/`)
    ) {
      return;
    }
    // A file that could not be restored must not count as newer than its
    // mirrored copy.
    if (!this.isBlocked(path) || this.localAtStart.has(path)) {
      try {
        this.storage[CHANGED + path] = String(Date.now());
      } catch (e) {
        this.report(`Could not record the change to ${path}`, e);
        // Without the record, the next start would prefer the old mirrored
        // file. Don't leave time for the app to end before it is written.
        clearTimeout(this.timers.get(path));
        return this.enqueue(path);
      }
    }
    this.schedule(path);
  }

  private schedule(path: string): void {
    clearTimeout(this.timers.get(path));
    this.timers.set(
      path,
      setTimeout(() => this.enqueue(path), DEBOUNCE_MS),
    );
  }

  // One write at a time, so an older content never lands after a newer one.
  private enqueue(path: string): void {
    this.timers.delete(path);
    this.queue = this.queue
      .then(() => this.push(path))
      .catch((e) => this.report(`Could not mirror ${path}`, e));
  }

  private async push(path: string): Promise<void> {
    const content = this.storage[path];
    if (content === undefined || this.isBlocked(path)) return;
    // E.g. edited in the Files app while this app was in the background.
    const exists = await this.target.stat(path).then(
      () => true,
      () => false,
    );
    if (exists) {
      const theirs = await this.target.readFile(path);
      if (theirs !== content && theirs !== this.seen.get(path)) {
        await this.keep(path, theirs);
      }
    }
    await this.target.writeFile(path, content);
    this.seen.set(path, content);
    if (this.storage[path] === content) delete this.storage[CHANGED + path];
    // Changed during the write: keep it newer than what just landed.
    else this.storage[CHANGED + path] = String(Date.now());

    const version = this.storage[VERSION_KEY];
    if (version !== undefined) {
      await this.target.writeFile(VERSION_FILE, version);
    }
  }

  private report(what: string, cause: unknown): void {
    const reason = cause instanceof Error ? cause.message : String(cause);
    this.lastError = `${what}: ${reason}`;
    console.warn(this.lastError);
    this.listener?.(this.lastError);
  }
}
