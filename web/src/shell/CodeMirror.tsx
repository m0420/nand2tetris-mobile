// The editor. The only help is what saves typing, never thinking: the
// completion of vervollstaendigung.ts, and the keyboard row.
import {
  acceptCompletion,
  autocompletion,
  closeBrackets,
  closeCompletion,
  hasNextSnippetField,
  nextSnippetField,
  prevSnippetField,
} from "@codemirror/autocomplete";
import {
  deleteCharBackward,
  history,
  insertNewlineAndIndent,
  redo,
  undo,
} from "@codemirror/commands";
import {
  bracketMatching,
  codeFolding,
  foldedRanges,
  indentUnit,
  syntaxHighlighting,
  unfoldEffect,
} from "@codemirror/language";
import {
  Compartment,
  countColumn,
  EditorSelection,
  EditorState,
  type Range,
  RangeSet,
  StateEffect,
  StateField,
  type Text,
  Transaction,
} from "@codemirror/state";
import {
  type Command,
  Decoration,
  type DecorationSet,
  EditorView,
  GutterMarker,
  gutterLineClass,
  keymap,
  lineNumbers,
  tooltips,
} from "@codemirror/view";
import { classHighlighter } from "@lezer/highlight";
import type { ProgressData } from "@nand2tetris/components/stores/progress.store.js";
import {
  CompilationError,
  Span,
} from "@nand2tetris/simulator/languages/base.js";
import { Action } from "@nand2tetris/simulator/types";
import {
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { createPortal, flushSync } from "react-dom";
import { CODEMIRROR_LANGUAGES } from "../languages/codemirror";
import { useGeste } from "../mobil/ebenen/use_geste";
import { useVerdeckt } from "../mobil/ebenen/use_verdeckt";
import { BauteilBlatt } from "../mobil/werkbank/bauteil_blatt";
import { SuchBlatt } from "../mobil/werkbank/such_blatt";
import { naechster, treffer } from "../mobil/werkbank/suche";
import {
  bauteilEinsetzen,
  namen,
  WerkbankTastaturzeile,
} from "../mobil/werkbank/tastaturzeile";
import { ZeilenMenue } from "../mobil/werkbank/zeilen_menue";
import "../mobil/theme/tokens.gen.css";
import type { EditorAnschluss, EditorGriff, HighlightType } from "./editor";
import { signal } from "./feedback";
import {
  foldHeader,
  headerCard,
  headerComment,
  headerPlaceholder,
  MarginNote,
  marginNote,
} from "./hdl_editor";
import { allowedParts } from "./part_picker";
import { SYMBOL_BAR_CLEARANCE, SymbolBar } from "./symbolbar";
import { hdlQuelle } from "./vervollstaendigung";

const NO_PARTS: string[] = [];

/** Replaces only what differs, which leaves the cursor where it was. */
function unterschied(before: string, after: string) {
  let from = 0;
  while (from < before.length && before[from] === after[from]) from++;
  let end = 0;
  while (
    end < Math.min(before.length, after.length) - from &&
    before[before.length - 1 - end] === after[after.length - 1 - end]
  ) {
    end++;
  }
  return {
    from,
    to: before.length - end,
    insert: after.slice(from, after.length - end),
  };
}

interface Marks {
  text: DecorationSet;
  /** The number of the line with the error. */
  gutter: RangeSet<GutterMarker>;
}

class ErrorLineNumber extends GutterMarker {
  override elementClass = "cm-errorGutter";
}
const errorLineNumber = new ErrorLineNumber();

const foundMark = Decoration.mark({ class: "cm-found" });
// While the search sheet is open the text has no focus, so the browser shows no
// selection: mark the match, and leave room to scroll any line clear of the
// sheet.
const searchView = [
  EditorView.decorations.compute(["selection"], (state) => {
    const { from, to } = state.selection.main;
    return from < to
      ? Decoration.set(foundMark.range(from, to))
      : Decoration.none;
  }),
  EditorView.contentAttributes.of({ class: "cm-searching" }),
];

const trailingBlanks = Decoration.mark({ class: "cm-trailing" });

// A wrapped line continues below its indentation, not at the margin. Blanks at
// the end of a line, which course files have, would wrap into an empty row: they
// take no room, except on the line with the cursor, so typing a space shows.
const tidyWrap = EditorView.decorations.compute(
  ["doc", "selection"],
  (state) => {
    const cursor = state.doc.lineAt(state.selection.main.head).number;
    const ranges: Range<Decoration>[] = [];
    for (let number = 1; number <= state.doc.lines; number++) {
      const { from, to, text } = state.doc.line(number);
      const space = text.slice(0, text.length - text.trimStart().length);
      const columns = countColumn(space, state.tabSize);
      if (columns > 0) {
        // 6px is CodeMirror's own padding of a line.
        const style = `text-indent: -${columns}ch; padding-left: calc(6px + ${columns}ch)`;
        const indented = Decoration.line({ attributes: { style } });
        ranges.push(indented.range(from));
      }
      const end = text.trimEnd().length;
      if (number !== cursor && end > 0 && end < text.length) {
        ranges.push(trailingBlanks.range(from + end, to));
      }
    }
    return Decoration.set(ranges, true);
  },
);

const setMarks = StateEffect.define<Marks>();

const marks = StateField.define<Marks>({
  create: () => ({ text: Decoration.none, gutter: RangeSet.empty }),
  update(set, transaction) {
    const effect = transaction.effects.find((e) => e.is(setMarks));
    if (effect) return effect.value;
    return {
      text: set.text.map(transaction.changes),
      gutter: set.gutter.map(transaction.changes),
    };
  },
  provide: (field) => [
    EditorView.decorations.from(field, (set) => set.text),
    gutterLineClass.from(field, (set) => set.gutter),
  ],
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
  /** The chip of an HDL file, which gets a margin note at its error. */
  chip: string | undefined,
  /** While typing an error only shows as a quiet wave: nothing moves. */
  quiet = false,
): Marks {
  let gutter: RangeSet<GutterMarker> = RangeSet.empty;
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
  if (error?.span && quiet) {
    const from = clamp(doc, error.span.start);
    mark(from, clamp(doc, error.span.end), "cm-errorSpan cm-quiet");
  } else if (error?.span) {
    const from = clamp(doc, error.span.start);
    line(from, "cm-errorLine");
    gutter = RangeSet.of(errorLineNumber.range(doc.lineAt(from).from));
    mark(from, clamp(doc, error.span.end), "cm-errorSpan");
    if (chip !== undefined) {
      const widget = new MarginNote(
        marginNote(error.message, chip),
        error.message,
      );
      ranges.push(
        Decoration.widget({ widget, block: true, side: 1 }).range(
          doc.lineAt(from).to,
        ),
      );
    }
  }
  return { text: Decoration.set(ranges, true), gutter };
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

/** The line whose number is at the height `y` of the window. */
const lineAtHeight = (view: EditorView, y: number) =>
  view.state.doc.lineAt(view.lineBlockAtHeight(y - view.documentTop).from);

const selectLine = (view: EditorView, number: number) => {
  const line = view.state.doc.line(number);
  view.dispatch({ selection: { anchor: line.from, head: line.to } });
};

/** After this long without a key the learner has paused. */
const TYPING_MS = 1500;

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
  werkbank,
  griff,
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
  werkbank?: EditorAnschluss;
  griff?: Ref<EditorGriff>;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<EditorView>();
  const [searching, setSearching] = useState(false);
  const [focused, setFocused] = useState(false);
  const [parts, setParts] = useState<string[]>();
  const [menuLine, setMenuLine] = useState<number>();
  // Between two keystrokes of one line of typing an error stays quiet.
  const [typing, setTyping] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The keyboard row offers to jump to the next pin of a part just inserted.
  const [nextPin, setNextPin] = useState(false);
  // The checkmarks of the parts sheet, as of the moment it opens.
  const [progress, setProgress] = useState<ProgressData["files"]>({});
  // The names in the keyboard row follow the text, not the `value` prop.
  const [text, setText] = useState(value);
  const hdl = language === "hdl";
  const quiet = typing && focused;
  // The completion list stands on the keyboard row, which stands on the keyboard.
  const covered = useVerdeckt();
  useEffect(() => {
    if (!hdl) return;
    document.body.style.setProperty(
      "--vervollstaendigung-verdeckt",
      `${covered}px`,
    );
    return () => {
      document.body.style.removeProperty("--vervollstaendigung-verdeckt");
    };
  }, [hdl, covered]);
  // HDL paths are `<project>/<chip>.hdl`.
  const [chip = "", project = ""] = path
    .replace(/\.hdl$/, "")
    .split("/")
    .reverse();

  const callbacks = useRef({ onChange, onCursorPositionChange });
  callbacks.current = { onChange, onCursorPositionChange };
  const origin = useRef({ project, chip });
  origin.current = { project, chip };

  const [config] = useState(() => new Compartment());
  // The list sits above the keyboard row, in the body, clear of every sheet.
  const [completion] = useState(() => [
    tooltips({ parent: document.body, position: "fixed" }),
    autocompletion({
      override: [
        hdlQuelle(() => ({
          projekt: origin.current.project,
          chip: origin.current.chip,
        })),
      ],
      icons: false,
      // A tap picks; Enter stays a line break.
      defaultKeymap: false,
      selectOnOpen: false,
      // After a pin the names on the right of the `=` come up.
      activateOnCompletion: (picked) => picked.type === "property",
    }),
  ]);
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
      // Code is not prose: the keyboard must not correct, capitalise or
      // underline names, or put its own words next to the course's list.
      spellcheck: "false",
      autocorrect: "off",
      autocapitalize: "off",
    }),
    searching ? searchView : [],
    hdl ? completion : [],
  ];

  const createState = () =>
    EditorState.create({
      doc: value,
      extensions: [
        config.of(configure()),
        history(),
        // Everything else is typed, or tapped in the keyboard row.
        keymap.of([
          { key: "Enter", run: insertNewlineAndIndent },
          { key: "Backspace", run: deleteCharBackward },
          {
            key: "Tab",
            run: (view) => acceptCompletion(view) || nextSnippetField(view),
          },
          { key: "Shift-Tab", run: prevSnippetField },
          { key: "Escape", run: closeCompletion },
        ]),
        closeBrackets(),
        bracketMatching(),
        codeFolding(headerPlaceholder),
        hdl ? headerCard : [],
        indentUnit.of("    "),
        // A wrapped line keeps its one line number.
        EditorView.lineWrapping,
        tidyWrap,
        syntaxHighlighting(classHighlighter),
        marks,
        EditorView.scrollMargins.of((view) =>
          view.hasFocus ? { bottom: SYMBOL_BAR_CLEARANCE } : null,
        ),
        EditorView.updateListener.of((update) => {
          if (update.focusChanged) setFocused(update.view.hasFocus);
          if (update.docChanged) setText(update.state.doc.toString());
          setNextPin(hasNextSnippetField(update.state));
          // Changes coming in through `value` are not the user's.
          const external = update.transactions.some(
            (tr) => tr.annotation(Transaction.addToHistory) === false,
          );
          if (external) return;
          if (update.docChanged) {
            setTyping(true);
            clearTimeout(typingTimer.current);
            typingTimer.current = setTimeout(() => setTyping(false), TYPING_MS);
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
    if (hdl) foldHeader(view);
    setView(view);
    return () => {
      clearTimeout(typingTimer.current);
      view.destroy();
    };
  }, []);

  const shownPath = useRef(path);
  useEffect(() => {
    if (!view) return;
    const before = view.state.doc.toString();
    const after = value.replace(/\r\n?/g, "\n");
    // Another file: start over, so undo cannot bring in the previous one. Its
    // text may arrive after its path, which the header comment gives away.
    const otherHeader = (doc: string) =>
      doc.slice(0, headerComment(doc)?.to ?? 0);
    if (
      shownPath.current !== path ||
      (hdl && otherHeader(before) !== otherHeader(after))
    ) {
      shownPath.current = path;
      view.setState(createState());
      setText(view.state.doc.toString());
      if (hdl) foldHeader(view);
      return;
    }
    if (before === after) return;
    view.dispatch({
      changes: unterschied(before, after),
      annotations: Transaction.addToHistory.of(false),
    });
  }, [view, value, path]);

  useEffect(() => {
    view?.dispatch({ effects: config.reconfigure(configure()) });
  }, [view, language, path, disabled, lineNumberTransform, searching]);

  useEffect(() => {
    view?.dispatch({
      effects: setMarks.of(
        decorate(
          view.state.doc,
          highlight,
          highlightType,
          error,
          hdl ? chip : undefined,
          quiet,
        ),
      ),
    });
  }, [view, value, path, highlight, highlightType, error, quiet]);

  // An error inside the folded header comment opens it.
  useEffect(() => {
    if (!view || !error?.span) return;
    const from = clamp(view.state.doc, error.span.start);
    const folded: { from: number; to: number }[] = [];
    foldedRanges(view.state).between(from, from + 1, (start, end) => {
      folded.push({ from: start, to: end });
    });
    if (folded.length > 0) {
      view.dispatch({ effects: folded.map((range) => unfoldEffect.of(range)) });
    }
  }, [view, error]);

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
  const editing =
    focused || searching || parts !== undefined || menuLine !== undefined;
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

  // The keyboard takes room from the editor; the cursor stays on screen. The
  // old symbol bar asks for this itself.
  useEffect(() => {
    if (!hdl || !focused) return;
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", revealCursor);
    return () => viewport?.removeEventListener("resize", revealCursor);
  }, [hdl, focused, revealCursor]);

  // Less room (the sheet, a result, the keyboard) never hides a cursor that was
  // on screen.
  useEffect(() => {
    if (!view || !hdl || !window.ResizeObserver) return;
    const scroller = view.scrollDOM;
    let room = scroller.clientHeight;
    const observer = new ResizeObserver(() => {
      const before = room;
      // A hidden editor has no height; it keeps its scroll position.
      if (scroller.clientHeight === 0) return;
      room = scroller.clientHeight;
      if (room >= before) return;
      const head = view.state.selection.main.head;
      const { top } = view.lineBlockAt(head);
      if (top >= scroller.scrollTop && top < scroller.scrollTop + before) {
        reveal(view, head, false);
      }
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [view, hdl]);

  const run = (command: Command) => {
    if (view) command(view);
  };

  // With the keyboard open, the sheet's search field takes the focus, so that
  // the keyboard stays.
  const [keepKeyboard, setKeepKeyboard] = useState(false);
  const openParts = () => {
    setKeepKeyboard(view?.hasFocus ?? false);
    setParts(allowedParts(project, chip));
    setProgress(werkbank?.teststaende() ?? {});
  };

  // A match goes to the top of the editor, clear of the search sheet below.
  const findNext = (needle: string) => {
    if (!view) return;
    const from = naechster(
      treffer(view.state.doc.toString(), needle),
      view.state.selection.main.to,
    );
    if (from === undefined) return;
    const match = EditorSelection.range(from, from + needle.length);
    view.dispatch({
      selection: match,
      effects: EditorView.scrollIntoView(match, {
        y: "start",
        yMargin: view.defaultLineHeight,
      }),
    });
  };

  const replaceNext = (needle: string, replacement: string) => {
    if (!view) return;
    const { from, to } = view.state.selection.main;
    if (view.state.sliceDoc(from, to) === needle) {
      view.dispatch({
        changes: { from, to, insert: replacement },
        selection: { anchor: from + replacement.length },
      });
    }
    findNext(needle);
  };

  const replaceAll = (needle: string, replacement: string) =>
    view?.dispatch({
      changes: treffer(view.state.doc.toString(), needle).map((from) => ({
        from,
        to: from + needle.length,
        insert: replacement,
      })),
    });

  useEffect(() => werkbank?.onBearbeiten(editing), [editing]);

  useImperativeHandle(
    griff,
    () => ({
      oeffneBauteile: openParts,
      oeffneSuche: () => setSearching(true),
      zumFehler() {
        if (!view || !error?.span) return;
        const position = clamp(view.state.doc, error.span.start);
        view.dispatch({ selection: { anchor: position } });
        view.focus();
        reveal(view, position, false);
      },
      ersetze(neu) {
        if (!view) return;
        const before = view.state.doc.toString();
        const after = neu.replace(/\r\n?/g, "\n");
        if (before === after) return;
        view.dispatch({
          changes: unterschied(before, after),
          userEvent: "input.schaltplan",
        });
      },
      rueckgaengig: () => run(undo),
      wiederholen: () => run(redo),
    }),
    [view, error, project, chip, werkbank],
  );

  // A sheet locks the page behind it: it closes first, then the editor takes
  // the focus back, still within the tap, or iOS keeps the keyboard shut.
  const closeParts = () => {
    flushSync(() => setParts(undefined));
    view?.focus();
  };

  const insertPart = (signature: string) => {
    if (!view) return;
    closeParts();
    view.dispatch(bauteilEinsetzen(view.state, signature));
    signal({ type: "press" });
  };

  // Line numbers: a tap selects the line, a long press opens its menu.
  const press = useRef(0);
  const hadFocus = useRef(false);
  const gesture = useGeste(
    (target) => hdl && !disabled && target.closest(".cm-lineNumbers") !== null,
    (outcome) => {
      if (!view) return;
      if (outcome.art !== "tippen" && outcome.art !== "langerDruck") return;
      const line = lineAtHeight(view, press.current).number;
      selectLine(view, line);
      if (outcome.art === "tippen") {
        view.focus();
        return;
      }
      hadFocus.current = view.hasFocus;
      signal({ type: "press" });
      setMenuLine(line);
    },
  );

  const closeMenu = () => {
    flushSync(() => setMenuLine(undefined));
    if (hadFocus.current) view?.focus();
  };

  const editLine = (command: Command) => {
    if (!view || menuLine === undefined) return;
    closeMenu();
    selectLine(view, menuLine);
    command(view);
  };

  return (
    <>
      {/* Not all of `gesture`: it would take away selecting text and the iOS
          edit menu. The line numbers turn both off in editor.scss. */}
      <div
        className="CodeMirror"
        ref={host}
        onPointerDown={(event) => {
          press.current = event.clientY;
          gesture.onPointerDown(event);
        }}
        onPointerMove={gesture.onPointerMove}
        onPointerUp={gesture.onPointerUp}
        onPointerCancel={gesture.onPointerCancel}
        // The mouse event that follows a tap would move the focus off the
        // text and close the keyboard.
        onMouseDown={(event) => {
          if ((event.target as Element).closest(".cm-gutters")) {
            event.preventDefault();
          }
        }}
        onContextMenu={(event) => {
          if ((event.target as Element).closest(".cm-gutters")) {
            event.preventDefault();
          }
        }}
      />
      {view &&
        focused &&
        !disabled &&
        (hdl ? (
          createPortal(
            <WerkbankTastaturzeile
              namen={namen(text)}
              ausfuehren={run}
              onBauteil={openParts}
              onNaechster={nextPin ? () => run(nextSnippetField) : undefined}
              onTesten={werkbank?.onTesten}
            />,
            document.body,
          )
        ) : (
          <SymbolBar
            view={view}
            language={language}
            onViewportResize={revealCursor}
          />
        ))}
      {hdl && (
        <>
          <BauteilBlatt
            offen={parts !== undefined}
            mitTastatur={keepKeyboard}
            teile={parts ?? NO_PARTS}
            fortschritt={progress}
            onWahl={insertPart}
            onSchliessen={closeParts}
          />
          <SuchBlatt
            offen={searching}
            text={text}
            gesperrt={disabled}
            onWeiter={findNext}
            onErsetze={replaceNext}
            onErsetzeAlle={replaceAll}
            onSchliessen={() => setSearching(false)}
          />
          <ZeilenMenue
            zeile={menuLine}
            onWahl={editLine}
            onSchliessen={closeMenu}
          />
        </>
      )}
    </>
  );
}
