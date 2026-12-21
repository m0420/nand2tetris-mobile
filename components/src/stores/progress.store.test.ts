import {
  FileSystem,
  ObjectFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import * as not from "@nand2tetris/projects/project_01/01_not.js";
import * as simpleAdd from "@nand2tetris/projects/project_07/11_simple_add.js";
import { produce } from "immer";
import { firstValueFrom } from "rxjs";
import { makeAsmStore } from "./asm.store.js";
import { makeChipStore } from "./chip.store.js";
import { makeCpuStore } from "./cpu.store.js";
import { BADGES, fileStatus, PROJECT_FILES } from "./progress.badges.js";
import {
  emptyProgress,
  lastWeek,
  makeProgressStore,
  PROGRESS_PATH,
  ProgressData,
  ProgressEvent,
  ProgressStore,
  progressStore,
  streak,
  thisWeek,
} from "./progress.store.js";
import { makeVmStore } from "./vm.store.js";

function testStore(files: Record<string, string> = {}) {
  const fs = new FileSystem(new ObjectFileSystemAdapter(files));
  const clock = { now: new Date(2026, 2, 2, 12) };
  const store = makeProgressStore(fs, () => clock.now);
  return { fs, clock, store, events: collect(store) };
}

function collect(store: ProgressStore) {
  const events: ProgressEvent[] = [];
  store.events.subscribe((event) => events.push(event));
  return events;
}

const green = { project: "01", file: "Not", passed: true };
const red = { ...green, passed: false };

describe("ProgressStore", () => {
  it("opened remembers the file without a status, a day or a badge", async () => {
    const { store, clock, events } = testStore();
    await store.testRun(red);
    const before = await store.load();
    const seen = events.length;

    clock.now = new Date(2026, 2, 3, 12);
    await store.opened("01", "Xor");
    const after = await store.load();

    expect(after).toEqual({
      ...before,
      last: { project: "01", file: "Xor", at: clock.now.getTime() },
    });
    expect(streak(after, store.today())).toEqual(streak(before, store.today()));
    expect(fileStatus(after, "01", "Xor")).toBe("open");
    expect(events).toHaveLength(seen);
  });

  it("opened survives a later test run", async () => {
    const { store } = testStore();
    await store.opened("01", "Xor");
    await store.testRun(green);
    expect((await store.load()).last?.file).toBe("Xor");
  });

  it("lessonDone writes the lesson and nothing else", async () => {
    const { fs, store, clock, events } = testStore();
    await store.testRun(green);
    const before = await store.load();
    const seen = events.length;

    clock.now = new Date(2026, 2, 3, 12);
    await store.lessonDone("1.1");
    // The first day counts.
    clock.now = new Date(2026, 2, 4, 12);
    await store.lessonDone("1.1");

    const saved = JSON.parse(await fs.readFile(PROGRESS_PATH));
    expect(saved).toEqual({ ...before, lessons: { "1.1": "2026-03-03" } });
    expect(await firstValueFrom(store.data)).toEqual(saved);
    expect(events).toHaveLength(seen);
  });

  it("loads progress from before lessons unchanged", async () => {
    const old: ProgressData = {
      files: { "01/Not": { passed: true, runs: 1, firstGreen: "2026-03-02" } },
      days: { "2026-03-02": 1 },
      badges: { first: "2026-03-02" },
    };
    const { fs, store } = testStore({ "progress.json": JSON.stringify(old) });

    expect(await store.load()).toEqual(old);
    expect(await fs.readFile(PROGRESS_PATH)).toBe(JSON.stringify(old));
  });

  it("moves a file from open to red to green", async () => {
    const { store } = testStore();
    expect(fileStatus(await store.load(), "01", "Not")).toBe("open");

    await store.testRun(red);
    expect(fileStatus(await store.load(), "01", "Not")).toBe("red");

    await store.testRun(green);
    const progress = await store.load();
    expect(fileStatus(progress, "01", "Not")).toBe("green");
    expect(progress.files["01/Not"].runs).toBe(2);
  });

  it("keeps the date of the first green through a later red", async () => {
    const { store, clock, events } = testStore();
    await store.testRun(green);
    clock.now = new Date(2026, 2, 3, 12);
    await store.testRun(red);
    await store.testRun(green);

    expect((await store.load()).files["01/Not"].firstGreen).toBe("2026-03-02");
    expect(events.filter(({ type }) => type === "firstGreen")).toHaveLength(1);
  });

  it("saves to and loads from /progress.json", async () => {
    const { fs, store } = testStore();
    await Promise.all([store.testRun(red), store.testRun(green)]);

    const saved = JSON.parse(await fs.readFile(PROGRESS_PATH));
    expect(saved.files["01/Not"]).toEqual({
      passed: true,
      runs: 2,
      firstGreen: "2026-03-02",
    });

    const reopened = makeProgressStore(fs);
    await reopened.load();
    expect(await firstValueFrom(reopened.data)).toEqual(saved);
  });

  it("keeps a copy of a file it cannot read", async () => {
    const { fs, store } = testStore({ "progress.json": "{ broken" });
    await store.testRun(green);

    expect(await fs.readFile("/progress.broken.json")).toBe("{ broken");
    expect(fileStatus(await store.load(), "01", "Not")).toBe("green");
  });

  it("counts a run without own work as practice only", async () => {
    const { store } = testStore();
    await store.testRun({ ...green, run: { own: false } });

    const progress = await store.load();
    expect(progress.days).toEqual({ "2026-03-02": 1 });
    expect(progress.files).toEqual({});
    expect(progress.badges).toEqual({});
  });
});

// 2026-03-02 is a Monday.
function daysOfMarch(...days: number[]): ProgressData {
  const progress = emptyProgress();
  for (const day of days) {
    progress.days[`2026-03-${`${day}`.padStart(2, "0")}`] = 1;
  }
  return progress;
}

describe("streak", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("Serie: five days in a row count five", () => {
    const progress = daysOfMarch(2, 3, 4, 5, 6);
    expect(streak(progress, "2026-03-06")).toEqual({ current: 5, best: 5 });
    // Today is not over yet.
    expect(streak(progress, "2026-03-07")).toEqual({ current: 5, best: 5 });
    expect(streak(emptyProgress(), "2026-03-07")).toEqual({
      current: 0,
      best: 0,
    });
  });

  it("Serie: one missed day per week is bridged", () => {
    // 4 is missed, and 8 (Sunday) belongs to the same week as 4.
    expect(streak(daysOfMarch(2, 3, 5, 6), "2026-03-06").current).toBe(4);
    // One gap in each of two weeks.
    expect(streak(daysOfMarch(6, 7, 9, 11, 12), "2026-03-12")).toEqual({
      current: 5,
      best: 5,
    });
  });

  it("Serie: two missed days in a week start over and keep the best", () => {
    const progress = daysOfMarch(2, 3, 4, 6, 8);
    expect(streak(progress, "2026-03-08")).toEqual({ current: 1, best: 4 });
    expect(streak(progress, "2026-03-20")).toEqual({ current: 0, best: 4 });
  });

  it("Serie: a change of time zone moves no day and counts none twice", async () => {
    const { store, clock } = testStore();
    const runAt = async (zone: string, instant: string) => {
      vi.stubEnv("TZ", zone);
      clock.now = new Date(instant);
      await store.testRun(green);
    };
    await runAt("Europe/Berlin", "2026-03-04T23:30:00+01:00");
    await runAt("Pacific/Auckland", "2026-03-05T00:30:00+01:00");
    await runAt("America/Los_Angeles", "2026-03-05T06:00:00+01:00");

    const progress = await store.load();
    expect(progress.days).toEqual({ "2026-03-04": 2, "2026-03-05": 1 });
    expect(streak(progress, store.today())).toEqual({ current: 2, best: 2 });
  });
});

