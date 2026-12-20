import {
  FileSystem,
  ObjectFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { produce } from "immer";
import { describe, expect, it, vi } from "vitest";
import { AsmStoreDispatch, makeAsmStore } from "./asm.store.js";

function mk() {
  const fs = new FileSystem(new ObjectFileSystemAdapter({}));
  const dispatch = { current: vi.fn() as unknown as AsmStoreDispatch };
  const setStatus = vi.fn();
  const { initialState, reducers, actions } = makeAsmStore(
    fs,
    setStatus,
    dispatch,
    false,
  );
  const store = { state: initialState, actions, fs, setStatus };
  dispatch.current = ((c: {
    action: keyof typeof reducers;
    payload: unknown;
  }) => {
    store.state = produce(store.state, (d: typeof initialState) => {
      reducers[c.action].call(reducers, d, c.payload as never);
    });
  }) as AsmStoreDispatch;
  return store;
}

describe("loading asm source (#602)", () => {
  it("loads a Path from the fs, remembering its path", async () => {
    const s = mk();
    await s.fs.writeFile("/a.asm", "@1");
    await s.actions.loadAsm("/a.asm");
    expect(s.state.asm).toBe("@1");
    expect(s.state.path).toBe("/a.asm");
  });

  it("loads uploaded source without a path and never writes it to fs", async () => {
    const s = mk();
    await s.fs.writeFile("/a.asm", "@1");
    await s.actions.loadAsm("/a.asm");

    await s.actions.loadAsm(undefined, "@2");

    expect(s.state.asm).toBe("@2");
    expect(s.state.path).toBeUndefined();
    expect(await s.fs.readFile("/a.asm")).toBe("@1");
  });
});

describe("comparison status", () => {
  function compareOf(result: string, expected: string) {
    const s = mk();
    s.state = produce(s.state, (d: typeof s.state) => {
      d.result = result;
      d.compare = expected;
    });
    s.actions.compare();
    return s.setStatus;
  }

  it("reports success when every line matches", () => {
    const setStatus = compareOf("0000\n1111", "0000\n1111");
    expect(setStatus).toHaveBeenLastCalledWith({
      message: "Comparison successful",
      severity: "SUCCESS",
    });
  });

  it("reports a failure when the first line differs (line 0)", () => {
    const setStatus = compareOf("1111\n1111", "0000\n1111");
    expect(setStatus).toHaveBeenLastCalledWith({
      message: "Comparison failure: Line 0",
      severity: "ERROR",
    });
  });

  it("reports a failure on a later line", () => {
    const setStatus = compareOf("0000\n1110", "0000\n1111");
    expect(setStatus).toHaveBeenLastCalledWith({
      message: "Comparison failure: Line 1",
      severity: "ERROR",
    });
  });
});
