import { width } from "@davidsouther/jiffies/dom/css/sizing.ts";
import { useContext, useState } from "react";
import { SheetContext } from "./sheet.js";

/** Bit 15 first, the way the number is written. */
const BITS = Array.from({ length: 16 }, (_, i) => 15 - i);

/**
 * A 16 bit word that opens a sheet on tap: one switch per bit and a field for
 * the number. 1 bit values need neither and are toggled where they are shown.
 */
export const InlineEdit = (props: {
  /** The word in the current number format. */
  value: string;
  word: number;
  title: string;
  /** Whether the format is digits only, so the number pad is enough. */
  numeric: boolean;
  onChange: (value: string) => void;
  onToggle: (bit: number) => void;
  onFocus?: () => void;
}) => {
  const { Sheet, onPress } = useContext(SheetContext);
  const [open, setOpen] = useState(false);
  // Typed but not yet stored; null shows the stored value.
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft !== null && draft !== props.value) {
      props.onChange(draft);
    }
    setDraft(null);
  };

  const close = () => {
    commit();
    setOpen(false);
  };

  return (
    <>
      <div
        style={{ cursor: "pointer", ...width("full", "inline") }}
        onClick={() => {
          setOpen(true);
          props.onFocus?.();
        }}
      >
        {props.value}&nbsp;
      </div>
      {open && (
        <Sheet title={props.title} onClose={close}>
          <div className="bit-row">
            {BITS.map((bit) => {
              const on = (props.word >> bit) & 1;
              return (
                <button
                  type="button"
                  key={bit}
                  aria-label={`Bit ${bit}`}
                  aria-pressed={on === 1}
                  onClick={() => {
                    onPress?.();
                    // Typed text goes in first, the switch applies to it.
                    commit();
                    props.onToggle(bit);
                  }}
                >
                  {on}
                </button>
              );
            })}
          </div>
          <form
            className="word-field"
            onSubmit={(event) => {
              event.preventDefault();
              close();
            }}
          >
            <input
              aria-label="Value"
              value={draft ?? props.value}
              inputMode={props.numeric ? "numeric" : "text"}
              enterKeyHint="done"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={commit}
            />
          </form>
        </Sheet>
      )}
    </>
  );
};

export default InlineEdit;
