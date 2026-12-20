/**
 * Learning progress: status per file, learning days and badges, saved as
 * `/progress.json` in the IDE's file system.
 */
import { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { CHIP_PROJECTS } from "@nand2tetris/projects/base.js";
import { Observable, ReplaySubject, Subject } from "rxjs";
import { BADGES, Badge, fileStatus, PROJECT_FILES } from "./progress.badges.js";

export const PROGRESS_PATH = "/progress.json";
const BROKEN_PROGRESS_PATH = "/progress.broken.json";
// The opened files are kept apart from the progress: opening a file must not
// create a progress file, which would win over a backup or mirrored copy.
export const RECENT_PATH = "/recent.json";

/** A calendar day in device time, `YYYY-MM-DD`. */
export type Day = string;

export interface FileProgress {
  /** Result of the latest complete test run. */
  passed: boolean;
  runs: number;
  firstGreen?: Day;
}

export interface ProgressData {
  /** Keyed by `<project>/<file>`, for example `01/Not`. */
  files: Record<string, FileProgress>;
  /** Number of test runs per day. Days keep their date across time zones. */
  days: Record<Day, number>;
  /** The day each badge was earned, keyed by badge id. */
  badges: Record<string, Day>;
}

/**
 * Identity of one test run. A store creates a new one whenever its test starts
 * over. `own: false` marks a run that did not exercise the learner's own work,
 * such as a builtin chip: it counts as practice, but changes no file status.
 */
export interface Run {
  own: boolean;
}

export interface TestRun {
  /** Two digit project number, or `""` when it is unknown. */
  project: string;
  file: string;
  passed: boolean;
  run?: Run;
}

export type ProgressEvent =
  | {
      type: "testRun";
      project: string;
      file: string;
      passed: boolean;
      own: boolean;
    }
  | { type: "firstGreen"; project: string; file: string }
  | { type: "badge"; badge: Badge };

export interface ProgressStore {
  /** The latest progress, after `load` and after every test run. */
  data: Observable<ProgressData>;
  /** What just happened, for feedback. Nothing is replayed. */
  events: Observable<ProgressEvent>;
  today: () => Day;
  load: () => Promise<ProgressData>;
  /** Records a complete test run. Repeats of the same `run` are ignored. */
  testRun: (result: TestRun) => Promise<void>;
  /** Notes that a tool opened the file. Files outside the course are ignored. */
  openFile: (path: string) => Promise<void>;
  /** Paths of the opened course files, the latest first. */
  recentFiles: () => Promise<string[]>;
}

export function emptyProgress(): ProgressData {
  return { files: {}, days: {}, badges: {} };
}

export function localDay(date: Date): Day {
  const pad = (n: number) => `${n}`.padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Calendar arithmetic in UTC, where every day has 24 hours.
function addDays(day: Day, count: number): Day {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** The Monday of the day's week. */
export function weekStart(day: Day): Day {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

/**
 * A streak counts the days with a test run. One missed day per calendar week is
 * bridged without counting; a second one starts over. Today is not missed yet.
 */
export function streak(
  progress: ProgressData,
  today: Day,
): { current: number; best: number } {
  let current = 0;
  let best = 0;
  let bridgedWeek = "";
  const active = Object.keys(progress.days).sort();
  const last = active[active.length - 1];
  const end = last > today ? last : today;
  for (let day = active[0]; day && day <= end; day = addDays(day, 1)) {
    if (progress.days[day]) {
      current += 1;
      best = Math.max(best, current);
    } else if (day < today && current > 0) {
      const week = weekStart(day);
      if (week === bridgedWeek) current = 0;
      bridgedWeek = week;
    }
  }
  return { current, best };
}

/** Numbers of the calendar week before the one containing `today`. */
export function lastWeek(progress: ProgressData, today: Day) {
  const end = weekStart(today);
  const week = addDays(end, -7);
  const inWeek = (day: Day) => day >= week && day < end;
  const days = Object.entries(progress.days).filter(([day]) => inWeek(day));
  return {
    /** Monday of that week. */
    week,
    testRuns: days.reduce((sum, [, runs]) => sum + runs, 0),
    learningDays: days.length,
    newGreenFiles: Object.values(progress.files).filter(
      ({ firstGreen }) => firstGreen !== undefined && inWeek(firstGreen),
    ).length,
  };
}

/** The two digit project number of a path such as `/projects/01/Not.hdl`. */
export function projectOfPath(path: string): string {
  const folder = path
    .split("/")
    .reverse()
    .find((part) => /^\d{1,2}$/.test(part));
  return folder?.padStart(2, "0") ?? "";
}

/** The name of a file without its folder and extension. */
export function baseName(path: string): string {
  return (path.split("/").pop() ?? "").replace(/(VME)?\.\w+$/, "");
}

export interface FileRef {
  project: string;
  file: string;
}

/** The course file at `path`, named as its progress is. */
export function trackedFile(path: string): FileRef | undefined {
  const project = projectOfPath(path);
  const name = baseName(path);
  // FillAutomatic.tst is the graded test of Fill.asm.
  const file = project === "04" && name === "Fill" ? "FillAutomatic" : name;
  return PROJECT_FILES[project]?.includes(file) ? { project, file } : undefined;
}

/**
 * What to work on next: the latest opened file that is not green. Without one,
 * the next untested chip after the latest opened chip, in course order.
 */
export function nextUp(
  progress: ProgressData,
  recent: string[],
): (FileRef & { path?: string }) | undefined {
  const status = ({ project, file }: FileRef) =>
    fileStatus(progress, project, file);
  const chips = Object.entries(CHIP_PROJECTS).flatMap(([project, files]) =>
    files.map((file) => ({ project, file })),
  );

  let last = -1;
  for (const path of recent) {
    const ref = trackedFile(path);
    if (!ref) continue;
    if (status(ref) !== "green") return { ...ref, path };
    if (last < 0) {
      last = chips.findIndex(
        (chip) => chip.project === ref.project && chip.file === ref.file,
      );
    }
  }

  return [...chips.slice(last + 1), ...chips.slice(0, last + 1)].find(
    (chip) => status(chip) === "open",
  );
}

export function makeProgressStore(
  fs: FileSystem,
  now: () => Date = () => new Date(),
): ProgressStore {
  const data = new ReplaySubject<ProgressData>(1);
  const events = new Subject<ProgressEvent>();
  const recorded = new WeakSet<Run>();
  let queue: Promise<unknown> = Promise.resolve();

  // One access at a time, so quick runs cannot overwrite each other.
  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = queue.then(task);
    queue = result.catch(() => undefined);
    return result;
  }

  async function read(): Promise<ProgressData> {
    const text = await fs.readFile(PROGRESS_PATH).catch(() => undefined);
    if (text === undefined) return emptyProgress();
    try {
      const progress = JSON.parse(text);
      if (progress?.files && progress.days && progress.badges) return progress;
    } catch (_e) {
      // Handled below.
    }
    // Keep what cannot be read before the next run overwrites it.
    await fs.writeFile(BROKEN_PROGRESS_PATH, text);
    return emptyProgress();
  }

  async function record(
    { project, file, passed }: TestRun,
    own: boolean,
    day: Day,
  ) {
    const progress = await read();
    progress.days[day] = (progress.days[day] ?? 0) + 1;

    let firstGreen = false;
    if (own && project && file) {
      const key = `${project}/${file}`;
      const entry = progress.files[key] ?? { passed, runs: 0 };
      entry.passed = passed;
      entry.runs += 1;
      if (passed && !entry.firstGreen) {
        entry.firstGreen = day;
        firstGreen = true;
      }
      progress.files[key] = entry;
    }

    const { best } = streak(progress, day);
    const badges = BADGES.filter(
      (badge) => !progress.badges[badge.id] && badge.earned(progress, best),
    );
    for (const badge of badges) {
      progress.badges[badge.id] = day;
    }

    await fs.writeFile(PROGRESS_PATH, JSON.stringify(progress));

    data.next(progress);
    events.next({ type: "testRun", project, file, passed, own });
    if (firstGreen) events.next({ type: "firstGreen", project, file });
    for (const badge of badges) {
      events.next({ type: "badge", badge });
    }
  }

  // Only a convenience, so whatever cannot be read starts over.
  async function readRecent(): Promise<string[]> {
    try {
      const recent = JSON.parse(await fs.readFile(RECENT_PATH));
      return Array.isArray(recent) ? recent : [];
    } catch (_e) {
      return [];
    }
  }

  async function remember(path: string, { project, file }: FileRef) {
    const recent = await readRecent();
    if (recent[0] === path) return;
    const others = recent.filter((other) => {
      const ref = trackedFile(other);
      return ref && (ref.project !== project || ref.file !== file);
    });
    await fs.writeFile(RECENT_PATH, JSON.stringify([path, ...others]));
  }

  return {
    data: data.asObservable(),
    events: events.asObservable(),
    today: () => localDay(now()),
    load: () =>
      enqueue(async () => {
        const progress = await read();
        data.next(progress);
        return progress;
      }),
    testRun: (result) => {
      if (result.run) {
        if (recorded.has(result.run)) return Promise.resolve();
        recorded.add(result.run);
      }
      // Both can change before the queued write runs.
      const own = result.run?.own ?? true;
      const day = localDay(now());
      // Stores report from reducers and cannot handle a failed write.
      return enqueue(() => record(result, own, day)).catch((e) => {
        console.error("Could not save progress", e);
      });
    },
    openFile: (path) => {
      const ref = trackedFile(path);
      if (!ref) return Promise.resolve();
      return enqueue(() => remember(path, ref)).catch((e) => {
        console.error("Could not note the opened file", e);
      });
    },
    recentFiles: () => enqueue(readRecent),
  };
}

const stores = new WeakMap<FileSystem, ProgressStore>();

/** The one progress store of a file system, shared by tools and pages. */
export function progressStore(fs: FileSystem): ProgressStore {
  let store = stores.get(fs);
  if (!store) {
    store = makeProgressStore(fs);
    stores.set(fs, store);
  }
  return store;
}
