import { assertExists } from "@davidsouther/jiffies/assert.ts";
import { display } from "@davidsouther/jiffies/display.ts";
import { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { Err, isErr, Ok, type Result } from "@davidsouther/jiffies/result.ts";
import {
  BUILTIN_CHIP_PROJECTS,
  CHIP_PROJECTS,
  sortChips,
} from "@nand2tetris/projects/base.js";
import { parse as parseChip } from "@nand2tetris/simulator/chip/builder.js";
import { getBuiltinChip } from "@nand2tetris/simulator/chip/builtins/index.js";
import {
  Chip,
  Low,
  Pin,
  Chip as SimChip,
} from "@nand2tetris/simulator/chip/chip.js";
import { Clock } from "@nand2tetris/simulator/chip/clock.js";
import {
  CompilationError,
  Span,
} from "@nand2tetris/simulator/languages/base.js";
import { TST } from "@nand2tetris/simulator/languages/tst.js";
import { ChipTest } from "@nand2tetris/simulator/test/chiptst.js";
import type { Breakpoint } from "@nand2tetris/simulator/test/tst.js";
import { Action } from "@nand2tetris/simulator/types.js";
import { Dispatch, MutableRefObject, useContext, useMemo, useRef } from "react";
import { compare } from "../compare.js";
import { sortFiles } from "../file_utils.js";
import { ImmPin, reducePins } from "../pinout.js";
import { useImmerReducer } from "../react.js";
import { RunSpeed } from "../runbar.js";
import { BaseContext, StatusSeverity } from "./base.context.js";
import { progressStore, projectOfPath, Run } from "./progress.store.js";

export const NO_SCREEN = "noScreen";

export const PROJECT_NAMES = [
  ["01", `Project 1`],
  ["02", `Project 2`],
  ["03", `Project 3`],
  ["05", `Project 5`],
];

const TEST_NAMES: Record<string, string[]> = {
  CPU: ["CPU", "CPU-external"],
  Computer: ["ComputerAdd", "ComputerMax", "ComputerRect"],
};

/** The test scripts of a chip, the first one is the default. */
export const testsOf = (chipName: string): string[] =>
  TEST_NAMES[chipName] ?? [chipName];

export function isBuiltinOnly(
  project: keyof typeof CHIP_PROJECTS,
  chipName: string,
) {
  return BUILTIN_CHIP_PROJECTS[project].includes(chipName);
}

export function convertToBuiltin(name: string, hdl: string) {
  return hdl.replace(/PARTS:[\s\S]*?(?=CLOCKED|\})/, `\n\tBUILTIN ${name};\n`);
}

export interface ChipPageState {
  title?: string;
  files: Files;
  sim: ChipSim;
  controls: ControlsState;
  config: ChipPageConfig;
  dir?: string;
}

export interface ChipPageConfig {
  speed: RunSpeed;
}

export interface ChipSim {
  clocked: boolean;
  inPins: ImmPin[];
  outPins: ImmPin[];
  internalPins: ImmPin[];
  chip: [Chip];
  pending: boolean;
  invalid: boolean;
}

export interface Files {
  hdl: string;
  cmp: string;
  tst: string;
  out: string;
}

export interface ControlsState {
  projects: string[];
  project: string;
  chips: string[];
  chipName: string;
  tests: string[];
  testName: string;
  usingBuiltin: boolean;
  runningTest: boolean;
  span?: Span;
  error?: CompilationError;
  visualizationParameters: Set<string>;
}

/** Where a test run stands after some script steps. */
export interface TestStep {
  /** Line of the script that runs next. */
  line: number;
  /** Output rows written so far, without the header. */
  rows: number;
  /** Text of the script's last `echo`. */
  echo: string;
  /** Script steps so far; steps that change nothing else are merged. */
  count: number;
  halt?: Breakpoint;
}

export interface TestRun {
  cmp: string;
  out: string;
  run: Run;
  steps: TestStep[];
}

