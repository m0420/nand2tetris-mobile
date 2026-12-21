// The single place where the web app and the iOS app (Capacitor) differ.
// Pages call these functions and never ask which platform they run on.

import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { Keyboard } from "@capacitor/keyboard";
import { Share } from "@capacitor/share";
import { StatusBar, Style } from "@capacitor/status-bar";
import {
  basename,
  type FileSystemAdapter,
  type PathLike,
  type Stats,
} from "@davidsouther/jiffies/fs.ts";

export const isNative = Capacitor.isNativePlatform();

export type HapticKind =
  | "light"
  | "selection"
  | "success"
  | "warning"
  | "error";

const NOTIFICATIONS = {
  success: NotificationType.Success,
  warning: NotificationType.Warning,
  error: NotificationType.Error,
};

/** Feedback only: never rejects, and does nothing on the web. */
export async function haptic(kind: HapticKind): Promise<void> {
  if (!isNative) return;
  try {
    if (kind === "light") {
      await Haptics.impact({ style: ImpactStyle.Light });
    } else if (kind === "selection") {
      // The plugin only plays a change between start and end.
      await Haptics.selectionStart();
      await Haptics.selectionChanged();
      await Haptics.selectionEnd();
    } else {
      await Haptics.notification({ type: NOTIFICATIONS[kind] });
    }
  } catch (error) {
    console.warn("Haptic feedback failed", error);
  }
}

export interface SharedFile {
  name: string;
  data: Blob;
}

/** Offers a file to the share sheet. Dismissing the sheet is not an error. */
export async function share(file: SharedFile): Promise<void> {
  if (isNative) return shareNative(file);

  const data = {
    files: [new File([file.data], file.name, { type: file.data.type })],
  };
  if (navigator.share && navigator.canShare?.(data)) {
    try {
      return await navigator.share(data);
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      // E.g. NotAllowedError when the user gesture has expired: download.
    }
  }
  download(file);
}

async function shareNative({ name, data }: SharedFile) {
  // The share sheet takes file URLs, not bytes.
  const { uri } = await Filesystem.writeFile({
    path: `share/${name}`,
    directory: Directory.Cache,
    data: await toBase64(data),
    recursive: true,
  });
  try {
    await Share.share({ files: [uri] });
  } catch (error) {
    if (!/cancell?ed/i.test((error as Error).message)) throw error;
  }
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      resolve(url.slice(url.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function download({ name, data }: SharedFile) {
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Revoking in the same task can cancel the download.
  setTimeout(() => URL.revokeObjectURL(url));
}

/**
 * Opens the system file chooser. Resolves to `[]` when it is dismissed.
 * Call it directly from a user gesture.
 */
export function pickFiles(accept: string[]): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = accept.join(",");
    input.hidden = true;
    const done = () => {
      input.remove();
      resolve([...(input.files ?? [])]);
    };
    input.addEventListener("change", done);
    input.addEventListener("cancel", done);
    // Safari may drop events of an input that is not in the document.
    document.body.append(input);
    input.click();
  });
}

export interface AppFileStats extends Stats {
  /** Last modification, in milliseconds since the epoch. */
  mtime: number;
}

/**
 * The app's files in its Documents folder, below `nand2tetris/`, which users
 * can reach once the Files app shows that folder. Paths start there, so
 * `new FileSystem(appFiles)` works like any other adapter.
 */
export interface AppFiles extends FileSystemAdapter {
  stat(path: PathLike): Promise<AppFileStats>;
  scandir(path: PathLike): Promise<AppFileStats[]>;
  /** A URL the web view can load, e.g. as the source of a `<video>`. */
  url(path: PathLike): Promise<string>;
}

const APP_FOLDER = "nand2tetris";

function at(path: PathLike) {
  const below = path.replace(/^\/+/, "");
  return {
    path: below ? `${APP_FOLDER}/${below}` : APP_FOLDER,
    directory: Directory.Documents,
  };
}

