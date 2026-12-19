# A4-K → A4-O: Spiegel anbinden

Zweig `mobile/a4k-spiegel`, Commit `bf2ca9b`.

## Schnittstelle (`components/src/stores/mirror.ts`)

```ts
const mirror = platform.appFiles
  ? await MirrorFileSystemAdapter.open(new FileSystem(platform.appFiles)) // VOR dem ersten Render
  : undefined;
// in App: const baseContext = useBaseContext(mirror);
```

- `open` muss fertig sein, bevor React rendert: `web/src/versions.ts` liest `localStorage.version` vor dem ersten Dateizugriff. `open` stellt Dateien und diesen Schlüssel wieder her; liefe es später, würden alte Migrationen Projekt 4, 6, 7, 8 mit Vorlagen überschreiben. `open` wirft nie.
- `mirror` muss über die Laufzeit dasselbe Objekt bleiben.
- Status, Fehlermeldung und Flush beim Wechsel in den Hintergrund erledigt `useBaseContext`.

## Was der `FileSystemAdapter` hinter `platform.appFiles` können muss

- Pfade wie `/projects/01/And.hdl`; Wurzel = `Documents/nand2tetris` (also dort einhängen).
- `writeFile`: UTF-8, fehlende Elternordner anlegen (`recursive: true`).
- `scandir`: Einträge mit `name`, `isFile()`, `isDirectory()`. Fehler = „Spiegel nicht lesbar“ (dann wird nichts gespiegelt).
- `mkdir(path)`: Ordner samt Eltern anlegen; darf werfen, wenn er existiert.
- `readFile`: UTF-8.
- `stat`: zusätzlich `mtime` in ms seit 1970 (Capacitor `Filesystem.stat().mtime`). Ohne `mtime` gewinnt bei Konflikt die noch nicht gespiegelte App-Änderung.
- `rm`, `readdir`, `copyFile`: ruft der Spiegel nie auf.

## Verhalten, das A4-O kennen sollte

- Gespiegelt wird nur `/projects/**`; dazu `/projects/.version`. Punkt-Dateien werden beim Wiederherstellen ignoriert.
- Änderungen aus der Dateien-App werden nur beim App-Start übernommen.
- Import in den Einstellungen: über `fs.writeFile` aus dem BaseContext schreiben, dann wird mitgespiegelt.
