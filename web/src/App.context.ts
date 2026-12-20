import { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { useDialog } from "@nand2tetris/components/dialog.js";
import { createContext, useEffect, useState } from "react";
import { useFilePicker } from "./shell/file_select";
import {
  readStoredTheme,
  type Theme,
  writeStoredTheme,
} from "./shell/theme_store";
import { useTracking } from "./tracking";

export function useAppContext(_fs: FileSystem = new FileSystem()) {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  useEffect(() => {
    writeStoredTheme(theme);
  }, [theme]);

  return {
    settings: useDialog(),
    filePicker: useFilePicker(),
    tracking: useTracking(),
    theme,
    setTheme,
  };
}

export const AppContext = createContext<ReturnType<typeof useAppContext>>({
  filePicker: {
    close() {
      return undefined;
    },
    open() {
      return undefined;
    },
    select(options: FilePickerOptions) {
      return Promise.reject("");
    },
    isOpen: false,
    suffix: undefined,
  } as ReturnType<typeof useFilePicker>,
  settings: {
    close() {
      return undefined;
    },
    open() {
      return undefined;
    },
    isOpen: false,
  },
  tracking: {
    canTrack: false,
    haveAsked: false,
    accept() {
      return undefined;
    },
    reject() {
      return undefined;
    },
    trackEvent() {
      return undefined;
    },
    trackPage() {
      return undefined;
    },
  },
  theme: "system",
  setTheme() {
    return undefined;
  },
});
