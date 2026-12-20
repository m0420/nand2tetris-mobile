// What the editor shows for HDL only: the folded header comment of a course
// file and the margin note at an error (docs/design/kapitel-1.md 2.1 and 4).
import { foldEffect } from "@codemirror/language";
import { type EditorState, Transaction } from "@codemirror/state";
import { type EditorView, WidgetType } from "@codemirror/view";
import { i18n } from "@lingui/core";
import { t } from "@lingui/core/macro";
import { markierung, zerlege } from "../mobil/ui/markiert";
import { fehlertext } from "../mobil/werkbank/fehlertexte";

/** The comment a file starts with, if it spans several lines. */
export function headerComment(text: string) {
  const comment = text.match(
    /^(?:[ \t]*(?:\/\/.*|\/\*[\s\S]*?\*\/)[ \t]*(?:\n|$))+/,
  )?.[0];
  if (!comment) return undefined;
  const header = comment.replace(/\n$/, "");
  const lines = header.split("\n").length;
  if (lines < 2) return undefined;
  // The first line of the description, as in "Exclusive-or gate:".
  const title = header.match(/\/\*\*[\s*]*([^\n]*?):?[ \t]*(?:\*\/|$)/m)?.[1];
  return { to: header.length, lines, title };
}

/** Folds the header comment away and puts the cursor behind it. */
export function foldHeader(view: EditorView) {
  const header = headerComment(view.state.doc.toString());
  if (!header) return;
  view.dispatch({
    effects: foldEffect.of({ from: 0, to: header.to }),
    selection: { anchor: Math.min(header.to + 1, view.state.doc.length) },
    // Not the learner's doing.
    annotations: Transaction.addToHistory.of(false),
  });
}

/** The row standing in for the folded comment. */
export const headerPlaceholder = {
  preparePlaceholder: (state: EditorState) =>
    headerComment(state.doc.toString()),
  placeholderDOM(
    _view: EditorView,
    unfold: (event: Event) => void,
    header: ReturnType<typeof headerComment>,
  ) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "cm-header-comment";
    const label = t`Header comment`;
    if (header) {
      // Same text as before (tests read it); the range is set apart in the
      // mono face, as the prototype's folded row does.
      const range = document.createElement("span");
      range.className = "cm-header-range";
      range.textContent = `1–${header.lines}`;
      const rest = document.createElement("span");
      rest.textContent = ` ▸ ${label}${header.title ? `: ${header.title}` : ""}`;
      row.append(range, rest);
    } else {
      row.textContent = "…";
    }
    // Keeps the focus, and with it the keyboard, where it is.
    row.onmousedown = (event) => event.preventDefault();
    row.onclick = unfold;
    return row;
  },
};

/**
 * The core's message in plain words. It names the problem and never the
 * solution.
 */
export function marginNote(message: string, chip: string): string {
  const text = fehlertext(message, chip);
  return typeof text === "string" ? text : i18n._(text);
}

/** The marked words of a message as elements; the rest stays text. */
function markierteKnoten(message: string): (Node | string)[] {
  return zerlege(message).map(({ text, art }) => {
    if (art === undefined) return text;
    const { element, klasse } = markierung(art);
    const knoten = document.createElement(element);
    knoten.className = klasse;
    knoten.textContent = text;
    return knoten;
  });
}

/** The note below the faulty line. A tap adds the core's own message. */
export class MarginNote extends WidgetType {
  constructor(
    readonly short: string,
    readonly full: string,
  ) {
    super();
  }

  override eq(other: MarginNote) {
    return other.short === this.short && other.full === this.full;
  }

  override toDOM(view: EditorView) {
    const note = document.createElement("button");
    note.type = "button";
    note.className = "cm-margin-note";
    const kurz = () => markierteKnoten(this.short);
    note.replaceChildren(...kurz());
    note.setAttribute("aria-expanded", "false");
    note.onmousedown = (event) => event.preventDefault();
    note.onclick = () => {
      const open = note.getAttribute("aria-expanded") !== "true";
      note.setAttribute("aria-expanded", String(open));
      note.replaceChildren(...kurz(), ...(open ? [`\n${this.full}`] : []));
      view.requestMeasure();
    };
    return note;
  }

  override ignoreEvent() {
    return true;
  }
}
