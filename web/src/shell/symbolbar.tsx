import { indentMore, redo, undo } from "@codemirror/commands";
import { type EditorView } from "@codemirror/view";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Inserted as written; the trailing space belongs to words taking an operand. */
const SYMBOLS: Record<string, string[] | undefined> = {
  hdl: ["(", ")", "{", "}", ";", "=", ",", "[", "]", ".."],
  tst: [";", ",", "%B", "%D", "set ", "eval", "output"],
  asm: ["@", "=", ";", "(", ")", "D", "A", "M", "JMP"],
  vm: ["push ", "pop ", "constant ", "local ", "argument "],
  jack: ["{", "}", "(", ")", ";", ".", "=", '"', "let ", "do "],
};

/** Height of the bar plus some air, kept free below the cursor. */
export const SYMBOL_BAR_CLEARANCE = 64;

/** Bottom edge of the area above the on screen keyboard. */
function useKeyboardTop(onChange: () => void) {
  const read = () => {
    const viewport = window.visualViewport;
    const bottom = viewport
      ? viewport.offsetTop + viewport.height
      : window.innerHeight;
    return { bottom, atScreenEdge: bottom >= window.innerHeight - 1 };
  };
  const [position, setPosition] = useState(read);

  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => setPosition(read());
    const resize = () => {
      update();
      onChange();
    };
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", update);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", update);
    };
  }, [onChange]);

  return position;
}

export const SymbolBar = ({
  view,
  language,
  onPickPart,
  onViewportResize,
}: {
  view: EditorView;
  language: string;
  onPickPart: () => void;
  onViewportResize: () => void;
}) => {
  const { bottom, atScreenEdge } = useKeyboardTop(onViewportResize);

  const insert = (text: string) => {
    view.dispatch(view.state.replaceSelection(text), {
      userEvent: "input.type",
      scrollIntoView: true,
    });
  };

  const keys: { label: string; name?: string; run: () => void }[] = [
    ...(SYMBOLS[language] ?? []).map((text) => ({
      label: text.trim(),
      run: () => insert(text),
    })),
    ...(language === "hdl"
      ? [
          { label: "→|", name: t`Indent`, run: () => indentMore(view) },
          { label: "↶", name: t`Undo`, run: () => undo(view) },
          { label: "↷", name: t`Redo`, run: () => redo(view) },
        ]
      : []),
  ];

  return createPortal(
    <div
      className="SymbolBar"
      role="toolbar"
      aria-label={t`Symbols`}
      style={{
        top: bottom,
        paddingBottom: atScreenEdge ? "env(safe-area-inset-bottom)" : 0,
      }}
      // Keeps the focus, and with it the keyboard, in the editor.
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="keys">
        {keys.map(({ label, name, run }) => (
          <button key={label} type="button" aria-label={name} onClick={run}>
            {label}
          </button>
        ))}
      </div>
      {language === "hdl" && (
        <button type="button" className="part" onClick={onPickPart}>
          <Trans>Part +</Trans>
        </button>
      )}
    </div>,
    document.body,
  );
};
