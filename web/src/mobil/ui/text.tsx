import type { ReactNode } from "react";
import type { Farbe, Typo } from "../theme/tokens.gen";
import stile from "./text.module.css";

/** Typo-Stufen für Fließtext; Code und Ziffern zeigt `Code`. */
export type TextArt = Exclude<Typo, "code" | "code-gutter" | "digits">;

type Inhalt =
  | { zeilen?: never; children: ReactNode }
  // Gekürzter Text braucht den ganzen Wortlaut als `title`.
  | { zeilen: number; children: string };

type TextProps = Inhalt & {
  art?: TextArt;
  farbe?: Farbe;
  als?: "span" | "p" | "h1" | "h2" | "h3";
  /** `false` für Namen: ein Chip-Name wird nie getrennt. */
  trennen?: boolean;
  id?: string;
};

export function Text({
  art = "body",
  farbe,
  als: Element = "span",
  trennen = true,
  id,
  zeilen,
  children,
}: TextProps) {
  return (
    <Element
      id={id}
      className={[
        stile.text,
        stile[art],
        trennen ? "" : stile.ganz,
        zeilen ? stile.gekuerzt : "",
      ].join(" ")}
      style={{
        color: farbe && `var(--farbe-${farbe})`,
        WebkitLineClamp: zeilen,
      }}
      // biome-ignore lint/plugin: S17: offener Befund, docs/mobil/uebergabe/h0-befunde.md
      title={zeilen ? (children as string) : undefined}
    >
      {children}
    </Element>
  );
}
