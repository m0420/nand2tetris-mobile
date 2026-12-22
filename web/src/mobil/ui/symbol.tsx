import styles from "./symbol.module.css";

// Die Namen spiegeln die Dateien in assets/symbole/. assets.test.ts prüft, dass
// beide Listen gleich sind; ein Name ohne Datei oder umgekehrt schlägt dort fehl.
export const SYMBOL_NAMEN = [
  "chevL",
  "chevR",
  "expand",
  "fit",
  "lock",
  "collapse",
  "more",
  "play",
  "check",
  "undo",
  "redo",
  "indent",
  "kbdDown",
  "plus",
  "chip",
  "book",
  "person",
  "flame",
  "trash",
  "copy",
  "text",
  "graph",
  "step",
  "restart",
  "video",
  "flask",
  "share",
  "seal",
  "cloud",
  "globe",
  "tool",
  "takt",
  "pause",
  "close",
  "search",
  "comment",
  "arrowUp",
  "arrowDown",
  "outdent",
  "folder",
] as const;

export type SymbolName = (typeof SYMBOL_NAMEN)[number];
export type SymbolGroesse = "klein" | "normal" | "tab";

const DATEIEN = import.meta.glob("../assets/symbole/*.svg", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function svgVon(name: SymbolName): string {
  const svg = DATEIEN[`../assets/symbole/${name}.svg`];
  if (svg === undefined) throw new Error(`Symbol ohne Datei: ${name}`);
  return svg;
}

type Props = {
  name: SymbolName;
  groesse?: SymbolGroesse;
  // Ohne label ist das Symbol für Hilfstechnik verborgen. Mit label sagt es, was es bedeutet.
  label?: string;
};

// Der SVG-Inhalt stammt aus den eigenen Dateien dieses Repositorys, nicht aus Eingaben.
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
export function Symbol({ name, groesse = "normal", label }: Props) {
  return (
    <span
      className={`${styles.symbol} ${styles[groesse]}`}
      role={label === undefined ? undefined : "img"}
      aria-label={label}
      aria-hidden={label === undefined ? true : undefined}
      dangerouslySetInnerHTML={{ __html: svgVon(name) }}
    />
  );
}