export interface TestRunOptions {
  breakpoints?: readonly Breakpoint[];
  /** Called now and then while a long script is still running. */
  progress?: (so_far: TestRun) => void;
  /**
   * Gets the chip the script drives while it runs, and `undefined` when it is
   * over: a script that waits for a key needs the keyboard of that chip.
   */
  onChip?: (chip: SimChip | undefined) => void;
}

/** After so many script steps a running test lets the page breathe. */
const YIELD_AFTER = 1000;

export interface HDLFile {
  name: string;
  content: string;
}

function reduceChip(chip: SimChip, pending = false, invalid = false): ChipSim {
  return {
    clocked: chip.clocked,
    inPins: reducePins(chip.ins),
    outPins: reducePins(chip.outs),
    internalPins: reducePins(chip.pins),
    chip: [chip],
    pending,
    invalid,
  };
}

const clock = Clock.get();

export type ChipStoreDispatch = Dispatch<{
  action: keyof ReturnType<typeof makeChipStore>["reducers"];
  payload?: unknown;
}>;

export function makeChipStore(
  fs: FileSystem,
  setStatus: Action<string | { message: string; severity?: StatusSeverity }>,
  storage: Record<string, string>,
  dispatch: MutableRefObject<ChipStoreDispatch>,
  upgraded: boolean,
) {
  let _chipName = "";
  let _dir = "";
  let chip = new Low();
  let backupHdl = "";
  let tests: string[] = [];
  let test = new ChipTest();
  let usingBuiltin = false;
  let invalid = false;
  let run: Run = { own: true };
  // The text `chip` was built from, and the running test, one at a time.
  let chipHdl = "";
  let testAbort = new AbortController();
  let testQueue: Promise<unknown> = Promise.resolve();

  /** A second chip like the one shown, for a test to drive. */
  async function copyOfChip(): Promise<SimChip> {
    const copy: Result<SimChip, { message: string }> = usingBuiltin
      ? await getBuiltinChip(_chipName)
      : await parseChip(chipHdl, _dir, _chipName, fs);
    if (isErr(copy)) throw new Error(Err(copy).message);
    return Ok(copy);
  }

  async function runScript(
    file: string,
    signal: AbortSignal,
    { breakpoints = [], progress, onChip }: TestRunOptions,
  ): Promise<TestRun> {
    const tst = TST.parse(file);
    if (isErr(tst)) {
      throw new Error(`Failed to parse test ${Err(tst).message}`);
    }
    let compareFile: Promise<string> = Promise.resolve("");
    let echo = "";
    // A script waiting in a loop (for a key, say) reaches no stop, so its
    // `echo` is passed on as soon as it is said.
    let sayEcho: (() => void) | undefined;
    const created = ChipTest.from(Ok(tst), {
      dir: _dir,
      setStatus: (message) => {
        echo = message;
        sayEcho?.();
      },
      compareTo: async (name) => {
        // The script does not wait for this, so keep the promise.
        compareFile = fs.readFile(`${_dir}/${name}`);
      },
    });
    if (isErr(created)) throw new Error(Err(created).message);

    const copy = await copyOfChip();
    const thisRun = { own: !usingBuiltin };
    // The test has a chip and the clock to itself. The chip on screen keeps
    // its state: it stops listening and gets the old time back afterwards.
    const shown = chip;
    const clockBefore = clock.state;
    shown.remove();
    onChip?.(copy);
    try {
      clock.reset();
      copy.reset();
      const script = Ok(created).with(copy).reset();
      script.setFileSystem(fs);
      for (const { variable, value } of breakpoints) {
        script.addBreakpoint(variable, value);
      }

      const lastLine = file.trimEnd().split("\n").length;
      const steps: TestStep[] = [];
      const soFar = async () => ({
        cmp: await compareFile,
        out: script.log(),
        run: thisRun,
        steps: [...steps],
      });
      let done = false;
      let count = 0;
      if (progress) {
        sayEcho = () => {
          const pending: TestStep = {
            line: script.currentStep?.span?.line ?? lastLine,
            rows: Math.max(0, script.log().split("\n").length - 2),
            echo,
            count: count + 1,
          };
          void soFar().then((run) => {
            if (!signal.aborted) {
              progress({ ...run, steps: [...run.steps, pending] });
            }
          });
        };
      }
      while (!done && !signal.aborted) {
        done = await script.step(signal);
        const step: TestStep = {
          line: script.currentStep?.span?.line ?? lastLine,
          rows: Math.max(0, script.log().split("\n").length - 2),
          echo,
          count: ++count,
          halt: script.halt,
        };
        const last = steps.at(-1);
        const same =
          last &&
          !last.halt &&
          !step.halt &&
          last.line === step.line &&
          last.rows === step.rows &&
          last.echo === step.echo;
        steps.splice(same ? -1 : steps.length, 1, step);
        if (count % YIELD_AFTER === 0) {
          progress?.(await soFar());
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      return await soFar();
    } finally {
      sayEcho = undefined;
      onChip?.(undefined);
      copy.remove();
      // A chip compiled meanwhile has reset the clock and follows it already.
      if (chip === shown) {
        clock.restore(clockBefore);
        shown.restoreClock();
      }
    }
  }

  const reducers = {
    setFiles(
      state: ChipPageState,
      {
        hdl = state.files.hdl,
        tst = state.files.tst,
        cmp = state.files.cmp,
        out = "",
      }: {
        hdl?: string;
        tst?: string;
        cmp?: string;
        out?: string;
      },
    ) {
      state.files.hdl = hdl;
      state.files.tst = tst;
      state.files.cmp = cmp;
      state.files.out = out;
    },

    updateChip(
      state: ChipPageState,
      payload?: {
        pending?: boolean;
        invalid?: boolean;
        chipName?: string;
        error?: CompilationError | undefined;
      },
    ) {
      state.sim = reduceChip(
        chip,
        payload?.pending ?? state.sim.pending,
        payload?.invalid ?? state.sim.invalid,
      );
      state.controls.error = state.sim.invalid
        ? (payload?.error ?? state.controls.error)
        : undefined;
    },

    setProjects(state: ChipPageState, projects: string[]) {
      state.controls.projects = projects;
    },

    setProject(state: ChipPageState, project: keyof typeof CHIP_PROJECTS) {
      state.controls.project = project;
    },

    setChips(state: ChipPageState, chips: string[]) {
      state.controls.chips = chips;
    },

    setChip(
      state: ChipPageState,
      { chipName, dir }: { chipName: string; dir: string },
    ) {
      state.controls.chipName = chipName;
      state.title = `${chipName}.hdl`;
      state.controls.tests = Array.from(tests);
      state.dir = dir;
    },

    clearChip(state: ChipPageState) {
      state.controls.chipName = "";
      state.title = undefined;
      state.controls.tests = [];

      this.setFiles(state, { hdl: "", tst: "", cmp: "", out: "" });
    },

    setTest(state: ChipPageState, testName: string) {
      state.controls.testName = testName;
    },

    setVisualizationParams(state: ChipPageState, params: Set<string>) {
      state.controls.visualizationParameters = new Set(params);
    },

    testRunning(state: ChipPageState) {
      state.controls.runningTest = true;
    },

    testFinished(state: ChipPageState) {
      state.controls.runningTest = false;
      const passed = compare(state.files.cmp.trim(), state.files.out.trim());
      if (state.files.cmp.trim() !== "") {
        const project = projectOfPath(_dir);
        progressStore(fs).testRun({ project, file: _chipName, passed, run });
      }
      // For some reason, this is happening during a render but I can't track it down.
      Promise.resolve().then(() => {
        setStatus(
          passed
            ? {
                message: `Simulation successful: The output file is identical to the compare file`,
                severity: "SUCCESS",
              }
            : {
                message: `Simulation error: The output file differs from the compare file`,
                severity: "ERROR",
              },
        );
      });
    },

    updateTestStep(state: ChipPageState) {
      state.files.out = test?.log() ?? "";
      if (test?.currentStep?.span) {
        state.controls.span = test.currentStep.span;
      } else {
        if (test.done) {
          const end = state.files.tst.length;
          state.controls.span = {
            start: end - 1,
            end,
            line: state.files.tst.split("\n").length,
          };
        }
      }
      this.updateChip(state, {
        pending: state.sim.pending,
        invalid: state.sim.invalid,
      });
    },

    updateConfig(state: ChipPageState, config: Partial<ChipPageConfig>) {
      state.config = { ...state.config, ...config };
    },

    updateUsingBuiltin(state: ChipPageState) {
      state.controls.usingBuiltin = usingBuiltin;
    },

    displayBuiltin(state: ChipPageState) {
      backupHdl = state.files.hdl;
      this.setFiles(state, {
        hdl: convertToBuiltin(state.controls.chipName, state.files.hdl),
      });
    },

    toggleBuiltin(state: ChipPageState) {
      state.controls.usingBuiltin = usingBuiltin;
      if (usingBuiltin) {
        this.displayBuiltin(state);
      } else {
        this.setFiles(state, { hdl: backupHdl });
      }
    },
  };

  const actions = {
    async initialize() {
      const projectsFolder = upgraded ? "/" : "/projects";

      const entries = await fs.scandir(projectsFolder);
      const hdlProjects = [];

      for (const project of entries.filter((project) =>
        project.isDirectory(),
      )) {
        const items = await fs.scandir(`${projectsFolder}/${project.name}`);
        if (items.some((item) => item.isFile() && item.name.endsWith(".hdl"))) {
          hdlProjects.push(project);
        }
      }

      const sortedNames = sortFiles(hdlProjects).map((project) => project.name);

      dispatch.current({
        action: "setProjects",
        payload: sortedNames,
      });

      if (hdlProjects.length > 0) {
        await actions.setProject(sortedNames[0]);
      } else {
        dispatch.current({ action: "setChips", payload: [] });
        _chipName = "";
        dispatch.current({ action: "clearChip" });
      }
    },

    reset() {
      Clock.get().reset();
      chip.reset();
      test.reset();
      run = { own: true };
      dispatch.current({ action: "setFiles", payload: {} });
      dispatch.current({ action: "updateChip" });
    },

    async setProject(project: string, chipName?: string) {
      storage["/chip/project"] = project;
      dispatch.current({ action: "setProject", payload: project });

      const prefix = upgraded ? "/" : "/projects";

      const chips = (await fs.scandir(`${prefix}/${project}`))
        .filter((entry) => entry.isFile() && entry.name.endsWith(".hdl"))
        .map((file) => file.name.replace(".hdl", ""));

      const payload = sortChips(project, chips);

      dispatch.current({ action: "setChips", payload });

      if (chips.length > 0) {
        const name = chipName ?? chips[0];
        await this.loadChip(`${prefix}/${project}/${name}.hdl`, true);
      }
    },

    async loadChip(path: string, loadTests = true) {
      dispatch.current({ action: "updateUsingBuiltin", payload: false });

      const hdl = await fs.readFile(path);

      const parts = path.split("/");
      const name = assertExists(parts.pop()).replace(".hdl", "");
      const dir = parts.join("/");

      await this.compileChip(hdl, dir, name);

      if (loadTests) {
        await this.initializeTests(dir, name);
      }

      // Update the closure before any dispatch: React applies reducers lazily
      // during render, so loadBuiltin below must not depend on setChip.
      _dir = dir;
      _chipName = name;
      dispatch.current({
        action: "setChip",
        payload: { chipName: name, dir: dir },
      });
      dispatch.current({ action: "setFiles", payload: { hdl } });

      if (usingBuiltin) {
        await this.loadBuiltin();
        dispatch.current({ action: "displayBuiltin" });
      }
    },

    async compileChip(hdl: string, dir?: string, name?: string) {
      chip.remove();
      const maybeChip = await parseChip(hdl, dir, name, fs);
      if (isErr(maybeChip)) {
        const error = Err(maybeChip);
        setStatus({
          message: Err(maybeChip).message,
          severity: "ERROR",
        });
        invalid = true;
        dispatch.current({
          action: "updateChip",
          payload: { invalid: true, error },
        });
        return false;
      }
      chipHdl = hdl;
      this.replaceChip(Ok(maybeChip));
      return true;
    },

    replaceChip(nextChip: SimChip) {
      testAbort.abort();
      // Store current inPins
      const inPins = chip.ins;
      for (const [pin, { busVoltage }] of inPins) {
        const nextPin = nextChip.ins.get(pin);
        if (nextPin) {
          nextPin.busVoltage = busVoltage;
        }
      }
      clock.reset();
      nextChip.eval();
      chip = nextChip;
      chip.reset();
      dispatch.current({ action: "updateChip", payload: { invalid: false } });
      dispatch.current({ action: "updateTestStep" });
    },

    async initializeTests(dir: string, chip: string) {
      tests = TEST_NAMES[chip] ?? [];
      this.loadTest(tests[0] ?? chip, dir);
    },

    async loadTest(name: string, dir?: string) {
      if (!fs) return;
      try {
        dir ??= _dir;

        const tst = await fs.readFile(`${dir}/${name}.tst`);

        dispatch.current({ action: "setFiles", payload: { tst, cmp: "" } });
        dispatch.current({ action: "setTest", payload: name });
        this.compileTest(tst, dir);
      } catch (e) {
        setStatus({
          message: `Could not find ${name}.tst. Please load test file separately.`,
          severity: "WARNING",
        });
        console.error(e);
      }
    },

    compileTest(file: string, path: string) {
      if (!fs) return;
      dispatch.current({ action: "setFiles", payload: { tst: file } });
      const tst = TST.parse(file);
      if (isErr(tst)) {
        setStatus({
          message: `Failed to parse test ${Err(tst).message}`,
          severity: "ERROR",
        });
        invalid = true;
        return false;
      }
      const maybeTest = ChipTest.from(Ok(tst), {
        dir: path,
        setStatus: setStatus,
        loadAction: async (file) => {
          await this.loadChip(file, false);
          return chip;
        },
        compareTo: async (file) => {
          const cmp = await fs.readFile(`${_dir}/${file}`);
          dispatch.current({ action: "setFiles", payload: { cmp } });
        },
      });
      if (isErr(maybeTest)) {
        invalid = true;
        setStatus({
          message: Err(maybeTest).message,
          severity: "ERROR",
        });
        return false;
      } else {
        test = Ok(maybeTest).with(chip).reset();
        run = { own: true };
        test.setFileSystem(fs);
        dispatch.current({ action: "updateTestStep" });
        return true;
      }
    },

    async updateFiles({
      hdl,
      tst,
      cmp,
      tstPath,
    }: {
      hdl?: string;
      tst?: string;
      cmp: string;
      tstPath?: string;
    }) {
      invalid = false;
      dispatch.current({ action: "setFiles", payload: { hdl, tst, cmp } });
      try {
        if (hdl) {
          await this.compileChip(hdl, _dir, _chipName);
        }
        if (tst) {
          this.compileTest(tst, tstPath ?? _dir);
        }
      } catch (e) {
        setStatus({
          message: display(e),
          severity: "ERROR",
        });
      }
      dispatch.current({ action: "updateChip", payload: { invalid: invalid } });
      if (!invalid) {
        setStatus(`HDL code: No syntax errors`);
      }
    },

    async saveChip(hdl: string) {
      dispatch.current({ action: "setFiles", payload: { hdl } });
      const path = `${_dir}/${_chipName}.hdl`;
      if (fs && path) {
        await fs.writeFile(path, hdl);
      }
    },

    toggle(pin: Pin, i: number | undefined) {
      if (i !== undefined) {
        pin.busVoltage = pin.busVoltage ^ (1 << i);
      } else {
        if (pin.width === 1) {
          pin.toggle();
        } else {
          pin.busVoltage += 1;
        }
      }
      dispatch.current({ action: "updateChip", payload: { pending: true } });
    },

    eval() {
      chip.eval();
      dispatch.current({ action: "updateChip", payload: { pending: false } });
    },

    clock() {
      clock.toggle();
      if (clock.isLow) {
        clock.frame();
      }
      dispatch.current({ action: "updateChip" });
    },

    async loadBuiltin() {
      const builtinName = _chipName;
      const nextChip = await getBuiltinChip(builtinName);
      if (isErr(nextChip)) {
        setStatus({
          message: `Failed to load builtin ${builtinName}: ${display(Err(nextChip))}`,
          severity: "ERROR",
        });
        return;
      }
      this.replaceChip(Ok(nextChip));
    },

    /** Whether the chip now shown is ready to run: your own may not compile. */
    async toggleBuiltin() {
      usingBuiltin = !usingBuiltin;
      dispatch.current({ action: "toggleBuiltin" });
      if (usingBuiltin) {
        await this.loadBuiltin();
        return true;
      }
      return this.compileChip(backupHdl, _dir, _chipName);
    },

    tick(): Promise<boolean> {
      return this.stepTest();
    },

    async stepTest(): Promise<boolean> {
      try {
        if (usingBuiltin) run.own = false;
        const done = await test.step();
        dispatch.current({ action: "updateTestStep" });
        if (done) {
          dispatch.current({ action: "testFinished" });
        }
        return done;
      } catch (e) {
        setStatus({
          message: (e as Error).message,
          severity: "ERROR",
        });
        return true;
      }
    },

    /**
     * Runs a test script on a chip of its own and returns the compare file,
     * the output and the steps on the way, without reporting anything yet: a
     * view that reveals them one by one calls `reportTest` only when it is
     * done, so an aborted run never counts. A new run ends the one before.
     */
    runTest(file: string, options: TestRunOptions = {}): Promise<TestRun> {
      testAbort.abort();
      testAbort = new AbortController();
      const { signal } = testAbort;
      const result = testQueue
        .catch(() => undefined)
        .then(() => runScript(file, signal, options));
      testQueue = result;
      return result;
    },

    /** Ends a running test, e.g. one that waits for a key. */
    abortTest() {
      testAbort.abort();
    },

    reportTest(passed: boolean, finished: Run) {
      progressStore(fs).testRun({
        project: projectOfPath(_dir),
        file: _chipName,
        passed,
        run: finished,
      });
    },

    /** Applies values to the input pins and evaluates at once. */
    setInputs(values: Iterable<readonly [string, number]>) {
      for (const [name, value] of values) {
        const pin = chip.ins.get(name);
        if (pin) pin.busVoltage = value;
      }
      chip.eval();
      dispatch.current({ action: "updateChip", payload: { pending: false } });
    },

    async getProjectFiles() {
      console.log(_dir);

      return (await fs.scandir(_dir))
        .filter((entry) => entry.isFile() && entry.name.endsWith(".hdl"))
        .map((entry) => ({
          name: entry.name,
          content: fs.readFile(`${_dir}/${entry.name}`),
        }));
    },
  };

  const initialState: ChipPageState = (() => {
    const controls: ControlsState = {
      projects: ["1", "2", "3", "5"],
      project: "1",
      chips: [],
      chipName: "",
      tests,
      testName: "",
      usingBuiltin: false,
      runningTest: false,
      error: undefined,
      visualizationParameters: new Set(),
    };

    const sim = reduceChip(new Low());

    return {
      controls,
      files: {
        hdl: "",
        cmp: "",
        tst: "",
        out: "",
        backupHdl: "",
      },
      sim,
      config: { speed: 2 },
    };
  })();

  return { initialState, reducers, actions };
}

export function useChipPageStore() {
  const { fs, setStatus, storage, localFsRoot } = useContext(BaseContext);

  const dispatch = useRef<ChipStoreDispatch>(() => undefined);

  const { initialState, reducers, actions } = useMemo(
    () =>
      makeChipStore(fs, setStatus, storage, dispatch, localFsRoot != undefined),
    [fs, setStatus, storage, dispatch],
  );

  const [state, dispatcher] = useImmerReducer(reducers, initialState);
  dispatch.current = dispatcher;

  return { state, dispatch, actions };
}
