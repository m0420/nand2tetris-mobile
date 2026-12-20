// Belegt die Regeln aus biome/regeln/ mit den Beispielen aus biome/beispiele/.
//
// sNN-schlecht.*: Jede mit FUND markierte Zeile meldet Regel SNN, keine andere
// Zeile meldet etwas. Alle anderen Dateien melden nichts.
//
// Gezählt werden nur Meldungen der Plugins; die übrigen Lint-Regeln prüft
// npm run check:lint am echten Code.
//
// Die Beispiele laufen mit der echten biome.json in einem Ordner außerhalb des
// Projekts, weil das Projekt selbst sie vom Lint ausnimmt.
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const rules = Array.from({ length: 17 }, (_, i) => `S${i + 1}`);
const biome = createRequire(import.meta.url).resolve(
  "@biomejs/biome/bin/biome",
);

const work = realpathSync(mkdtempSync(join(tmpdir(), "biome-regeln-")));
let files;
let run;
try {
  cpSync(join(root, "biome.json"), join(work, "biome.json"));
  cpSync(join(root, "biome/regeln"), join(work, "biome/regeln"), {
    recursive: true,
  });
  cpSync(join(root, "biome/beispiele/src"), join(work, "src"), {
    recursive: true,
  });
  files = readdirSync(join(work, "src"), {
    recursive: true,
    withFileTypes: true,
  })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const path = join(entry.parentPath, entry.name);
      return {
        name: relative(work, path),
        lines: readFileSync(path, "utf8").split("\n"),
        found: [],
      };
    });
  run = spawnSync(
    process.execPath,
    [
      biome,
      "lint",
      "--colors=off",
      "--reporter=github",
      "--max-diagnostics=none",
    ],
    { cwd: work, encoding: "utf8" },
  );
} finally {
  rmSync(work, { recursive: true, force: true });
}

const failures = [];
const output = `${run.stdout}${run.stderr}`;
for (const [, path, line, message] of output.matchAll(
  /^::\w+ title=plugin,file=([^,]+),line=(\d+),[^\n]*?::(.*)$/gm,
)) {
  const file = files.find((f) => path.endsWith(f.name));
  if (file) file.found.push({ line: Number(line), message });
  else failures.push({ rule: null, text: `${path}: ${message}` });
}

for (const file of files) {
  const bad = basename(file.name).match(/^s(\d+)-schlecht\./);
  const own = basename(file.name).match(/^s(\d+)-/);
  const rule = own ? `S${Number(own[1])}` : null;
  const expected = bad
    ? file.lines.flatMap((text, i) => (text.includes("FUND") ? [i + 1] : []))
    : [];
  const fail = (text) => failures.push({ rule, text: `${file.name}: ${text}` });
  if (bad && expected.length === 0) fail("keine Zeile mit FUND markiert");
  for (const line of expected) {
    if (!file.found.some((f) => f.line === line)) {
      fail(`Zeile ${line} meldet nichts`);
    }
  }
  for (const { line, message } of file.found) {
    if (!expected.includes(line) || !message.startsWith(`${rule}:`)) {
      fail(`Zeile ${line} meldet unerwartet "${message}"`);
    }
  }
}

for (const rule of rules) {
  for (const kind of ["schlecht", "gut"]) {
    const prefix = `s${rule.slice(1).padStart(2, "0")}-${kind}.`;
    if (!files.some((f) => basename(f.name).startsWith(prefix))) {
      failures.push({ rule, text: `${prefix}* fehlt` });
    }
  }
}

for (const rule of rules) {
  const own = failures.filter((f) => f.rule === rule);
  console.log(`${own.length === 0 ? "ok" : "FEHLER"} ${rule}`);
  for (const { text } of own) console.log(`  ${text}`);
}
for (const { rule, text } of failures) {
  if (!rules.includes(rule)) console.log(`FEHLER ${text}`);
}
if (failures.length > 0 && !output.includes("title=plugin")) console.log(output);
process.exit(failures.length === 0 ? 0 : 1);
