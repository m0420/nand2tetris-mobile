/**
 * Learning progress: status per file, learning days and badges, saved as
 * `/progress.json` in the IDE's file system.
 */
import { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { Observable, ReplaySubject, Subject } from "rxjs";
import { BADGES, Badge } from "./progress.badges.js";

export const PROGRESS_PATH = "/progress.json";
const BROKEN_PROGRESS_PATH = "/progress.broken.json";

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
  /** The day each lesson was finished, keyed by its number, for example `1.1`. */
  lessons?: Record<string, Day>;
  /** The file opened last, and when (milliseconds since 1970). */
  last?: { project: string; file: string; at: number };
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
  /** Remembers the file the learner opened. It is no practice: no status, no streak. */
  opened: (project: string, file: string) => Promise<void>;
  /** Remembers a finished lesson. It is no practice: no streak, no badge. */
  lessonDone: (id: string) => Promise<void>;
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

/** The days from Monday to Sunday of the week containing `today`. */
export function thisWeek(progress: ProgressData, today: Day) {
  const monday = weekStart(today);
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i);
    return { day, practiced: Boolean(progress.days[day]) };
  });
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

  /** A change that is no practice: no test run, no day, no badge. */
  function remember(change: (progress: ProgressData) => void) {
    return enqueue(async () => {
      const progress = await read();
      change(progress);
      await fs.writeFile(PROGRESS_PATH, JSON.stringify(progress));
      data.next(progress);
    }).catch((e) => {
      console.error("Could not save progress", e);
    });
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
    opened: (project, file) => {
      const at = now().getTime();
      return remember((progress) => {
        progress.last = { project, file, at };
      });
    },
    lessonDone: (id) => {
      const day = localDay(now());
      return remember((progress) => {
        progress.lessons ??= {};
        progress.lessons[id] ??= day;
      });
    },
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
