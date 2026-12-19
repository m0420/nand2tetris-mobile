# B1-K: Schnittstelle für B1-O und B2 (Zweig mobile/b1k-fortschritt)

Zugriff: `progressStore(fs)` aus `@nand2tetris/components/stores/progress.store` (fs aus BaseContext).

- `data: Observable<ProgressData>`: letzter Stand (nach `load()` und nach jedem Lauf)
- `load(): Promise<ProgressData>`: liest /progress.json neu (beim Öffnen einer Seite aufrufen)
- `events: Observable<ProgressEvent>` (ohne Wiederholung):
  `{type:"testRun",project,file,passed,own}`, `{type:"firstGreen",project,file}`, `{type:"badge",badge:{id,title}}`
- `today(): Day` ("YYYY-MM-DD", Gerätezeit)

Reine Selektoren:
- progress.store: `streak(data,today) -> {current,best}` ("Willkommen zurück": current==0 && best>0),
  `lastWeek(data,today) -> {week,testRuns,learningDays,newGreenFiles}`, `weekStart(day)`
- progress.badges: `fileStatus(data,project,file) -> "open"|"red"|"green"`, `projectComplete(data,project)`,
  `PROJECT_FILES` (Dateien je Projekt, "01".."08","12"), `BADGES` ({id,title,earned}); verdient: `data.badges[id]` = Tag

Datei-Schlüssel: `data.files["01/Not"] = {passed,runs,firstGreen?}`.

Nicht enthalten: "zuletzt geöffnete Datei" (Weiter-Karte, B1-O), "Video gesehen" (B3).
`own:false` (Builtin-Chip, VM-Emulator in 07/08, Assembler außerhalb 06) zählt für Tag und Lauf, ändert keinen Status.
Abzeichentitel sind deutsch; D1 kann über `id` übersetzen.
