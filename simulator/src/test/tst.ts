import { assertExists } from "@davidsouther/jiffies/assert.ts";
import { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { Output } from "../output.js";
import { Action } from "../types.js";
import {
  OutputParams,
  TestBreakInstruction,
  TestInstruction,
  TestStopInstruction,
} from "./instruction.js";

export const DEFAULT_TIME_WIDTH = 7;

const YIELD_EVERY = 1000;

export interface Breakpoint {
  /** A variable name, or `name[address]` for a memory cell. */
  variable: string;
  value: number;
}

export abstract class Test<IS extends TestInstruction = TestInstruction> {
  protected readonly instructions: (IS | TestInstruction)[] = [];
  protected _outputList: Output[] = [];
  protected _log = "";
  fs: FileSystem = new FileSystem();
  protected doEcho?: Action<string>;
  protected doCompareTo?: Action<string>;
  protected dir?: string;
  protected outputFileName?: string;

  constructor(
    path?: string,
    doEcho?: Action<string>,
    doCompareTo?: Action<string>,
  ) {
    this.doEcho = doEcho;
    this.doCompareTo = doCompareTo;
    this.dir = path;
  }

  setFileSystem(fs: FileSystem): this {
    this.fs = fs;
    return this;
  }

  echo(_content: string) {
    this.doEcho?.(_content);
    return;
  }
  clearEcho() {
    this.doEcho?.("");
    return;
  }

  async loadROM(_filename?: string): Promise<void> {
    return undefined;
  }
  async load(_filename?: string): Promise<void> {
    return undefined;
  }

  async compareTo(filename: string): Promise<void> {
    this.doCompareTo?.(filename);
  }
  outputFile(filename: string): void {
    this.outputFileName = filename;
  }

  private createOutputs(params: OutputParams[]): Output[] {
    return params.map((param) => {
      if (param.len === -1) {
        if (param.id === "time") {
          param.len = DEFAULT_TIME_WIDTH;
          param.style = "S";
        } else {
          const width = this.getWidth(param.id, param.address);
          if (param.style === "B") {
            param.len = width;
          } else if (param.style === "D") {
            param.len = Math.ceil(Math.log(width));
          } else if (param.style === "X") {
            param.len = Math.ceil(width / 4);
          }
        }
      }
      return new Output(
        param.id,
        param.style,
        param.len,
        param.lpad,
        param.rpad,
        param.builtin,
        param.address,
      );
    });
  }

  outputList(params: OutputParams[]): void {
    this._outputList = this.createOutputs(params);
  }

  addInstruction(instruction: IS | TestInstruction): void {
    this.instructions.push(instruction);
  }

  reset(): this {
    this._steps = (function* (test) {
      for (const instruction of test.instructions) {
        yield* instruction.steps(test);
      }
    })(this);
    this._step = this._steps.next();
    this._log = "";
    this._halt = undefined;
    for (const breakpoint of this.breakpoints) breakpoint.reached = false;
    return this;
  }

  private _steps!: IterableIterator<IS | TestInstruction>;
  private _step!: IteratorResult<IS | TestInstruction, IS | TestInstruction>;

  get steps(): Iterator<IS | TestInstruction> {
    if (this._steps === undefined) {
      this.reset();
      this._steps = assertExists(this._steps, "Reset did not initialize steps");
      this._step = assertExists(this._step, "Reset did not find first step");
    }
    return this._steps;
  }

  get currentStep(): IS | TestInstruction | undefined {
    return this._step?.value;
  }

  get done(): boolean {
    return this._step?.done ?? false;
  }

  /**
   * Runs up to the next stop. A breakpoint ends the step early: `halt` names
   * it, and the next call carries on. An aborted `signal` gets a script that
   * never stops out of its loop.
   */
  async step(signal?: AbortSignal) {
    this._halt = undefined;
    let iterations = 0;
    while (!this._step.done) {
      // A script using ',' in a loop (e.g. `while ... { tick, tock, }`) never
      // reaches a stop, so yield to the event loop now and then to let the UI
      // and keyboard events through instead of freezing the tab.
      if (++iterations % YIELD_EVERY === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (signal?.aborted) return false;
      }
      await this._step.value.do(this);
      this._step = this.steps.next();
      this.checkBreakpoints();

      if (this._step.value instanceof TestStopInstruction) {
        this._step = this.steps.next();
        return false;
      } else if (this._step.value instanceof TestBreakInstruction) {
        return true;
      }
      if (this._halt) return false;
    }
    return true;
  }

  async run() {
    this.reset();
    while (!(await this.step()));
  }

  protected readonly breakpoints: (Breakpoint & { reached: boolean })[] = [];
  private _halt?: Breakpoint;

  /** The breakpoint that ended the last `step`. */
  get halt(): Breakpoint | undefined {
    return this._halt;
  }

  addBreakpoint(variable: string, value: number) {
    if (
      !this.breakpoints.some(
        (b) => b.variable === variable && b.value === value,
      )
    ) {
      this.breakpoints.push({ variable, value, reached: false });
    }
  }
  clearBreakpoints() {
    this.breakpoints.length = 0;
  }

  // Like the Java tools: a breakpoint halts once when its value is reached and
  // is armed again as soon as the value has changed.
  private checkBreakpoints() {
    for (const breakpoint of this.breakpoints) {
      const { variable, value } = breakpoint;
      const [, name = variable, address] =
        /^(.+)\[(\d+)\]$/.exec(variable) ?? [];
      const actual = this.getVar(
        name,
        address === undefined ? undefined : Number(address),
      );
      // `time` is a string ("3+"); pins compare as 16 bit, so -1 is 0xffff.
      const reached =
        typeof actual === "string"
          ? actual === `${value}`
          : (actual & 0xffff) === (value & 0xffff);
      if (reached && !breakpoint.reached) {
        this._halt ??= { variable, value };
      }
      breakpoint.reached = reached;
    }
  }

  output() {
    const values = this._outputList.map((output) => output.print(this));
    this._log += `|${values.join("|")}|\n`;
  }

  header() {
    const values = this._outputList.map((output) => output.header(this));
    this._log += `|${values.join("|")}|\n`;
  }

  log() {
    return this._log;
  }

  abstract hasVar(variable: string | number): boolean;
  abstract getVar(variable: string | number, offset?: number): number | string;
  abstract setVar(variable: string, value: number, offset?: number): void;
  abstract getWidth(variable: string, offset?: number): number;
}
