import { useSyncExternalStore } from "react";

declare const keyboard: {
  subscribe: (fertig: () => void) => () => void;
  height: () => number;
};

export const useHoehe = () =>
  useSyncExternalStore(keyboard.subscribe, keyboard.height);
