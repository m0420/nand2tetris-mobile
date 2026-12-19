// The editor for touch devices. Deliberately without autocompletion: the app
// saves typing, never thinking.
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands";
import { indentUnit, syntaxHighlighting } from "@codemirror/language";
import {
  Compartment,
  EditorState,
  type Range,
  StateEffect,
  StateField,
  type Text,
  Transaction,
} from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import { classHighlighter } from "@lezer/highlight";
import {
  CompilationError,
  Span,
} from "@nand2tetris/simulator/languages/base.js";
import { Action } from "@nand2tetris/simulator/types";
import { useCallback, useEffect, useRef, useState } from "react";
import { CODEMIRROR_LANGUAGES } from "../languages/codemirror";
import { HighlightType } from "./editor";
import { signal } from "./feedback";
import { allowedParts, PartPicker } from "./part_picker";
import { SYMBOL_BAR_CLEARANCE, SymbolBar } from "./symbolbar";

const setMarks = StateEffect.define<DecorationSet>();

const marks = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(set, transaction) {
    const effect = transaction.effects.find((e) => e.is(setMarks));
    return effect ? effect.value : set.map(transaction.changes);
  },
  provide: (field) => EditorView.decorations.from(field),
});

const clamp = (doc: Text, position: number) =>
  Math.max(0, Math.min(position, doc.length));

/** The range of a highlight, given as a span or as a line number. */
function highlightRange(doc: Text, highlight: Span | number | undefined) {
  if (highlight === undefined) return undefined;
  if (typeof highlight === "number") {
    return highlight >= 1 && highlight <= doc.lines
      ? doc.line(highlight)
      : undefined;
  }
  const from = clamp(doc, highlight.start);
  const to = clamp(doc, highlight.end);
  return from < to ? { from, to } : undefined;
}

function decorate(
  doc: Text,
  highlight: Span | number | undefined,
  highlightType: HighlightType,
  error: CompilationError | undefined,
): DecorationSet {
  const ranges: Range<Decoration>[] = [];
  const mark = (from: number, to: number, cssClass: string) => {
    if (from < to && cssClass) {
      ranges.push(Decoration.mark({ class: cssClass }).range(from, to));
    }
  };
  const line = (position: number, cssClass: string) => {
    const { from } = doc.lineAt(position);
    ranges.push(Decoration.line({ class: cssClass }).range(from));
  };

  const range = highlightRange(doc, highlight);
  if (range) {
    const cssClass =
      highlightType === "error" ? "error-highlight" : "highlight";
    // A line number marks the whole line, so that empty lines show too.
    if (typeof highlight === "number") line(range.from, cssClass);
    else mark(range.from, range.to, cssClass);
  }
  if (error?.span) {
    const from = clamp(doc, error.span.start);
    line(from, "cm-errorLine");
    mark(from, clamp(doc, error.span.end), "cm-errorSpan");
  }
  return Decoration.set(ranges, true);
}

/** Scrolls the editor, never the page, so that `position` is on screen. */
function reveal(view: EditorView, position: number, alwaysRecenter: boolean) {
  view.requestMeasure({
    key: "reveal",
    read: () => view.lineBlockAt(position),
    write: ({ top, bottom, height }) => {
      const scroller = view.scrollDOM;
      const visible =
        top >= scroller.scrollTop &&
        bottom <= scroller.scrollTop + scroller.clientHeight;
      if (alwaysRecenter || !visible) {
        scroller.scrollTop = top - (scroller.clientHeight - height) / 2;
      }
    },
  });
}

