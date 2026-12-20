// What the learner feels and sees when something happens: the one place that
// maps events to haptics and animations.

import type { ProgressEvent } from "@nand2tetris/components/stores/progress.store.js";
import { HapticKind, haptic } from "../platform";

export type FeedbackEvent =
  | ProgressEvent
  // A running test wrote a line; `diverged` marks the run's first mismatch.
  | { type: "testStep"; diverged: boolean }
  // HDL, ASM, VM or Jack code that cannot be translated.
  | { type: "compileError" }
  // The learner operates a button, segment or switch.
  | { type: "press" }
  // A key of the keyboard row.
  | { type: "key" };

export interface Feedback {
  haptic?: HapticKind;
  animation?: "greenRows" | "jump" | "builtCard" | "badgeCard";
}

export function feedbackFor(event: FeedbackEvent): Feedback {
  switch (event.type) {
    case "testStep":
      // Every step would be far too often.
      return event.diverged ? { haptic: "warning", animation: "jump" } : {};
    case "testRun":
      if (!event.passed) return { haptic: "warning" };
      // A practice run, e.g. of a builtin chip, is not celebrated.
      return event.own ? { haptic: "success", animation: "greenRows" } : {};
    case "firstGreen":
      // The passed run has been felt already.
      return { animation: "builtCard" };
    case "badge":
      return { haptic: "success", animation: "badgeCard" };
    case "compileError":
      return { haptic: "error", animation: "jump" };
    case "press":
      return { haptic: "light" };
    case "key":
      return { haptic: "selection" };
  }
}

export type FeedbackSetting = "haptics" | "animations";

const settingKey = (setting: FeedbackSetting) => `/settings/${setting}`;

export function isEnabled(setting: FeedbackSetting): boolean {
  return localStorage.getItem(settingKey(setting)) !== "off";
}

export function setEnabled(setting: FeedbackSetting, on: boolean): void {
  localStorage.setItem(settingKey(setting), on ? "on" : "off");
}

/** Whether to move things, as opposed to only showing color and text. */
export function animationsOn(): boolean {
  return (
    isEnabled("animations") &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

// The running test has already warned about its first mismatch.
let warned = false;

/** Plays the haptic for an event and returns what the screen should do. */
export function signal(event: FeedbackEvent): Feedback {
  const feedback = feedbackFor(event);
  let kind = feedback.haptic;
  if (event.type === "testStep" && event.diverged) warned = true;
  if (event.type === "testRun") {
    if (warned && !event.passed) kind = undefined;
    warned = false;
  }
  if (kind && isEnabled("haptics")) haptic(kind);
  return feedback;
}