describe("weekly numbers", () => {
  it("Woche: counts runs, new green files and learning days of last week", async () => {
    const { store, clock } = testStore();
    const runOn = async (day: number, run = green) => {
      clock.now = new Date(2026, 2, day, 12);
      await store.testRun(run);
    };
    await runOn(1, { ...green, file: "And" }); // the week before
    await runOn(2, red);
    await runOn(2);
    await runOn(8, { ...green, file: "Or" });
    await runOn(8, { ...green, file: "And" }); // green before this week
    await runOn(9, { ...green, file: "Xor" }); // this week

    expect(lastWeek(await store.load(), "2026-03-09")).toEqual({
      week: "2026-03-02",
      testRuns: 4,
      learningDays: 2,
      newGreenFiles: 2,
    });
  });

  it("Woche: the days of the current week from Monday, with practice", () => {
    const progress = {
      ...emptyProgress(),
      days: { "2026-03-08": 1, "2026-03-09": 2, "2026-03-15": 1 },
    };

    // A Wednesday.
    expect(thisWeek(progress, "2026-03-11")).toEqual([
      { day: "2026-03-09", practiced: true },
      { day: "2026-03-10", practiced: false },
      { day: "2026-03-11", practiced: false },
      { day: "2026-03-12", practiced: false },
      { day: "2026-03-13", practiced: false },
      { day: "2026-03-14", practiced: false },
      { day: "2026-03-15", practiced: true },
    ]);
  });

  it("Woche: a week without activity is all zeros", () => {
    expect(lastWeek(emptyProgress(), "2026-03-09")).toEqual({
      week: "2026-03-02",
      testRuns: 0,
      learningDays: 0,
      newGreenFiles: 0,
    });
  });
});

