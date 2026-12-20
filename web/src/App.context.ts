import { FileSystem } from "@davidsouther/jiffies/fs.ts";
import { createContext, useEffect, useState } from "react";
import { useFilePicker } from "./shell/file_select";
import {
  readStoredTheme,
  type Theme,
  writeStoredTheme,
} from "./shell/theme_store";

export function useAppContext(_fs: FileSystem = new FileSystem()) {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  useEffect(() => {
    writeStoredTheme(theme);
  }, [theme]);

  return {
    filePicker: useFilePicker(),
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
  theme: "system",
  setTheme() {
    return undefined;
  },
});
