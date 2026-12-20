# A2 (Mobil-Layout) – Hinweise für Nachbaraufgaben
Zweig `mobile/a2-mobil-layout` (nicht gepusht, nicht gemergt).

- **A1:** `web/src/App.tsx` geändert (DockContext, `div.dock`, `<TabBar/>`, Import `shell/mobile.scss`) – möglicher Merge-Konflikt. Safe Areas (Notch, Home-Balken) sind NICHT behandelt; betroffen sind `#root`, `.tabbar` und im Querformat die Seitenleisten.
- **A3:** Der Editor füllt sein Panel (`article.panel.editor > main`). Die Wischgeste ignoriert Elemente, die selbst horizontal scrollen (CodeMirror-Scroller bekommt das gratis); Monaco scrollt nicht nativ, dort wechselt ein Wisch das Panel. `e2e/tests/mobile/layout.spec.ts` sucht `.monaco-editor` bzw. `textarea[data-testid^="editor-"]` und schließt `.monaco-editor` von Überlauf-Prüfungen aus – bei CodeMirror anpassen.
- Laufknöpfe neuer Panels: in `<Dock>` aus `web/src/shell/segments.tsx` legen.
