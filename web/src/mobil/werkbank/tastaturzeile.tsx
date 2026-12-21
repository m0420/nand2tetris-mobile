// Die Tastaturzeile des HDL-Editors (kapitel-1.md 2.2). Lernschutz: Sie
// schreibt nur, was man antippt. Ihre Namen sind die der Vervollständigung
// (shell/vervollstaendigung.ts): dieselbe Liste, nie nach Passung sortiert.
import { insertBracket } from "@codemirror/autocomplete";
import { indentLess, indentMore, redo, undo } from "@codemirror/commands";
import type { EditorState, TransactionSpec } from "@codemirror/state";
import type { Command } from "@codemirror/view";
import { t } from "@lingui/core/macro";
import { useEffect } from "react";
import { setKeyboardAccessoryBarVisible } from "../../platform";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Tastaturzeile } from "../ui/tastaturzeile";
import { Taste, Trenner } from "../ui/taste";

/**
 * Die eigenen Pins in Dateireihenfolge, dann die eigenen Drahtnamen in der
 * Reihenfolge ihres ersten Auftretens, dann die Konstanten. Hängt allein am
 * Text, nie an der Cursorstelle, und hält halb getippten Text aus.
 */
export function namen(quelltext: string): string[] {
  const code = quelltext.replace(/\/\*[\s\S]*?(\*\/|$)|\/\/.*/g, " ");
  // Eine Pinliste endet am `;`, spätestens am nächsten Abschnitt.
  const listen = code.matchAll(
    /\b(?:IN|OUT)\b((?:(?!\b(?:IN|OUT|PARTS)\b)[^;{}:])*)/g,
  );
  const pins = [...listen].flatMap(([, liste]) =>
    liste
      .split(",")
      .flatMap((pin) => pin.match(/^\s*([a-zA-Z_]\w*)/)?.[1] ?? []),
  );
  const draehte = [...code.matchAll(/=[ \t]*([a-zA-Z_]\w*)/g)].map(
    ([, n]) => n,
  );
  const konstanten = ["true", "false"];
  return [
    ...new Set(
      [...pins, ...draehte].filter((name) => !konstanten.includes(name)),
    ),
    ...konstanten,
  ];
}

const PLATZHALTER = "//// Replace this comment with your code.";
const EINZUG = "    ";

/**
 * Setzt ein Bauteil mit leeren Anschlüssen ein: das erste an die Stelle der
 * Platzhalterzeile der Vorlage, jedes weitere unter die Cursorzeile.
 */
export function bauteilEinsetzen(
  state: EditorState,
  signatur: string,
): TransactionSpec {
  let platz: { from: number; to: number; insert: string } | undefined;
  for (let n = 1; n <= state.doc.lines && !platz; n++) {
    const zeile = state.doc.line(n);
    if (zeile.text.trim() === PLATZHALTER) {
      platz = { from: zeile.from, to: zeile.to, insert: EINZUG + signatur };
    }
  }
  if (!platz) {
    const zeile = state.doc.lineAt(state.selection.main.head);
    const einzug = zeile.text.trim()
      ? (zeile.text.match(/^\s*/)?.[0] ?? "")
      : EINZUG;
    platz = { from: zeile.to, to: zeile.to, insert: `\n${einzug}${signatur}` };
  }
  // Der Cursor steht im ersten leeren Anschluss; ausgefüllt wird nichts.
  const anschluss = platz.insert.indexOf("= ");
  return {
    changes: platz,
    selection: {
      anchor:
        platz.from + (anschluss < 0 ? platz.insert.length : anschluss + 2),
    },
    userEvent: "input.paste",
    scrollIntoView: true,
  };
}

/** Schreibt wie die Tastatur; `zurueck` lässt den Cursor in einem Paar. */
const schreibe =
  (text: string, zurueck = 0): Command =>
  (view) => {
    const { from, to } = view.state.selection.main;
    view.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: from + text.length - zurueck },
      userEvent: "input.type",
      scrollIntoView: true,
    });
    return true;
  };

