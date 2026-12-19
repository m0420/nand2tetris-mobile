import { defineConfig, devices } from "@playwright/test";

// Mobile tests live in tests/mobile/ and run only in the iphone15 project.
const MOBILE_TESTS = "**/mobile/**";

export default defineConfig({
  testDir: "tests",
  retries: process.env.CI ? 3 : 0,
  timeout: 60_000,
  reporter: process.env.CI ? "dot" : "list",
  use: {
    baseURL: "http://localhost:5173/web-ide/",
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      testIgnore: MOBILE_TESTS,
    },
    {
      name: "iphone15",
      use: { ...devices["iPhone 15"] },
      testMatch: MOBILE_TESTS,
    },
  ],
  webServer: {
    command: "npm run start -w web",
    cwd: "..",
    url: "http://localhost:5173/web-ide/",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