export default function CodeMirror({
  value,
  onChange,
  onCursorPositionChange,
  language,
  path,
  error,
  disabled = false,
  highlight,
  highlightType = "highlight",
  alwaysRecenter = true,
  lineNumberTransform,
}: {
  value: string;
  onChange: Action<string>;
  onCursorPositionChange?: (index: number) => void;
  language: string;
  path: string;
  error?: CompilationError;
  disabled?: boolean;
  highlight?: Span | number;
  highlightType?: HighlightType;
  alwaysRecenter?: boolean;
  lineNumberTransform?: (n: number) => string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<EditorView>();
  const [focused, setFocused] = useState(false);
  const [parts, setParts] = useState<string[]>();

  const callbacks = useRef({ onChange, onCursorPositionChange });
  callbacks.current = { onChange, onCursorPositionChange };

  const [config] = useState(() => new Compartment());
  const configure = () => [
    lineNumbers({
      formatNumber: (n) => lineNumberTransform?.(n) ?? String(n),
    }),
    CODEMIRROR_LANGUAGES[language] ?? [],
    EditorState.readOnly.of(disabled),
    EditorView.editable.of(!disabled),
    EditorView.contentAttributes.of({
      "data-testid": `editor-${language}`,
      "aria-label": path,
    }),
  ];

  const createState = () =>
    EditorState.create({
      doc: value,
      extensions: [
        config.of(configure()),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        indentUnit.of("    "),
        syntaxHighlighting(classHighlighter),
        marks,
        EditorView.scrollMargins.of((view) =>
          view.hasFocus ? { bottom: SYMBOL_BAR_CLEARANCE } : null,
        ),
        EditorView.updateListener.of((update) => {
          if (update.focusChanged) setFocused(update.view.hasFocus);
          // Changes coming in through `value` are not the user's.
          const external = update.transactions.some(
            (tr) => tr.annotation(Transaction.addToHistory) === false,
          );
          if (external) return;
          if (update.docChanged) {
            callbacks.current.onChange(update.state.doc.toString());
          }
          if (update.docChanged || update.selectionSet) {
            callbacks.current.onCursorPositionChange?.(
              update.state.selection.main.head,
            );
          }
        }),
      ],
    });

  useEffect(() => {
    const view = new EditorView({
      parent: host.current as HTMLDivElement,
      state: createState(),
    });
    setView(view);
    return () => view.destroy();
  }, []);

  const shownPath = useRef(path);
  useEffect(() => {
    if (!view) return;
    if (shownPath.current !== path) {
      // Another file: start over, so undo cannot bring in the previous one.
      shownPath.current = path;
      view.setState(createState());
      return;
    }
    const before = view.state.doc.toString();
    const after = value.replace(/\r\n?/g, "\n");
    if (before === after) return;
    // Replace only what differs, which leaves the cursor where it was.
    let from = 0;
    while (from < before.length && before[from] === after[from]) from++;
    let end = 0;
    while (
      end < Math.min(before.length, after.length) - from &&
      before[before.length - 1 - end] === after[after.length - 1 - end]
    ) {
      end++;
    }
    view.dispatch({
      changes: {
        from,
        to: before.length - end,
        insert: after.slice(from, after.length - end),
      },
      annotations: Transaction.addToHistory.of(false),
    });
  }, [view, value, path]);

  useEffect(() => {
    view?.dispatch({ effects: config.reconfigure(configure()) });
  }, [view, language, path, disabled, lineNumberTransform]);

  useEffect(() => {
    view?.dispatch({
      effects: setMarks.of(
        decorate(view.state.doc, highlight, highlightType, error),
      ),
    });
  }, [view, value, path, highlight, highlightType, error]);

  // Bring a new highlight into view. Only the editor scrolls, never the page:
  // a running test must not move the screen around.
  const highlightKey =
    typeof highlight === "number"
      ? highlight
      : `${highlight?.start}-${highlight?.end}`;
  useEffect(() => {
    if (!view) return;
    const range = highlightRange(view.state.doc, highlight);
    if (range) reveal(view, range.from, alwaysRecenter);
  }, [view, path, highlightKey]);

  // The text is translated on every keystroke, so a mistake counts only once
  // the learner stops editing: when the focus leaves, or at once for text that
  // is not being edited.
  const editing = focused || parts !== undefined;
  const reported = useRef<string>(undefined);
  useEffect(() => {
    if (!view || !error || editing || reported.current === value) return;
    // Not for a file behind another tab.
    if (view.dom.getClientRects().length === 0) return;
    reported.current = value;
    signal({ type: "compileError" });
    if (error.span) {
      reveal(view, clamp(view.state.doc, error.span.start), false);
    }
  }, [view, error, editing]);

  const revealCursor = useCallback(() => {
    view?.dispatch({
      effects: EditorView.scrollIntoView(view.state.selection.main.head),
    });
  }, [view]);

  const insertPart = (signature: string) => {
    if (!view) return;
    const { from, to } = view.state.selection.main;
    // The cursor goes to the first empty connection; nothing is filled in.
    const connection = signature.indexOf("= ");
    view.dispatch({
      changes: { from, to, insert: signature },
      selection: {
        anchor: from + (connection < 0 ? signature.length : connection + 2),
      },
      userEvent: "input.paste",
      scrollIntoView: true,
    });
    view.focus();
  };

  const openPartPicker = () => {
    // HDL paths are `<project>/<chip>.hdl`.
    const [chip = "", project = ""] = path
      .replace(/\.hdl$/, "")
      .split("/")
      .reverse();
    setParts(allowedParts(project, chip));
  };

  return (
    <>
      <div className="CodeMirror" ref={host} />
      {view && focused && !disabled && (
        <SymbolBar
          view={view}
          language={language}
          onPickPart={openPartPicker}
          onViewportResize={revealCursor}
        />
      )}
      {parts && (
        <PartPicker
          parts={parts}
          onPick={insertPart}
          onClose={() => {
            setParts(undefined);
            view?.focus();
          }}
        />
      )}
    </>
  );
}
