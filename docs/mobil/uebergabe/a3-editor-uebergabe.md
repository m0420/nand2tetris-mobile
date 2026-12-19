# A3: Mobil-Editor, Übergabe für die Integration

Zweig `mobile/a3-mobil-editor`, Commit `344288b` (nicht gepusht, nicht gemergt).

## Nach dem Merge mit A1 nachzuholen
- iOS-Formularleiste ausblenden. In `web/src/shell/CodeMirror.tsx` bei Fokuswechsel
  (`update.focusChanged`): `setKeyboardAccessoryBarVisible(!update.view.hasFocus)`,
  außerdem beim Unmount wieder `true`.
  Ohne das kann die schwebende Leiste (∧ ∨ ✓) die Symbolleiste verdecken (im iOS-27-Simulator in Safari gesehen).
  In der App danach prüfen.

## Für andere Aufgaben
- `isTouchDevice()` liegt in `web/src/shell/touch.ts`; auf Touch wird Monaco nicht geladen.
- D1: Der Knopf heißt im Code `Part +` (Lingui-Quelle Englisch), deutsch wäre „Teil +“.
- e2e: Playwright nutzt jeden Server auf Port 5173 mit, auch den eines anderen Worktrees.
  `CI=1 … --retries=0` erzwingt einen eigenen Server.
