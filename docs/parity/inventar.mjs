// Inventur der Original-Web-IDE als Parity-Checkliste.
//
//   node docs/parity/inventar.mjs                  Liste neu erzeugen, Haken bleiben
//   node docs/parity/inventar.mjs --check          Liste vollständig und gültig?
//   node docs/parity/inventar.mjs --offen [bereich]
//
// Quelle ist der festgeschriebene Original-Stand im Git-Verlauf, nicht der
// Arbeitsbaum: die Liste bleibt gleich, auch wenn die App Code löscht.
// Zum Erzeugen dient @babel/parser (kommt mit Lingui), --check braucht nichts.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const QUELLE = "72ef8b1"; // nand2tetris/web-ide, Release 2026.46.1
const ORDNER = new URL(".", import.meta.url);
const DATEN = new URL("inventar.json", ORDNER);
const LISTE = new URL("CHECKLISTE.md", ORDNER);
const URLS = new URL("../../web/src/urls.tsx", ORDNER);

// Reihenfolge zählt: die erste passende Regel gewinnt. `seite` ist die alte
// Seite in urls.tsx; wird sie entfernt, muss ihr Bereich vollständig sein.
const BEREICHE = [
  { id: "chip", titel: "Hardware Simulator", seite: "chip", muster: /pages\/chip\.|stores\/chip\.|pinout|pin_display|chips\/visualizations/ },
  { id: "cpu", titel: "CPU Emulator", seite: "cpu", muster: /pages\/cpu\.|stores\/cpu\.|imm_memory/ },
  { id: "asm", titel: "Assembler", seite: "asm", muster: /pages\/asm\.|stores\/asm\./ },
  { id: "vm", titel: "VM Emulator", seite: "vm", muster: /pages\/vm\.|stores\/vm\./ },
  { id: "compiler", titel: "Jack Compiler", seite: "compiler", muster: /pages\/compiler\.|stores\/compiler\./ },
  { id: "bitmap", titel: "Bitmap Editor", seite: "bitmap", muster: /bitmap/i },
  { id: "util", titel: "Converter Tool", seite: "util", muster: /pages\/util\./ },
  { id: "about", titel: "About und Startseite", seite: "about", muster: /pages\/(about|home|guides)|ABOUT\.md|markdown\.tsx/ },
  { id: "einstellungen", titel: "Einstellungen", muster: /shell\/settings|App\.context/ },
  { id: "dateien", titel: "Dateien und Speicher", muster: /file_select|zip\.ts|base\.context|stores\/base\/|file_utils|versions\.ts|clean_state/ },
  { id: "editor", titel: "Editor und Sprachen", muster: /shell\/(editor|Monaco|monacoSetup)|\/languages\// },
  { id: "test", titel: "Test-Panel und Laufleiste", muster: /test_panel|tabs\.tsx|panel\.tsx|runbar|difftable|compare\.ts|components\/src\/timer/ },
  { id: "anzeigen", titel: "Speicher, Register, Bildschirm, Tastatur", muster: /components\/src\/(chips\/|table|virtual_scroll|clockface|dialog|inline_edit)|inline_edit/ },
  { id: "rahmen", titel: "Kopfzeile, Fußzeile, Meldungen, Offline", muster: /./ },
];

// Bewusst nicht inventarisiert; steht so auch im Kopf der Liste.
const AUSSEN = [
  { muster: /\/tracking\./, grund: "Telemetrie, laut docs/aufgaben/e1-entschlacken.md entfernt" },
  { muster: /pages\/home\.|pages\/guides\//, grund: "im Original über keine Route erreichbar" },
  { muster: /editor\.mock|\.test\.|setupTests|\/testing\/|\/locales\/|\.d\.ts$/, grund: "nur Tests und Typen" },
  { muster: /(index|urls|App)\.tsx$|preloadError|registerServiceWorker|service-worker|\/sw\/|lingui\.swc|locales\.ts|\/react\.ts$/, grund: "Verdrahtung und Web-Auslieferung; sichtbares Verhalten steht unter „Verhalten“" },
];

// Verhalten, das kein Parser sieht; von Hand aus dem Original belegt.
const VERHALTEN = [
  ["chip", "HDL-Änderungen werden ohne Speichern-Knopf gesichert; mit „Builtin“ ist der Editor schreibgeschützt und nichts wird überschrieben _(pages/chip.tsx)_"],
  ["chip", "Zuletzt gewähltes Projekt und Chip kommen nach Neustart wieder _(stores/chip.store.ts, /chip/project, /chip/chip)_"],
  ["rahmen", "Zuletzt benutztes Werkzeug öffnet beim Start wieder; jede Seite ist per URL erreichbar _(pages/redirect.tsx, urls.tsx)_"],
  ["einstellungen", "Thema „System“ folgt Hell/Dunkel des Geräts; Sprache folgt dem Gerät _(App.tsx)_"],
  ["dateien", "Nach einer neuen Kursdatei-Version werden betroffene Dateien bzw. Tests beim Start erneuert, fehlende Dateien neu angelegt _(versions.ts)_"],
  ["einstellungen", "„Reset browser storage files“ leert auch die Einstellungen und setzt auf Projekt 1, Not _(shell/settings.tsx)_"],
  ["editor", "Editor: Syntaxfarben für HDL, ASM, VM, Jack, TST, CMP _(languages/)_"],
  ["editor", "Editor: Vervollständigung und Bauteil-Schnipsel, auch für eigene Chips _(languages/loader.js, hdl.ts)_"],
  ["editor", "Editor: Suchen/Ersetzen, Rückgängig/Wiederholen, Zeilennummern (Monaco-Bordmittel)"],
  ["editor", "Parse-Fehler wird mit Stelle im Editor markiert und als Fehlertext angezeigt _(shell/editor.tsx, Monaco.tsx)_"],
  ["test", "Testlauf hebt den aktuellen Befehl im Testskript hervor _(shell/test_panel.tsx)_"],
  ["test", "Diff-Tabelle färbt richtige und falsche Zeilen und Zellen und zählt die Vergleichsfehler _(shell/test_panel.tsx)_"],
  ["anzeigen", "Speicheransichten: Zellen direkt editierbar, Format je Speicher umschaltbar (bin, dec, hex, bei ROM/RAM auch asm), aktuelle Adresse hervorgehoben _(chips/memory.tsx)_"],
  ["chip", "Pins: einzelne Bits umschalten, Mehrbit-Pins auch dezimal eingeben, Anzeige dec/bin umschaltbar _(pinout.tsx)_"],
  ["anzeigen", "Aktivierte Hack-Tastatur nimmt echte Tasten samt Pfeil- und Sondertasten an _(chips/keyboard.tsx)_"],
  ["asm", "Assembler: Cursor in Quelle oder Binärcode markiert die zugehörige Zeile der anderen Seite und das Symbol _(pages/asm.tsx)_"],
  ["compiler", "Jack Compiler: eine Registerkarte je Datei, Fehler schon beim Tippen, Compile schreibt .vm-Dateien neben die Quellen _(stores/compiler.store.ts)_"],
  ["util", "Converter: alle fünf Darstellungen (binär, dezimal, unsigned, hex, Hack-ASM) folgen jeder Eingabe _(pages/util.tsx)_"],
  ["bitmap", "Bitmap: Zeichnen und Radieren durch Ziehen, Code entsteht live, Zeichnung und Einstellungen bleiben erhalten _(pages/bitmap.tsx)_"],
  ["rahmen", "Jedes Symbol hat eine Beschriftung (Tooltip) _(shell/Tooltip.tsx)_"],
  ["rahmen", "Benutzbar ohne Netz _(service-worker.ts)_"],
];

const ARTEN = ["Verhalten", "Bedienelement", "Anzeige", "Aktion", "Meldung", "Ereignis", "Gespeichert", "Inhalt"];

const git = (...args) =>
  execFileSync("git", args, {
    cwd: new URL("../..", ORDNER),
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });

const ZEILE = /^- \[( |x|-)\] `([\w-]+)` (.*?)(?: ⇒ (.*))?$/;

function lies() {
  if (!existsSync(LISTE)) return [];
  return readFileSync(LISTE, "utf8").split("\n").flatMap((zeile) => {
    const t = ZEILE.exec(zeile);
    return t ? [{ marke: t[1], id: t[2], notiz: t[4]?.trim() ?? "" }] : [];
  });
}

// ---------------------------------------------------------------- Auslesen

// Gerüst ohne eigene Funktion.
const KEIN_BAUTEIL = /^(Trans|Plural|Suspense|Fragment|ErrorBoundary|Router|Routes|Route|I18nProvider|Icon|Padding|MemoryBlock|MemoryCell|VirtualScroll|TableRow)$|\.Provider$|Router$/;
const BEDIENBAR = new Set(["button", "input", "select", "textarea", "a", "summary", "details", "dialog", "canvas", "label", "form"]);
const MIT_TEXT = new Set(["button", "a", "label", "summary", "select"]);
const MIT_KOPF = new Set(["Panel", "dialog", "Accordian"]);
const ATTRIBUTE = /^(on[A-Z]\w*|data-tooltip|data-testid|aria-label|title|summary|placeholder|type|role|name|value|accept|href|to|min|max|step|disabled|checked|contentEditable|suffix|overrideTooltips|loadTooltip|excludedFormats|header)$/;

const kurz = (s, n = 70) => {
  const eins = s.replace(/\s+/g, " ").replaceAll("`", "'").replaceAll("⇒", "=>").trim();
  return eins.length > n ? `${eins.slice(0, n - 1)}…` : eins;
};

function* kinder(knoten) {
  for (const wert of Object.values(knoten)) {
    for (const k of Array.isArray(wert) ? wert : [wert]) {
      if (k && typeof k.type === "string") yield k;
    }
  }
}

const name = (n) =>
  n.type === "JSXMemberExpression"
    ? `${name(n.object)}.${n.property.name}`
    : (n.name?.name ?? n.name ?? "");

/** Sichtbarer Text unterhalb eines Knotens. */
function sichtbar(knoten) {
  const teile = [];
  const lauf = (k) => {
    if (k.type === "JSXText") teile.push(k.value);
    else if (k.type === "StringLiteral") teile.push(k.value);
    else if (k.type === "TemplateElement") teile.push(k.value.raw);
    else if (k.type === "JSXExpressionContainer") lauf(k.expression);
    else if (k.type !== "JSXAttribute" && k.type !== "JSXOpeningElement") {
      for (const c of kinder(k)) lauf(c);
    }
  };
  for (const c of knoten.children ?? []) lauf(c);
  return teile.map((t) => t.trim()).filter(Boolean).join(" ");
}

function ausDatei(datei, code, parse) {
  const funde = [];
  const baum = parse(code, {
    sourceType: "module",
    plugins: ["typescript", /x$/.test(datei) ? "jsx" : "decorators-legacy"],
  }).program;
  const quelle = (k) => code.slice(k.start, k.end);
  const fund = (art, text, k) =>
    funde.push({ art, text: kurz(text, 220), datei, zeile: k.loc.start.line });

  const konstanten = new Map();
  const merke = (k) => {
    if (k.type === "VariableDeclarator" && k.init?.type === "StringLiteral") {
      konstanten.set(k.id.name, k.init.value);
    }
    for (const c of kinder(k)) merke(c);
  };
  merke(baum);

  const methoden = (objekt, praefix) => {
    for (const p of objekt.properties) {
      const schluessel = p.key?.name ?? p.key?.value;
      if (schluessel) fund("Aktion", `${praefix}${schluessel}()`, p);
    }
  };

  /** Überschrift eines Containers: `header={…}` oder das Kind `<header>`. */
  const kopf = (k) => {
    const attr = k.openingElement.attributes.find((a) => /^(header|summary)$/.test(a.name?.name));
    if (attr?.value) return sichtbar({ children: [attr.value] });
    const suche = (n) => {
      if (n.type === "JSXElement" && name(n.openingElement.name) === "header") return n;
      for (const c of kinder(n)) {
        const treffer = suche(c);
        if (treffer) return treffer;
      }
    };
    const h = suche(k);
    return h ? sichtbar(h) : "";
  };

  const lauf = (k, imLabel = "", imText = false) => {
    let label = imLabel;
    let drin = imText;

    if (k.type === "JSXElement") {
      const tag = name(k.openingElement.name);
      const attribute = k.openingElement.attributes.filter((a) => a.type === "JSXAttribute");
      const bauteil = /^[A-Z]/.test(tag) && !KEIN_BAUTEIL.test(tag);
      const bedienbar =
        BEDIENBAR.has(tag) ||
        attribute.some((a) => /^(on[A-Z]|data-tooltip|data-testid|contentEditable)/.test(name(a)));
      if (tag === "label") label = sichtbar(k);
      // Ein <label> um ein Eingabefeld steht schon beim Feld.
      const huelle = tag === "label" && k.children.some((c) => c.openingElement?.name.name === "input");
      if ((bauteil || bedienbar) && !huelle) {
        const text = MIT_TEXT.has(tag) ? sichtbar(k) : MIT_KOPF.has(tag) ? kopf(k) : "";
        const teile = [];
        if (text) teile.push(`„${kurz(text)}“`);
        else if (label && tag !== "label") teile.push(`„${kurz(label)}“`);
        for (const a of attribute) {
          if (!ATTRIBUTE.test(name(a)) || !a.value) continue;
          // Eine Überschrift aus JSX steht schon als Text da.
          if (name(a) === "header" && /^\s*\{\s*[<(]/.test(quelle(a.value))) continue;
          const roh = a.value.type === "StringLiteral" ? `"${a.value.value}"` : quelle(a.value);
          teile.push(`${name(a)}=${kurz(roh, 50)}`);
        }
        // Versteckte Download-Anker und namenlose Kästen sagen nichts.
        if (teile.length || !/^(a|Panel)$/.test(tag)) {
          fund("Bedienelement", [`<${tag}>`, ...teile].join(" "), k);
        }
      }
      if (MIT_TEXT.has(tag)) drin = true;
      if (tag === "Trans") {
        const text = sichtbar(k);
        if (text && !drin) fund("Anzeige", `„${kurz(text, 100)}“`, k);
        drin = true;
      }
    }

    if (k.type === "JSXText" && !drin && /\p{L}{2}/u.test(k.value)) {
      fund("Anzeige", `„${kurz(k.value, 100)}“`, k);
    }

    // Menüs aus Datenlisten, z. B. die Symbole der Kopfzeile.
    if (k.type === "ObjectProperty" && k.key.name === "tooltip" && k.value.type === "StringLiteral") {
      fund("Bedienelement", `Menüeintrag „${k.value.value}“`, k);
    }
    if (k.type === "CallExpression" && k.callee.name === "headerButtonFromURL") {
      fund("Bedienelement", `Menüeintrag ${quelle(k)}`, k);
    }

    if (k.type === "CallExpression") {
      const ruf = quelle(k.callee);
      const erstes = k.arguments[0];
      const wert = () => konstanten.get(erstes.name) ?? quelle(erstes);
      if (/(^|\.)setStatus$/.test(ruf) && erstes) {
        const text = wert();
        if (!/^(""|status|message)$/.test(text)) fund("Meldung", text, k);
      }
      if (/(addEventListener|addCommand|addAction)$/.test(ruf) && erstes) {
        fund("Ereignis", `${ruf}(${kurz(quelle(erstes))})`, k);
      }
      if (/localStorage\.(get|set|remove)Item$/.test(ruf) && erstes) {
        fund("Gespeichert", `${ruf.split(".").pop()} ${wert()}`, k);
      }
      if (/\bfs\.writeFile$/.test(ruf) && erstes?.type === "StringLiteral") {
        fund("Gespeichert", `fs.writeFile ${erstes.value}`, k);
      }
      if (/[Pp]icker\.select(AllowLocal)?$/.test(ruf) && erstes) {
        fund("Bedienelement", `Dateiauswahl ${quelle(erstes)}`, k);
      }
    }

    if (
      /stores\/\w+\.store\.ts$/.test(datei) &&
      k.type === "VariableDeclarator" &&
      k.id.name === "actions" &&
      k.init?.type === "ObjectExpression"
    ) {
      methoden(k.init, "");
    }

    for (const c of kinder(k)) lauf(c, label, drin);
  };
  lauf(baum);
  return funde;
}

async function erzeuge() {
  const { parse } = await import("@babel/parser");
  const dateien = git("ls-tree", "-r", "--name-only", QUELLE, "--", "web/src", "components/src", "projects/src")
    .split("\n")
    .filter((d) => d && !AUSSEN.some((a) => a.muster.test(d)));

  const funde = [];
  const leer = [];
  for (const datei of dateien) {
    // Inhalte (Chips, Testprogramme, Beispiele) zählen je Datei.
    if (datei.startsWith("projects/src/")) {
      if (/project_\d+\/|samples\//.test(datei) && !/index\.ts$|\.sh$/.test(datei)) {
        funde.push({ art: "Inhalt", text: datei.replace("projects/src/", "").replace(/\.\w+$/, ""), datei, zeile: 1, bereich: "inhalte" });
      }
      continue;
    }
    if (!/\.(tsx?|jsx?)$/.test(datei)) continue;
    const neu = ausDatei(datei, git("show", `${QUELLE}:${datei}`), parse);
    if (neu.length === 0) leer.push(datei);
    funde.push(...neu);
  }

  for (const [bereich, text] of VERHALTEN) {
    funde.push({ art: "Verhalten", text, datei: "", zeile: 0, bereich });
  }

  const zaehler = new Map();
  const posten = funde.map((f) => {
    const bereich = f.bereich ?? BEREICHE.find((b) => b.muster.test(f.datei)).id;
    // Die Kennung hängt nicht an der Zeilennummer.
    const schluessel = `${f.datei}|${f.art}|${f.text}`;
    const n = zaehler.get(schluessel) ?? 0;
    zaehler.set(schluessel, n + 1);
    const hash = createHash("sha1").update(`${schluessel}|${n}`).digest("hex").slice(0, 6);
    return { id: `${bereich}-${hash}`, bereich, ...f };
  });

  return { quelle: QUELLE, posten, ohnePosten: leer };
}

function schreibe({ posten, ohnePosten }) {
  const alt = lies();
  const stand = new Map(alt.map((p) => [p.id, p]));
  const neu = new Set(posten.map((p) => p.id));
  const verloren = alt.filter((p) => !neu.has(p.id) && p.marke !== " ");
  if (verloren.length) {
    throw new Error(`Abgehakte Posten ohne Gegenstück, erst klären: ${verloren.map((p) => p.id).join(", ")}`);
  }

  const zeilen = [
    "# Parity-Checkliste: Original-Web-IDE → App",
    "",
    `Erzeugt von \`inventar.mjs\` aus \`${QUELLE}\`. Posten nicht löschen oder umformulieren, nur abhaken:`,
    "",
    "- `[ ]` offen",
    "- `[x] … ⇒ wo in der App, womit geprüft` (Test oder Screenshot)",
    "- `[-] … ⇒ warum es entfällt` (nur mit Entscheidung des Nutzers oder einer Aufgabendatei)",
    "",
    "Prüfen: `npm run check:parity`. Offenes je Bereich: `node docs/parity/inventar.mjs --offen chip`.",
    "",
    "Nicht inventarisiert: VS-Code-Erweiterung und CLI (nicht Teil der Web-IDE), Aussehen und Layout, sowie",
    ...AUSSEN.map((a) => `- ${a.grund} (\`${a.muster.source.replaceAll("\\", "")}\`)`),
    "",
  ];

  const bereiche = [...BEREICHE, { id: "inhalte", titel: "Inhalte: Chips, Testprogramme, Beispiele" }];
  for (const bereich of bereiche) {
    const eigene = posten.filter((p) => p.bereich === bereich.id);
    if (!eigene.length) continue;
    zeilen.push(`## ${bereich.titel} (\`${bereich.id}\`)`, "");
    for (const art of ARTEN) {
      const liste = eigene.filter((p) => p.art === art);
      if (!liste.length) continue;
      zeilen.push(`### ${art}`, "");
      for (const p of liste) {
        const s = stand.get(p.id);
        const ort = !p.datei || art === "Inhalt" ? "" : ` _(${p.datei.replace(/^(web|components)\/src\//, "")}:${p.zeile})_`;
        const inhalt = ["Verhalten", "Anzeige", "Inhalt"].includes(art) ? p.text : `\`${p.text}\``;
        zeilen.push(`- [${s?.marke ?? " "}] \`${p.id}\` ${inhalt}${ort}${s?.notiz ? ` ⇒ ${s.notiz}` : ""}`);
      }
      zeilen.push("");
    }
  }

  writeFileSync(LISTE, `${zeilen.join("\n")}\n`);
  writeFileSync(DATEN, `${JSON.stringify({ quelle: QUELLE, ohnePosten, posten }, null, 2)}\n`);
  console.log(`${posten.length} Posten, ${ohnePosten.length} Dateien ohne Posten (siehe inventar.json).`);
}

// ------------------------------------------------------------------ Prüfen

function stand() {
  const { posten } = JSON.parse(readFileSync(DATEN, "utf8"));
  const liste = lies();
  return { posten, liste, marke: new Map(liste.map((p) => [p.id, p.marke])) };
}

function pruefe() {
  const { posten, liste, marke } = stand();
  const fehler = [];
  const bekannt = new Set(posten.map((p) => p.id));
  const gesehen = new Set();
  for (const p of liste) {
    if (gesehen.has(p.id)) fehler.push(`${p.id}: doppelt`);
    gesehen.add(p.id);
    if (!bekannt.has(p.id)) fehler.push(`${p.id}: unbekannt`);
    if (p.marke !== " " && !p.notiz) fehler.push(`${p.id}: abgehakt ohne „⇒ Nachweis oder Grund“`);
  }
  for (const id of bekannt) if (!gesehen.has(id)) fehler.push(`${id}: fehlt in CHECKLISTE.md`);

  const urls = readFileSync(URLS, "utf8");
  for (const b of BEREICHE.filter((b) => b.seite)) {
    if (urls.includes(`./pages/${b.seite}"`)) continue;
    const offen = posten.filter((p) => p.bereich === b.id && marke.get(p.id) === " ");
    if (offen.length) {
      fehler.push(`Seite „${b.seite}“ ist aus urls.tsx entfernt, aber ${offen.length} Posten sind offen (--offen ${b.id})`);
    }
  }

  if (fehler.length) {
    console.error(fehler.slice(0, 40).join("\n"));
    console.error(`Parity: ${fehler.length} Fehler.`);
    process.exit(1);
  }
  const offen = liste.filter((p) => p.marke === " ").length;
  console.log(`Parity-Liste vollständig: ${liste.length} Posten, ${offen} offen.`);
}

function offene(bereich) {
  const { posten, marke } = stand();
  if (bereich) {
    for (const p of posten) {
      if (p.bereich === bereich && marke.get(p.id) === " ") {
        console.log(`${p.id}  ${p.art}  ${p.text}${p.datei && `  (${p.datei}:${p.zeile})`}`);
      }
    }
    return;
  }
  for (const b of new Set(posten.map((p) => p.bereich))) {
    const alle = posten.filter((p) => p.bereich === b);
    console.log(`${b.padEnd(14)} ${alle.filter((p) => marke.get(p.id) === " ").length} offen von ${alle.length}`);
  }
}

const [modus, wert] = process.argv.slice(2);
if (modus === "--check") pruefe();
else if (modus === "--offen") offene(wert);
else schreibe(await erzeuge());
