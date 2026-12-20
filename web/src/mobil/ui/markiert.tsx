// Hervorhebung im Fließtext (docs/aufgaben/d1-sprache.md, Stufe 1): Code-Namen
// stehen in den Meldungen in Backticks, Fachbegriffe in Sternchen.
import type { ReactNode } from "react";
import { HdlLanguage } from "../../languages/hdl";
import stile from "./markiert.module.css";

export type MarkArt = "keyword" | "chip" | "wert" | "pin" | "begriff";

export interface Stueck {
  text: string;
  art?: MarkArt;
}

// Ein Begriff besteht nur aus Wörtern: So bleibt „"*" or "/*"“ aus einer
// Meldung des Kerns Text.
const MARKE = /`([^`]+)`|\*(\p{L}(?:[\p{L} -]*\p{L})?)\*/gu;
const WERT = /^(true|false|-?\d+|0x[\dA-F]+|\[?\d+(\.\.\d+)?\]?)$/;

function codeArt(name: string): MarkArt {
  if (HdlLanguage.keywords.includes(name)) return "keyword";
  if (HdlLanguage.chips.includes(name)) return "chip";
  return WERT.test(name) ? "wert" : "pin";
}

/** Zerlegt eine Meldung in Text und Markiertes, ohne die Marken. */
export function zerlege(text: string): Stueck[] {
  const stuecke: Stueck[] = [];
  let ende = 0;
  for (const fund of text.matchAll(MARKE)) {
    const [ganz, code, begriff] = fund;
    if (fund.index > ende) {
      stuecke.push({ text: text.slice(ende, fund.index) });
    }
    stuecke.push(
      code === undefined
        ? { text: begriff, art: "begriff" }
        : { text: code, art: codeArt(code) },
    );
    ende = fund.index + ganz.length;
  }
  if (ende < text.length) stuecke.push({ text: text.slice(ende) });
  return stuecke;
}

/** Das Element zu einer Art, auch für Stellen, die DOM selbst bauen. */
export function markierung(art: MarkArt) {
  return art === "begriff"
    ? { element: "b" as const, klasse: stile.begriff }
    : { element: "code" as const, klasse: `${stile.code} ${stile[art]}` };
}

/** Eine übersetzte Meldung mit Hervorhebung, als Inhalt von `<Text>`. */
export function markiert(text: string): ReactNode {
  // Ein einziges Element: In einem Flex-Knopf bliebe der Satz sonst kein Satz.
  return (
    <span>
      {zerlege(text).map(({ text: inhalt, art }, i) => {
        if (art === undefined) return inhalt;
        const { element: Element, klasse } = markierung(art);
        return (
          <Element key={i} className={klasse}>
            {inhalt}
          </Element>
        );
      })}
    </span>
  );
}
