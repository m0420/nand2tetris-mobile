// The iOS build ships no Google Analytics. vite.config.ts aliases react-ga4 to
// this module in `--mode ios`, so the library is not bundled. tracking.tsx
// still returns early on native, so these calls are never reached there.
const ReactGA = {
  initialize: () => undefined,
  send: () => undefined,
  event: () => undefined,
};

export default ReactGA;
