// What the editor shows for HDL only: the folded header comment of a course
// file and the margin note at an error (docs/design/kapitel-1.md 2.1 and 4).
import { foldEffect } from "@codemirror/language";
import { type EditorState, Transaction } from "@codemirror/state";
import { type EditorView, WidgetType } from "@codemirror/view";
import { t } from "@lingui/core/macro";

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
    row.textContent = header
      ? `1–${header.lines} ▸ ${label}${header.title ? `: ${header.title}` : ""}`
      : "…";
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
  const core = message.replace(/^Line \d+: /, "");
  const rules: [RegExp, (...found: string[]) => string][] = [
    [/^expected .*";"/, () => t`A “;” is missing here.`],
    [
      /^Undefined chip name: (\S+)/,
      (name) => t`There is no part called “${name}”. Part + lists them all.`,
    ],
    [
      /^Undefined pin name: (\S+)/,
      (pin) => t`“${pin}” is not a pin of this part.`,
    ],
    [
      /^Different bus widths: (\S+)\((\w+)\) and (\S+)\((\w+)\)/,
      (left, leftBits, right, rightBits) =>
        t`Widths differ: “${left}” is ${leftBits}-bit, “${right}” is ${rightBits}-bit.`,
    ],
    [
      /^Cannot write to pin (\S+) multiple times/,
      (pin) => t`“${pin}” is written in two places.`,
    ],
    [
      /^Cannot write to input pin (\S+)/,
      (pin) => t`“${pin}” is an input and cannot be written.`,
    ],
    [
      /^Internal pin (\S+) already defined/,
      (wire) => t`Wire “${wire}” is already written elsewhere.`,
    ],
    [
      /^Undefined internal pin name: (\S+)/,
      (wire) => t`Wire “${wire}” is never written.`,
    ],
    [/^Looping wire/, () => t`This wire loops back on itself.`],
    [
      /^Cannot use chip (\S+) to implement itself/,
      (name) => t`${name} cannot contain itself.`,
    ],
    [
      /^Wrong chip name/,
      () => t`The name after “CHIP” must be “${chip}”, like the file.`,
    ],
  ];
  for (const [pattern, text] of rules) {
    const found = core.match(pattern);
    if (found) return text(...found.slice(1));
  }
  return core;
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
    note.textContent = this.short;
    note.setAttribute("aria-expanded", "false");
    note.onmousedown = (event) => event.preventDefault();
    note.onclick = () => {
      const open = note.getAttribute("aria-expanded") !== "true";
      note.setAttribute("aria-expanded", String(open));
      note.textContent = open ? `${this.short}\n${this.full}` : this.short;
      view.requestMeasure();
    };
    return note;
  }

  override ignoreEvent() {
    return true;
  }
}
