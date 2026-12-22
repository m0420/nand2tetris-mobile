// Zahlen eingeben ohne die iOS-Tastatur: Die kennt weder Minus noch
// Hex-Ziffern. Was die Eingabe bedeutet, sagt `lies`.
import { useLingui } from "@lingui/react/macro";
import { useState } from "react";
import { signal } from "../../shell/feedback";
import { Blatt } from "../ebenen/blatt";
import fokus from "./fokus.module.css";
import { markiert } from "./markiert";
import stile from "./zahlenblock.module.css";

export type Format = "dez" | "hex" | "bin";

export type Gelesen =
  | { art: "wert"; wert: number }
  | { art: "leer" | "ungueltig" }
  /** `grenze` steht schon im Format der Eingabe. */
  | { art: "zu-gross" | "zu-klein"; grenze: string };

export interface ZahlenblockProps {
  offen: boolean;
  titel: string;
  format: Format;
  /** Der jetzige Wert, steht blass da, bis getippt wird. */
  alt: string;
  lies: (text: string) => Gelesen;
  onFertig: (wert: number) => void;
  onSchliessen: () => void;
}

/** Länger als ein Wort mit 16 Bit tippt niemand mit Absicht. */
const LAENGE = 16;

const LOESCHEN = "⌫";
const VORZEICHEN = "±";

// Jede Reihe füllt vier Spalten; dahinter steht „Fertig“.
const TASTEN: Record<Format, string> = {
  dez: `789${LOESCHEN}456${VORZEICHEN}1230`,
  hex: `ABCD789E456F1230${LOESCHEN}`,
  bin: `01${LOESCHEN}`,
};
/** Spalten, die „Fertig“ in der letzten Reihe bleiben. */
const FERTIG: Record<Format, 3 | 4> = { dez: 4, hex: 3, bin: 4 };

export function Zahlenblock({
  offen,
  titel,
  onSchliessen,
  ...rest
}: ZahlenblockProps) {
  return (
    <Blatt
      id="zahlenblock"
      offen={offen}
      titel={titel}
      schliessKnopf="abbrechen"
      onSchliessen={onSchliessen}
    >
      {/* Erst mit dem Blatt da: Jedes Öffnen beginnt leer. */}
      <Tasten {...rest} />
    </Blatt>
  );
}

function Tasten({
  format,
  alt,
  lies,
  onFertig,
}: Pick<ZahlenblockProps, "format" | "alt" | "lies" | "onFertig">) {
  const { t } = useLingui();
  const [text, setText] = useState("");
  const gelesen = lies(text);
  const grenze = "grenze" in gelesen ? gelesen.grenze : "";

  const tippe = (taste: string) => {
    signal({ type: "key" });
    setText((bisher) => {
      if (taste === LOESCHEN) return bisher.slice(0, -1);
      if (taste === VORZEICHEN) {
        return bisher.startsWith("-") ? bisher.slice(1) : `-${bisher}`;
      }
      return bisher.length < LAENGE ? bisher + taste : bisher;
    });
  };

  const name = (taste: string) =>
    taste === LOESCHEN
      ? t`Delete`
      : taste === VORZEICHEN
        ? t`Toggle sign`
        : undefined;

  return (
    <div className={stile.block}>
      <output className={stile.anzeige} aria-label={t`Value`}>
        <span className={stile.zahl} data-leer={text === "" || undefined}>
          {text === "" ? alt : text}
        </span>
        <span className={stile.hinweis}>
          {gelesen.art === "zu-gross" && markiert(t`at most \`${grenze}\``)}
          {gelesen.art === "zu-klein" && markiert(t`at least \`${grenze}\``)}
        </span>
      </output>
      <div className={stile.tasten} data-tasten>
        {Array.from(TASTEN[format], (taste) => (
          <button
            key={taste}
            type="button"
            className={`${stile.taste} ${fokus.ring}`}
            // ⌫ allein füllte in der kurzen Reihe nur eine Spalte.
            data-breit={format === "bin" && taste === LOESCHEN ? 2 : undefined}
            aria-label={name(taste)}
            onClick={() => tippe(taste)}
          >
            {taste}
          </button>
        ))}
        <button
          type="button"
          className={`${stile.taste} ${stile.fertig} ${fokus.ring}`}
          data-breit={FERTIG[format]}
          disabled={gelesen.art !== "wert"}
          onClick={() => {
            if (gelesen.art !== "wert") return;
            signal({ type: "press" });
            onFertig(gelesen.wert);
          }}
        >
          {t`Done`}
        </button>
      </div>
    </div>
  );
}
