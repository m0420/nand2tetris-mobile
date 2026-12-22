# Nand2Tetris Web IDE Developer Guide

This guide explains how the repository is built, tested, and organized, for human developers and coding agents alike. [CONTRIBUTING.md](./CONTRIBUTING.md) covers first time setup and the pull request process. [AGENTS.md](./AGENTS.md) adds the few rules that apply only to coding agents. [MANUAL_TESTING.md](./MANUAL_TESTING.md) lists checks that cannot be automated.

## Project Summary

The repository is a TypeScript monorepo of npm workspaces. It implements the full nand2tetris course, from hardware simulation through the operating system, as a browser IDE. GitHub Pages hosts the deployed app at <https://nand2tetris.github.io/web-ide>.

## Toolchain

| Tool | Version | Purpose |
|------|---------|---------|
| Node | 24 or newer | Runtime |
| npm | 10 or newer | Package manager and workspaces |
| TypeScript | ^6.0 | Language, with composite project references |
| Biome | ^2.4 | Formatter and linter |
| Vite | ^7 | Dev server and bundler for `web` |
| Vitest | ^4 | Unit tests for `simulator`, `components`, `web`, and `cli` |
| Playwright | ^1.52 | End to end tests for `web`, Chromium only |

## Package Roles

| Package | Role |
|---------|------|
| `projects/` | Static data: all HDL, ASM, VM, and Jack course files as TypeScript string exports |
| `runner/` | Bridge to the reference Java implementation for conformance testing |
| `simulator/` | Core emulation engine: chip, CPU, VM, assembler, compiler, and test runner |
| `components/` | Shared React components and Immer and RxJS state stores |
| `web/` | Vite single page app hosting all tools; deploys to GitHub Pages |
| `cli/` | `nand2tetris` grading CLI |
| `extension/` | VS Code extension wrapping the same components |
| `e2e/` | Playwright end to end tests for the web app |

## Package Build Order

Each package imports a previous package's `build/` output, so packages build in this order:

```
projects → runner → simulator → components → web
```

`cli` depends on `runner` and `simulator`. `extension` depends on `simulator` and `components`. Neither is part of the default test run.

## Key Commands

Run these from the repository root.

| Command | What it does |
|---------|-------------|
| `npm run check` | Builds the libraries, then checks format, types, and lint |
| `npm run format` | Formats TypeScript sources with Biome and writes the result |
| `npm run fix` | Applies automated Biome lint fixes |
| `npm test` | Runs `npm run build` (which runs `npm run check`), then Vitest in `simulator`, `components`, and `web` |
| `npm test -w <package>` | Runs Vitest in one package without rebuilding its dependencies |
| `npm run build` | Runs `npm run check`, then builds every package in order |
| `npm run watch` | Rebuilds `projects`, `runner`, `simulator`, and `components` on change |
| `npm run start` | Starts the Vite dev server for `web` at <http://localhost:5173/web-ide/> |
| `npm run test:e2e` | Runs the Playwright end to end tests (see below) |

Formatting and linting are fast, so run them after every change.

`npm run check` builds `projects`, `runner`, `simulator`, and `components` before it type checks, because packages reference each other's `build/` output. The build makes the check slow, so a TypeScript language server in an editor gives faster feedback while iterating.

## iOS App

