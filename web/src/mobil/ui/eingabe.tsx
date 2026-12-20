import type { InputHTMLAttributes } from "react";
import stil from "./eingabe.module.css";

export type EingabeProps = {
  /** Name für VoiceOver. */
  label: string;
  wert: string;
  onAenderung: (wert: string) => void;
  /** Beschriftung der Return-Taste der iOS-Tastatur. */
  enterkeyhint: NonNullable<
    InputHTMLAttributes<HTMLInputElement>["enterKeyHint"]
  >;
  /** Return-Taste. Bei „done“ schließt danach die Tastatur. */
  onAbsenden?: () => void;
  platzhalter?: string;
  inputmode?: "text" | "numeric";
  /** Namen und Zahlen aus dem Code in Festbreitenschrift. */
  code?: boolean;
  /** In einer Ebene: Beim Öffnen bekommt dieses Feld den Fokus. */
  autofokus?: boolean;
};

/**
 * Lernschutz: keine Korrektur, keine Vorschläge, keine Großschreibung.
 * Die Return-Taste löst das Formular ab, ohne Tastenbehandlung.
 */
export function Eingabe({
  label,
  wert,
  onAenderung,
  enterkeyhint,
  onAbsenden,
  platzhalter,
  inputmode,
  code,
  autofokus,
}: EingabeProps) {
  return (
    <form
      className={stil.formular}
      onSubmit={(ereignis) => {
        ereignis.preventDefault();
        onAbsenden?.();
        if (enterkeyhint === "done") {
          ereignis.currentTarget.querySelector("input")?.blur();
        }
      }}
    >
      <input
        type="text"
        className={stil.feld}
        data-code={code || undefined}
        data-autofokus={autofokus || undefined}
        aria-label={label}
        value={wert}
        placeholder={platzhalter}
        inputMode={inputmode}
        enterKeyHint={enterkeyhint}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        onChange={(ereignis) => onAenderung(ereignis.target.value)}
      />
    </form>
  );
}
