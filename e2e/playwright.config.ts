import { defineConfig, devices } from "@playwright/test";

// Mobile tests live in tests/mobile/ and run only in the iphone15 project.
const MOBILE_TESTS = "**/mobile/**";

// `npm run leistung` sets N2T_LEISTUNG. It runs only tests/leistung/, one test
// at a time, against a fresh production build served by `vite preview`, so
// that no other run includes the measurements.
const LEISTUNG = Boolean(process.env.N2T_LEISTUNG);
const LEISTUNG_TESTS = "**/leistung/**";

// `npm run katalog` sets N2T_KATALOG. It runs only the catalog spec, against a
// fresh production build in mode `katalog` served by `vite preview`; no other
// build includes the catalog.
const KATALOG = Boolean(process.env.N2T_KATALOG);
const KATALOG_TEST = "**/mobile/katalog.spec.ts";

const PREVIEW_PORT = LEISTUNG ? 4173 : KATALOG ? 4174 : undefined;
// `N2T_PORT` lets several checkouts run their tests at the same time.
const DEV_PORT = Number(process.env.N2T_PORT ?? 5173);
const BASE_URL = `http://localhost:${PREVIEW_PORT ?? DEV_PORT}/web-ide/`;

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
    : KATALOG
      ? [
          {
            name: "iphone15",
            // The service worker's precaching would compete with the checks.
            use: { ...devices["iPhone 15"], serviceWorkers: "block" },
            testMatch: KATALOG_TEST,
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
          // Nur die Specs: Daneben liegen ihre Helfer.
          testMatch: `${MOBILE_TESTS}/*.spec.ts`,
          testIgnore: KATALOG_TEST,
        },
      ],
  webServer: {
    command: PREVIEW_PORT
      ? `npm run build -w web -- ${KATALOG ? "--mode katalog" : ""} && npm exec -w web -- vite preview --port ${PREVIEW_PORT} --strictPort`
      : `npm run start -w web -- --port ${DEV_PORT} --strictPort`,
    cwd: "..",
    url: BASE_URL,
    // Never measure a server that is already running.
    reuseExistingServer: !process.env.CI && !PREVIEW_PORT,
    timeout: 120_000,
  },
});