`web/ios/` is a [Capacitor](https://capacitorjs.com) shell around the web build. It needs Xcode.

| Command | What it does |
|---------|-------------|
| `npm run build:ios -w web` | Builds `web/build` for the app: served from `/`, without the service worker |
| `npm run ios:sync -w web` | Builds for the app and copies it into `web/ios/` |

Build the libraries first (`npm run build`), then open `web/ios/App/App.xcodeproj` in Xcode or build it with `xcodebuild`. `N2T_BUNDLE_ID` sets the bundle identifier; the default is `local.nand2tetris.mobile`.

Everything that differs between web and app belongs in `web/src/platform.ts`.

### Unsigned IPA

`npm run ipa -w web` syncs the iOS shell and archives it for a generic iOS device without a signature. It writes `web/build/ios/Nand2Tetris-<version>.ipa`, where the version comes from the root `package.json`. The script removes older `.ipa` files first, so one remains. Nothing is signed: you sign the file with your own distribution certificate and profile, as [docs/mobil/signieren.md](./docs/mobil/signieren.md) describes. Agents never sign it. The only signing they may do is the development build of the [device tests](#device-tests). Certificates and profiles never enter the repository.

```bash
N2T_BUNDLE_ID=local.nand2tetris.mobile npm run ipa -w web
```

The bundle identifier and version reach `xcodebuild` as build settings for that run only. The Xcode project is not changed.

### Device Tests

`npm run geraet -w web` builds the libraries and the app, signs a Debug build with your `Apple Development` certificate, installs it on a paired iPhone 15, and runs the XCUITests in `web/ios/App/AppUITests`. Screenshots, the log and the `.xcresult` land in `web/build/geraet/<time>/` until the next web build empties `web/build`. To select tests, append `-only-testing:`, `-skip-testing:`, `-test-iterations <n>`, or `-run-tests-until-failure`, for example `npm run geraet -w web -- -only-testing:AppUITests/RauchTest`. The script rejects other arguments, so none can replace the bundle ID or the signing identity.

The test app has its own bundle ID, `local.nand2tetris.mobile.uitest`, so an installed app keeps its progress. Launched with `-uitest-reset`, this Debug build erases its data first; no other build does.

Once, on the iPhone, turn on Settings › Developer › Enable UI Automation. During a run the phone must be unlocked. `N2T_DEVICE` picks another device by UDID and `N2T_TEAM_ID` another team.

| Exit code | Meaning |
|---|---|
| `0` | All tests pass |
| `1` | A test or the build failed |
| `2` | The device is not ready: missing, locked, in use, app limit, or signing. Do not retry in a loop |

With a free Apple team, a device holds at most three self-signed apps, and the test needs two of them. The script never removes an app.

## Conventions

- Put unit tests in `src/` beside their source as `*.test.ts` or `*.test.tsx`, not in a separate `tests/` directory.
- In `simulator`, return `Result<T, E>` from `@davidsouther/jiffies` instead of throwing exceptions.
- Define domain languages (HDL, ASM, VM, Jack, TST, and CMP) with Ohm.js grammars in `simulator`.
- Keep state stores in `components/src/stores` free of UI imports, so `web` and `extension` can share them. Stores use `useImmerReducer`.
- Drive tick and tock through the RxJS `Clock` singleton (`Clock.get()`). React components subscribe to it in `useEffect`.
- Wrap user facing text in `web` with Lingui macros, as [Internationalization](#internationalization) describes.
- Use the existing formatter, linter, and test runners. Do not add another.

[README.md](./README.md#architecture) describes the architecture of each subsystem.

## Internationalization

`web` translates its interface with [Lingui](https://lingui.dev) 6. The Lingui configuration is `web/lingui.config.ts`. `components`, `simulator`, and `extension` do not use Lingui, so their strings are not translatable. `components/src/i18n.tsx` is an unused stub.

### Adding a string

- Wrap JSX text in `<Trans>` from `@lingui/react/macro`.
- Wrap strings in attributes, props, and code in the `` t`...` `` macro from `@lingui/core/macro`.
- Do not nest the two. `` <Trans>{t`Choose file`}</Trans> `` copies the whole source file into the catalog as a placeholder comment. Use `<Trans>Choose file</Trans>` instead.
- Do not assign message IDs. The SWC plugin in `web/vite.config.ts` derives each ID from the source text, which serves as the English message.
- Do not hardcode user facing text, such as the "Select local file" button in `web/src/shell/file_select.tsx`.
- In running text of the mobile app, put code names in backticks (`` `out` is the opposite of `in`. ``) and course terms in asterisks (`` not a *pin* of this part ``). Code names are whatever could stand in a file: pins, wires, chip names, keywords, signal values. The terms are Chip, Pin, Bus, Gate, HDL, Test Script, and Compare File. Never mark buttons, titles, or tabs. Show such a message through `markiert()` from `web/src/mobil/ui/markiert.tsx`. The rule holds for the whole app and two tests enforce it: `web/src/mobil/texte.test.ts` checks every sentence in the catalog, and the UI guard (`e2e/tests/mobile/ui_waechter.spec.ts`) fails when a mark is visible on screen. The text test cannot tell chip names such as `Not`, `And`, or `Register`, pin names such as `a` or `in`, or signal values from ordinary words, so mark those by hand.

### Catalogs

No manual step is needed. `npm run start`, `npm run build -w web`, and `npm test -w web` extract the messages into `web/src/locales/<locale>/messages.po` when they start, and the Lingui Vite plugin compiles each catalog when `web/src/locales.ts` imports it. Run `npm run extract -w web` only to inspect the catalogs without starting Vite. `web/src/.gitignore` ignores `web/src/locales/`, so the catalogs are not committed. No check fails on missing translations.

### Translations

The configured locales are `en`, which is the source locale, and `en-PL`, which is a pseudolocale with accented text that helps find strings that are not wrapped. No human translations exist yet. Because git ignores `web/src/locales/`, a translated `.po` file cannot be committed. Contributing a translation first requires changing `web/src/.gitignore` so that the locale's `messages.po` is tracked.

To add a locale, add it to `locales` in `web/lingui.config.ts`, and optionally map it in `fallbackLocales`. `web/src/locales.ts` loads every catalog it finds.

At startup, `web/src/App.tsx` activates `navigator.language`. In browser storage mode, `web/src/shell/settings.tsx` then activates the locale stored in the browser file `/locale`, and writes `en` there when the file is missing. The app has no language picker. A missing translation falls back to the fallback locale or the source text.

## Vitest Cache

Vitest caches transformed files in `node_modules/.vitest-cache` and does not notice new files behind an `import.meta.glob`. When `katalog.test.tsx` fails after a `*.zustaende.tsx` file was added, removed or merged, delete that directory and run the test again.

## End to End Tests

End to end tests live in `e2e/tests/` and run with Playwright against the dev server at <http://localhost:5173/web-ide/>.

| Command | What it does |
|---------|-------------|
| `npm run test:e2e` | Runs every test in CI mode: always starts a fresh dev server and retries failures |
| `npm run test:e2e:smoke` | Runs only the tests tagged `@smoke`, in CI mode |
| `npm test -w e2e` | Runs every test locally, reusing a dev server started with `npm run start` |
| `npm test -w e2e -- --headed` | Runs with a visible browser window |
| `npm test -w e2e -- --ui` | Opens Playwright UI mode for interactive debugging |
| `npm test -w e2e -- --debug` | Runs with the Playwright inspector attached |
| `npm run -w e2e flakes` | Repeats each test 10 times to identify flaky tests |

Append `-- --grep "<pattern>"` to any of these commands to limit which tests run.

Set `N2T_PORT` to run the tests of several checkouts at the same time, for example `N2T_PORT=5181 CI=true npm test -w e2e`. The default port is 5173.

In CI mode, Playwright records a trace when it retries a failed test. View the trace with:

```
npx playwright show-trace e2e/test-results/<test-name>/trace.zip
```

The `@ist` test measures the current mobile state and only writes its screenshots and `docs/mobil/ist/BEFUNDE.md` when `N2T_IST=1` is set, for example `N2T_IST=1 npm test -w e2e -- --grep @ist`; without the variable, a run leaves `docs/` untouched.

Install the Playwright browser once after cloning, and again after upgrading Playwright:

```
npm run playwright:install
```

## Validation Gates

A change is ready for review when both of these commands exit 0:

- `npm run check` reports no format, type, or lint errors.
- `npm test` passes every Vitest suite.

End to end tests are not required for every change, but they must pass before merging a feature that touches the chip simulator UI. A change to desktop storage also requires the manual checks in [MANUAL_TESTING.md](./MANUAL_TESTING.md).
