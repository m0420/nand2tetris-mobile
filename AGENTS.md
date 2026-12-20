# Agent Instructions

@DEVELOPMENT.md

[DEVELOPMENT.md](./DEVELOPMENT.md) is the developer guide for this repository. Read it first if your tool does not expand the import above. The rules below apply only to coding agents.

- Format, lint, type check, and test only through the `npm run` and `npm test` scripts. Do not invoke `biome`, `tsc`, or `vitest` directly.
- While iterating, use a TypeScript language server for type errors instead of the slow `npm run check`, and run `npm test -w <package>` for the package you changed.
- Do not edit files under any `build/` directory. Change the source and rebuild.
- Do not claim a task is complete until the [validation gates](./DEVELOPMENT.md#validation-gates) pass.
- Mobile app only. The target is the iOS app (iPhone 15). Ignore the legacy web IDE completely: do not fix, polish or test its pages, desktop layout, old shell or styles, and do not run `--project=chromium`. Legacy desktop e2e tests stay in the repository as a reference: do not delete, repair or run them. Other legacy-only tests an app change breaks are deleted with the legacy code they cover, not repaired. The core the app uses (`simulator`, `runner`, `projects`, stores and tools in `components`) is not legacy and stays tested.