describe("badges", () => {
  it("Abzeichen: each milestone is awarded exactly once", async () => {
    const { store, clock, events } = testStore();
    const files = Object.entries({
      ...PROJECT_FILES,
      "10": ["Main"],
      "11": ["Main"],
    }).flatMap(([project, names]) =>
      names.map((file) => ({ project, file, passed: true })),
    );
    for (let day = 2; day <= 9; day++) {
      clock.now = new Date(2026, 2, day, 12);
      for (const file of files) {
        await store.testRun(file);
      }
    }

    const awarded = events.flatMap((event) =>
      event.type === "badge" ? [event.badge.id] : [],
    );
    expect(awarded.sort()).toEqual(BADGES.map(({ id }) => id).sort());
    const { badges } = await store.load();
    expect(badges["first-green"]).toBe("2026-03-02");
    expect(badges["streak-7"]).toBe("2026-03-08");
  });

  it("Abzeichen: a red run earns none", async () => {
    const { store } = testStore();
    await store.testRun(red);
    expect((await store.load()).badges).toEqual({});
  });
});

/**
 * Applies reducers as React does in StrictMode: twice from the same state.
 */
function connect<S>(
  made: {
    initialState: S;
    // biome-ignore lint/suspicious/noExplicitAny: covariants are hard
    reducers: Record<string, (state: any, payload?: any) => void>;
  },
  dispatch: { current: unknown },
) {
  let state = made.initialState;
  dispatch.current = ({
    action,
    payload,
  }: {
    action: string;
    payload?: unknown;
  }) => {
    const apply = () =>
      produce(state, (draft) => {
        made.reducers[action](draft, payload);
      });
    apply();
    state = apply();
  };
}

async function testRuns(fs: FileSystem, events: ProgressEvent[]) {
  await progressStore(fs).load();
  return events.filter(({ type }) => type === "testRun");
}

function sharedStore(files: Record<string, string>) {
  const fs = new FileSystem(new ObjectFileSystemAdapter(files));
  return { fs, events: collect(progressStore(fs)) };
}

async function finish(step: () => Promise<boolean>) {
  while (!(await step()));
}

