// What the editor shows for HDL only: the folded header comment of a course
// file and the margin note at an error (docs/design/kapitel-1.md 2.1 and 4).
import { foldEffect, unfoldEffect } from "@codemirror/language";
import {
  type EditorState,
  StateField,
  type Text,
  Transaction,
} from "@codemirror/state";
import { Decoration, EditorView, WidgetType } from "@codemirror/view";
import { i18n } from "@lingui/core";
import { t } from "@lingui/core/macro";
import chevron from "../mobil/assets/symbole/chevR.svg?raw";
import { markierung, zerlege } from "../mobil/ui/markiert";
import { fehlertext } from "../mobil/werkbank/fehlertexte";
import { signal } from "./feedback";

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

type Header = NonNullable<ReturnType<typeof headerComment>>;

/**
 * The card of the header comment, folded or open: a chevron, the lines it
 * spans and its title. A tap folds or unfolds it.
 */
function headerCardDOM(
  header: Header | undefined,
  open: boolean,
  toggle: (event: Event) => void,
) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "cm-header-comment";
  card.setAttribute("aria-expanded", String(open));
  const label = t`Header comment`;
  if (header) {
    // Same text as before (tests read it); the range is set apart in the mono
    // face, as the prototype's folded row does.
    const range = document.createElement("span");
    range.className = "cm-header-range";
    range.textContent = `1–${header.lines}`;
    // The app's own symbol, turned by CSS when open: a text glyph can be
    // missing from the display face.
    const icon = document.createElement("span");
    icon.className = "cm-header-chevron";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = chevron;
    const rest = document.createElement("span");
    rest.textContent = ` ${label}${header.title ? `: ${header.title}` : ""}`;
    card.append(range, icon, rest);
  } else {
    card.textContent = "…";
  }
  // Keeps the focus, and with it the keyboard, where it is.
  card.onmousedown = (event) => event.preventDefault();
  card.onclick = (event) => {
    signal({ type: "press" });
    toggle(event);
  };
  return card;
}

/** The row standing in for the folded comment. */
export const headerPlaceholder = {
  preparePlaceholder: (state: EditorState) =>
    headerComment(state.doc.toString()),
  placeholderDOM: (
    _view: EditorView,
    unfold: (event: Event) => void,
    header: ReturnType<typeof headerComment>,
  ) => headerCardDOM(header, false, unfold),
};

/** The same card above the open comment, so that a tap folds it again. */
class HeaderCard extends WidgetType {
  constructor(readonly header: Header) {
    super();
  }

  override eq(other: HeaderCard) {
    return (
      other.header.to === this.header.to &&
      other.header.lines === this.header.lines &&
      other.header.title === this.header.title
    );
  }

  override toDOM(view: EditorView) {
    return headerCardDOM(this.header, true, () =>
      view.dispatch({
        effects: foldEffect.of({ from: 0, to: this.header.to }),
        // Not the learner's doing.
        annotations: Transaction.addToHistory.of(false),
      }),
    );
  }

  override ignoreEvent() {
    return true;
  }
}

function headerCards(doc: Text, folded: boolean) {
  const header = folded ? undefined : headerComment(doc.toString());
  return {
    folded,
    decorations: header
      ? Decoration.set(
          Decoration.widget({
            widget: new HeaderCard(header),
            block: true,
            side: -1,
          }).range(0),
        )
      : Decoration.none,
  };
}

/** Shows the card above the header comment while it is open. */
export const headerCard = StateField.define<ReturnType<typeof headerCards>>({
  create: (state) => headerCards(state.doc, false),
  update(value, transaction) {
    let folded = value.folded;
    for (const effect of transaction.effects) {
      if (effect.is(foldEffect) && effect.value.from === 0) folded = true;
      if (effect.is(unfoldEffect) && effect.value.from === 0) folded = false;
    }
    if (!transaction.docChanged && folded === value.folded) return value;
    return headerCards(transaction.newDoc, folded);
  },
  provide: (field) =>
    EditorView.decorations.from(field, (value) => value.decorations),
});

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
