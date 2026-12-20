import { type EditorView } from "@codemirror/view";
import { t } from "@lingui/core/macro";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Symbols for the languages without a keyboard row of their own. Inserted as
 * written; the trailing space belongs to words taking an operand.
 */
const SYMBOLS: Record<string, string[] | undefined> = {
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
  onViewportResize,
}: {
  view: EditorView;
  language: string;
  onViewportResize: () => void;
}) => {
  const { bottom, atScreenEdge } = useKeyboardTop(onViewportResize);

  const insert = (text: string) => {
    view.dispatch(view.state.replaceSelection(text), {
      userEvent: "input.type",
      scrollIntoView: true,
    });
  };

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
        {(SYMBOLS[language] ?? []).map((text) => (
          <button key={text} type="button" onClick={() => insert(text)}>
            {text.trim()}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
};
