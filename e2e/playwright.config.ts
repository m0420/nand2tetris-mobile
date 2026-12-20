import { defineConfig, devices } from "@playwright/test";

// Mobile tests live in tests/mobile/ and run only in the iphone15 project.
const MOBILE_TESTS = "**/mobile/**";

// `npm run leistung` sets N2T_LEISTUNG. It runs only tests/leistung/, one test
// at a time, against a fresh production build served by `vite preview`, so
// that no other run includes the measurements.
const LEISTUNG = Boolean(process.env.N2T_LEISTUNG);
const LEISTUNG_TESTS = "**/leistung/**";
const BASE_URL = `http://localhost:${LEISTUNG ? 4173 : 5173}/web-ide/`;

export default defineConfig({
  testDir: "tests",
  // A retry would hide an exceeded budget.
  retries: process.env.CI && !LEISTUNG ? 3 : 0,
  workers: LEISTUNG ? 1 : undefined,
  timeout: 60_000,
  // The dot reporter would put its dots in front of the measured values.
  reporter: process.env.CI && !LEISTUNG ? "dot" : "list",
  use: {
    baseURL: BASE_URL,
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  projects: LEISTUNG
    ? [
        {
          name: "leistung",
          // The iOS app has no service worker; its precaching would distort
          // the measurements.
          use: { ...devices["iPhone 15"], serviceWorkers: "block" },
          testMatch: LEISTUNG_TESTS,
        },
      ]
    : [
        {
          name: "chromium",
          use: { ...devices["Desktop Chrome"] },
          testIgnore: [MOBILE_TESTS, LEISTUNG_TESTS],
        },
        {
          name: "iphone15",
          use: { ...devices["iPhone 15"] },
          testMatch: MOBILE_TESTS,
        },
      ],
  webServer: {
    command: LEISTUNG
      ? "npm run build -w web && npm exec -w web -- vite preview --port 4173 --strictPort"
      : "npm run start -w web",
    cwd: "..",
    url: BASE_URL,
    // Never measure a server that is already running.
    reuseExistingServer: !process.env.CI && !LEISTUNG,
    timeout: 120_000,
  },
});
