import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { haptic } from "../platform";
import {
  animationsOn,
  type FeedbackEvent,
  feedbackFor,
  setEnabled,
  signal,
} from "./feedback";

vi.mock("../platform", () => ({ haptic: vi.fn() }));

const run = (passed: boolean, own = true): FeedbackEvent => ({
  type: "testRun",
  project: "01",
  file: "Not",
  passed,
  own,
});

const EVENTS: FeedbackEvent[] = [
  { type: "testStep", diverged: true },
  run(true),
  run(false),
  { type: "firstGreen", project: "01", file: "Not" },
  {
    type: "badge",
    badge: { id: "first-green", title: "Erstes Grün", earned: () => true },
  },
  { type: "compileError" },
];

describe("feedback", () => {
  beforeEach(() => {
    vi.mocked(haptic).mockClear();
    localStorage.clear();
    // Forget a warning left by the previous test.
    signal(run(true));
    vi.mocked(haptic).mockClear();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("maps events to haptics and animations", () => {
    expect(EVENTS.map(feedbackFor)).toEqual([
      { haptic: "warning", animation: "jump" },
      { haptic: "success", animation: "greenRows" },
      { haptic: "warning" },
      { animation: "builtCard" },
      { haptic: "success", animation: "badgeCard" },
      { haptic: "error", animation: "jump" },
    ]);
  });

  it("does not celebrate a practice run", () => {
    signal(run(true, false));
    expect(haptic).not.toHaveBeenCalled();
    expect(feedbackFor(run(true, false))).toEqual({});
  });

  it("answers a press on a control with a light tap", () => {
    signal({ type: "press" });
    expect(haptic).toHaveBeenCalledWith("light");
  });

  it("stays quiet for a step without a mismatch", () => {
    signal({ type: "testStep", diverged: false });
    expect(haptic).not.toHaveBeenCalled();
  });

  it("warns once for a run that diverges and then fails", () => {
    signal({ type: "testStep", diverged: true });
    signal(run(false));
    expect(vi.mocked(haptic).mock.calls).toEqual([["warning"]]);

    // Without a step before, e.g. in the assembler, the failed run warns.
    signal(run(false));
    expect(haptic).toHaveBeenCalledTimes(2);
  });

  it("calls no haptic at all when haptics are off", () => {
    setEnabled("haptics", false);
    EVENTS.forEach(signal);
    expect(haptic).not.toHaveBeenCalled();
  });

  it("stops animations by setting and by reduced motion", () => {
    expect(animationsOn()).toBe(true);
    setEnabled("animations", false);
    expect(animationsOn()).toBe(false);
    setEnabled("animations", true);
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
    }));
    expect(animationsOn()).toBe(false);
  });
});