describe("test runs reported by the tools", () => {
  it("chip: one event per complete run", async () => {
    const { fs, events } = sharedStore({
      "projects/01/Not.hdl": not.hdl,
      "projects/01/Not.tst": not.tst,
      "projects/01/Not.cmp": not.cmp,
    });
    const dispatch = { current: vi.fn() };
    const made = makeChipStore(fs, vi.fn(), {}, dispatch, false);
    connect(made, dispatch);
    const { actions } = made;
    await actions.loadChip("projects/01/Not.hdl", false);
    await actions.loadTest("Not", "projects/01");

    await finish(() => actions.stepTest());
    // A finished test reports done again on every further step.
    await actions.stepTest();
    expect(await testRuns(fs, events)).toEqual([
      { type: "testRun", project: "01", file: "Not", passed: false, own: true },
    ]);

    // A compare file that the unimplemented chip happens to match.
    await fs.writeFile(
      "projects/01/Not.cmp",
      not.cmp.replace("| 1 |", "| 0 |"),
    );
    actions.reset();
    await finish(() => actions.stepTest());
    expect((await testRuns(fs, events))[1]).toMatchObject({ passed: true });

    await actions.toggleBuiltin();
    actions.reset();
    await finish(() => actions.stepTest());
    expect((await testRuns(fs, events))[2]).toMatchObject({ own: false });
    expect(await testRuns(fs, events)).toHaveLength(3);
  });

  it("cpu: one event per complete run", async () => {
    const tst = `load Mult.asm, output-file Mult.out, compare-to Mult.cmp,
      output-list D%D2.6.2; ticktock; ticktock; output;`;
    const cmp = "|    D     |\n|       1  |\n";
    const { fs, events } = sharedStore({
      "projects/04/Mult/Mult.asm": "@1\nD=A",
      "projects/04/Mult/Mult.tst": tst,
      "projects/04/Mult/Mult.cmp": cmp,
    });
    const dispatch = { current: vi.fn() };
    const made = makeCpuStore(fs, vi.fn(), {}, dispatch);
    connect(made, dispatch);
    const { actions } = made;
    await actions.setPath("/projects/04/Mult/Mult.asm");
    // Let the load that `setPath` started finish, then compile as the page does.
    await actions.loadTest("Mult.tst");
    actions.compileTest(tst, cmp, "/projects/04/Mult/Mult.tst");

    await finish(() => actions.testStep());
    await actions.testStep();
    const [run, ...more] = await testRuns(fs, events);
    expect(more).toEqual([]);
    expect(run).toMatchObject({ project: "04", file: "Mult", own: true });

    actions.reset();
    await finish(() => actions.testStep());
    expect(await testRuns(fs, events)).toHaveLength(2);
  });

  it("vm: one event per complete run, supplied code is practice", async () => {
    const dir = "/projects/07/SimpleAdd";
    const { fs, events } = sharedStore({
      [`${dir.slice(1)}/SimpleAdd.vm`]: simpleAdd.vm,
      [`${dir.slice(1)}/SimpleAdd.cmp`]: simpleAdd.cmp,
    });
    const dispatch = { current: vi.fn() };
    const made = makeVmStore(fs, vi.fn(), {}, dispatch);
    connect(made, dispatch);
    const { actions } = made;
    actions.loadTest(`${dir}/SimpleAddVME.tst`, simpleAdd.vm_tst);

    await finish(() => actions.testStep());
    await actions.testStep();
    expect(await testRuns(fs, events)).toEqual([
      {
        type: "testRun",
        project: "07",
        file: "SimpleAdd",
        passed: true,
        own: false,
      },
    ]);
  });

  it("asm: one event per compared translation", async () => {
    const hack = "0000000000000001\n1110110000010000";
    const { fs, events } = sharedStore({ "projects/06/Add.asm": "@1\nD=A" });
    const dispatch = { current: vi.fn() };
    const made = makeAsmStore(fs, vi.fn(), dispatch, false);
    connect(made, dispatch);
    const { actions } = made;
    const loadCompare = (cmp: string) =>
      dispatch.current({
        action: "setCmp",
        payload: { cmp, name: "Add.hack" },
      });
    await actions.loadAsm("/projects/06/Add.asm");
    await new Promise(requestAnimationFrame);
    loadCompare("1111111111111111\n1110110000010000");

    actions.compare(); // nothing is translated yet
    expect(await testRuns(fs, events)).toEqual([]);

    await finish(() => actions.step());
    actions.compare();
    actions.compare();
    // The first line differs, so this is a failed run.
    expect(await testRuns(fs, events)).toEqual([
      { type: "testRun", project: "06", file: "Add", passed: false, own: true },
    ]);

    loadCompare(hack);
    actions.compare();
    expect((await testRuns(fs, events))[1]).toMatchObject({ passed: true });
  });
});
