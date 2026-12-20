// The stored theme preference. The old app's context and the mobile theme
// (web/src/mobil/theme/theme.ts) both read and write it here, so one setting
// stays one setting.

export type Theme = "light" | "dark" | "system";

const THEME_KEY = "/theme";

const isTheme = (v: unknown): v is Theme =>
  v === "light" || v === "dark" || v === "system";

/** Without a valid stored value the theme follows the system. */
export function readStoredTheme(): Theme {
  const stored = localStorage.getItem(THEME_KEY);
  return isTheme(stored) ? stored : "system";
}

export function writeStoredTheme(theme: Theme): void {
  localStorage.setItem(THEME_KEY, theme);
}