/**
 * Ein Klammerpaar, wie beim Tippen: Ein später getipptes Gegenstück überspringt
 * es, und eine Auswahl wird umschlossen.
 */
const paar =
  (auf: string, zu: string): Command =>
  (view) => {
    const vorgang = insertBracket(view.state, auf);
    if (!vorgang) return schreibe(auf + zu, 1)(view);
    view.dispatch(vorgang);
    return true;
  };

const schliesseTastatur: Command = (view) => {
  view.contentDOM.blur();
  return true;
};

const zeichen = () => [
  { kappe: "( )", label: t`Parentheses`, befehl: paar("(", ")") },
  { kappe: "=", label: t`Equals sign`, befehl: schreibe("=") },
  { kappe: ",", label: t`Comma`, befehl: schreibe(",") },
  { kappe: ";", label: t`Semicolon`, befehl: schreibe(";") },
  { kappe: "[ ]", label: t`Square brackets`, befehl: paar("[", "]") },
  { kappe: "..", label: t`Two dots`, befehl: schreibe("..") },
  { kappe: "{ }", label: t`Braces`, befehl: paar("{", "}") },
];

export function WerkbankTastaturzeile({
  namen,
  ausfuehren,
  onBauteil,
  onNaechster,
  onTesten,
}: {
  namen: string[];
  /** Wendet den Befehl auf den Editor an. */
  ausfuehren: (befehl: Command) => void;
  onBauteil: () => void;
  /** Springt zum nächsten leeren Anschluss; fehlt, wo keiner wartet. */
  onNaechster?: () => void;
  /** Fehlt außerhalb der Werkbank. Der Test schließt die Tastatur. */
  onTesten?: () => void;
}) {
  // Die iOS-Formularleiste nähme über der Zeile noch eine zweite Höhe weg.
  useEffect(() => {
    void setKeyboardAccessoryBarVisible(false);
    return () => void setKeyboardAccessoryBarVisible(true);
  }, []);

  // Erst die Tastatur schließen, sonst bleibt das Ergebnis verdeckt.
  const teste =
    onTesten &&
    (() => {
      ausfuehren(schliesseTastatur);
      onTesten();
    });

  return (
    <Tastaturzeile
      label={t`Keyboard row`}
      anfang={
        <Taste
          label={t`Part +`}
          wort={t`Part`}
          kappe={<Symbol name="plus" />}
          onDruck={onBauteil}
        />
      }
      ende={
        <Taste
          label={t`Hide keyboard`}
          kappe={<Symbol name="kbdDown" />}
          marke={onTesten && <Symbol name="play" groesse="klein" />}
          onDruck={() => ausfuehren(schliesseTastatur)}
          onLang={teste}
        />
      }
    >
      {onNaechster && (
        <Taste label={t`Next pin`} kappe="⇥" onDruck={onNaechster} />
      )}
      {zeichen().map(({ kappe, label, befehl }) => (
        <Taste
          key={kappe}
          label={label}
          kappe={kappe}
          onDruck={() => ausfuehren(befehl)}
        />
      ))}
      <Trenner />
      {namen.map((name) => (
        <Taste
          key={name}
          label={name}
          kappe={name}
          onDruck={() => ausfuehren(schreibe(name))}
        />
      ))}
      <Trenner />
      <Taste
        label={t`Undo`}
        kappe={<Symbol name="undo" />}
        onDruck={() => ausfuehren(undo)}
      />
      <Taste
        label={t`Redo`}
        kappe={<Symbol name="redo" />}
        onDruck={() => ausfuehren(redo)}
      />
      <Taste
        label={t`Indent`}
        kappe={<Symbol name="indent" />}
        onDruck={() => ausfuehren(indentMore)}
        onLang={() => ausfuehren(indentLess)}
      />
      <Taste
        nurAx
        label={t`Outdent`}
        kappe="⇤"
        onDruck={() => ausfuehren(indentLess)}
      />
      {teste && (
        <Taste label={t`Test`} kappe={<Symbol name="play" />} onDruck={teste} />
      )}
    </Tastaturzeile>
  );
}
