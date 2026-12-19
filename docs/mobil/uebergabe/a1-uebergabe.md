# A1: iOS-Hülle, Übergabe

Zweig `mobile/a1-ios-huelle`, Commit `02a00ad` (nicht gepusht, nicht gemergt).

## platform.ts (`web/src/platform.ts`)
- `isNative`, `haptic(kind)`, `share({name, data})`, `pickFiles(accept)`, `setKeyboardAccessoryBarVisible(visible)` (async, Web: nichts).
- `appFiles`: jiffies-`FileSystemAdapter`, Wurzel = `Documents/nand2tetris` (A4: `new FileSystem(appFiles)`, B3: Videos unter `/Videos`). `stat`/`scandir` liefern `mtime`, `mkdir` legt Eltern an und wirft bei vorhandenem Ordner nicht, `writeFile` legt Eltern an, `url(path)` gibt die Adresse für `<video src>`.
- A3: Das Keyboard-Plugin blendet die Formularleiste in der App schon standardmäßig aus.

## Für die Integration
- `package-lock.json` und `web/package.json`: neue Abhängigkeiten (Capacitor 9, @material-symbols/font-400). Nach dem Merge `npm install`, dann `npm run ios:sync -w web`.
- `web/src/pico/pico.scss`: `#root` hat jetzt Safe-Area-Padding und eigenen Hintergrund. A2 sollte unten nichts zusätzlich mit `env(safe-area-inset-bottom)` einrücken.

## Kriterium 9 (Sichtprüfung)
App: /Users/m0420/Library/Developer/Xcode/DerivedData/App-fyhgkmvyotnmjsaduwuecvbjbvmo/Build/Products/Debug-iphonesimulator/App.app (Stand 02a00ad, Bundle-ID local.nand2tetris.mobile, iPhone 15 iOS 26.3.1).