function toStats(
  name: string,
  info: { type: "file" | "directory"; mtime: number },
): AppFileStats {
  return {
    name,
    mtime: info.mtime,
    isFile: () => info.type === "file",
    isDirectory: () => info.type === "directory",
  };
}

const documents: AppFiles = {
  async stat(path) {
    return toStats(basename(path), await Filesystem.stat(at(path)));
  },
  async scandir(path) {
    const { files } = await Filesystem.readdir(at(path));
    return files.map((file) => toStats(file.name, file));
  },
  async readdir(path) {
    return (await this.scandir(path)).map(({ name }) => name).sort();
  },
  async mkdir(path) {
    try {
      await Filesystem.mkdir({ ...at(path), recursive: true });
    } catch (error) {
      // The plugin rejects an existing directory; that one is fine.
      const stats = await this.stat(path).catch(() => undefined);
      if (!stats?.isDirectory()) throw error;
    }
  },
  async copyFile(from, to) {
    await Filesystem.copy({
      from: at(from).path,
      to: at(to).path,
      directory: Directory.Documents,
      toDirectory: Directory.Documents,
    });
  },
  async readFile(path) {
    const { data } = await Filesystem.readFile({
      ...at(path),
      encoding: Encoding.UTF8,
    });
    return data as string;
  },
  async writeFile(path, contents) {
    await Filesystem.writeFile({
      ...at(path),
      data: contents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
  },
  async rm(path) {
    await Filesystem.deleteFile(at(path));
  },
  async url(path) {
    const { uri } = await Filesystem.getUri(at(path));
    return Capacitor.convertFileSrc(uri);
  },
};

/** `undefined` on the web, which has no such folder. */
export const appFiles: AppFiles | undefined = isNative ? documents : undefined;

/**
 * The bar with the arrows and "Done" that iOS puts above the keyboard. The app
 * has its own keyboard row, so the bar only ever goes away: iOS reads the
 * setting when it creates the keyboard, and showing the bar again when the row
 * disappears would bring it back, above the row, the next time the keyboard
 * opens.
 */
export async function setKeyboardAccessoryBarVisible(
  visible: boolean,
): Promise<void> {
  if (!isNative || visible) return;
  await Keyboard.setAccessoryBarVisible({ isVisible: false });
}

// The keyboard opens as the field gets focus, before the layers and the keyboard
// row that need its height exist. So the height is kept here from the start.
let keyboardHeight = 0;
const keyboardListeners = new Set<() => void>();
function setKeyboardHeight(height: number) {
  if (height === keyboardHeight) return;
  keyboardHeight = height;
  for (const listener of keyboardListeners) listener();
}
if (isNative) {
  const warn = (error: unknown) => console.warn("Keyboard events", error);
  Keyboard.addListener("keyboardWillShow", ({ keyboardHeight: height }) =>
    setKeyboardHeight(height),
  ).catch(warn);
  Keyboard.addListener("keyboardWillHide", () => setKeyboardHeight(0)).catch(
    warn,
  );
}

/**
 * The height iOS gives the on-screen keyboard (0 when it is hidden). The web
 * view does not shrink for it and `visualViewport` stays put in the app, so the
 * plugin's events are the only reliable source. Always 0 on the web. Fits
 * `useSyncExternalStore`.
 */
export const keyboard = {
  subscribe(listener: () => void) {
    keyboardListeners.add(listener);
    return () => void keyboardListeners.delete(listener);
  },
  height: () => keyboardHeight,
};

// The status bar follows the system appearance, but the app's theme setting can
// differ from it, which would leave the clock unreadable.
if (isNative) {
  const root = document.documentElement;
  new MutationObserver(() => {
    StatusBar.setStyle({
      style: root.dataset.theme === "dark" ? Style.Dark : Style.Light,
    }).catch((error: unknown) => console.warn("Status bar style", error));
  }).observe(root, { attributeFilter: ["data-theme"] });
}
