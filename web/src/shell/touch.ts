/** Touch devices get CodeMirror instead of Monaco, which works poorly there. */
export const isTouchDevice = (): boolean =>
  window.matchMedia?.("(pointer: coarse)").matches ?? false;
