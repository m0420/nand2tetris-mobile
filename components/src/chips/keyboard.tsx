import { KeyboardAdapter } from "@nand2tetris/simulator/cpu/memory.js";
import { useContext, useEffect, useRef, useState } from "react";
import { SheetContext } from "../sheet.js";
import { RegisterComponent } from "./register.js";

const KeyMap: Record<string, number | undefined> = {
  // Delete: 127,
  Enter: 128,
  Backspace: 129,
  ArrowLeft: 130,
  ArrowUp: 131,
  ArrowRight: 132,
  ArrowDown: 133,
  Home: 134,
  End: 135,
  PageUp: 136,
  PageDown: 137,
  Insert: 138,
  Delete: 139,
  Escape: 140,
  F1: 141,
  F2: 142,
  F3: 143,
  F4: 144,
  F5: 145,
  F6: 146,
  F7: 147,
  F8: 148,
  F9: 149,
  F10: 150,
  F11: 151,
  F12: 152,
};

const keyDisplays: Record<string, string> = {
  ArrowLeft: "L-arrow",
  ArrowUp: "U-arrow",
  ArrowRight: "R-arrow",
  ArrowDown: "D-arrow",
};

function getKeyDisplay(key: string) {
  return keyDisplays[key] ?? key;
}

export function keyPressToHackCharacter(keypress: { key: string }): number {
  const mapping = KeyMap[keypress.key];
  if (mapping !== undefined) {
    return mapping;
  }
  if (keypress.key.length === 1) {
    const code = keypress.key.charCodeAt(0);
    if (code >= 32 && code <= 126) {
      return code;
    }
  }

  return 0;
}

const chars = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) =>
    String.fromCharCode(from + i),
  );

const LETTERS = chars(65, 90);

// Together with the letters and the control keys every code of the Hack
// character set. Keys are named like KeyboardEvent.key.
const LAYERS = {
  ABC: LETTERS,
  "123": [
    ...chars(48, 57), // digits
    ...chars(33, 47),
  ],
  "#+=": [...chars(58, 64), ...chars(91, 96), ...chars(123, 126)],
  More: [
    ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`),
    "Home",
    "End",
    "PageUp",
    "PageDown",
    "Insert",
    "Delete",
  ],
};
type Layer = keyof typeof LAYERS;
// Object.keys would put "123" first.
const LAYER_NAMES: Layer[] = ["ABC", "123", "#+=", "More"];

const CONTROL_KEYS = [
  "Escape",
  " ",
  "Enter",
  "Backspace",
  "ArrowLeft",
  "ArrowUp",
  "ArrowDown",
  "ArrowRight",
];

const keyLabels: Record<string, string> = {
  Escape: "Esc",
  " ": "␣",
  Enter: "↵",
  Backspace: "⌫",
  ArrowLeft: "←",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowRight: "→",
  PageUp: "PgUp",
  PageDown: "PgDn",
  Insert: "Ins",
  Delete: "Del",
};

/**
 * Holds and releases keys on a keyboard: a key is down for as long as it is
 * touched, and none stays down when the component goes away. `onKey` hears the
 * name of the held key, `""` for none.
 */
export function useHackKeys(
  keyboard: KeyboardAdapter,
  update?: () => void,
  onKey?: (key: string) => void,
) {
  const { onPress } = useContext(SheetContext);
  // The name of the held key, "" for none.
  const held = useRef("");

  const hold = (key: string) => {
    held.current = key;
    keyboard.setKey(keyPressToHackCharacter({ key }));
    onKey?.(key);
    onPress?.();
    update?.();
  };

  // Releasing a key that another one has replaced does nothing.
  const release = (key?: string) => {
    if (!held.current || (key !== undefined && key !== held.current)) return;
    held.current = "";
    keyboard.clearKey();
    onKey?.("");
    update?.();
  };

  // A key must not stay down when the keyboard goes away.
  const releaseRef = useRef(release);
  releaseRef.current = release;
  useEffect(() => () => releaseRef.current(), []);

  return { hold, release };
}

/** Keys that are down while a finger is on them. */
export function HackKeys({
  onHold,
  onRelease,
}: {
  onHold: (key: string) => void;
  /** Without a key: whatever is held. */
  onRelease: (key?: string) => void;
}) {
  const [layer, setLayer] = useState<Layer>("ABC");
  const [lowercase, setLowercase] = useState(false);

  const holdKey = (key: string) => (
    <button
      type="button"
      key={key}
      aria-label={key === " " ? "Space" : getKeyDisplay(key)}
      onPointerDown={(event) => {
        // A finger that slides off still releases this key.
        event.currentTarget.setPointerCapture?.(event.pointerId);
        onHold(key);
      }}
      onPointerUp={() => onRelease(key)}
      onPointerCancel={() => onRelease(key)}
      onLostPointerCapture={() => onRelease(key)}
    >
      {keyLabels[key] ?? key}
    </button>
  );

  // Low enough for a sheet that leaves the Hack screen visible: one row of
  // control keys, then the layout switches and at most 26 keys in four rows.
  return (
    <>
      <div className="hack-keys">{CONTROL_KEYS.map(holdKey)}</div>
      <div className="hack-keys">
        {LAYER_NAMES.map((name) => (
          <button
            type="button"
            key={name}
            aria-pressed={layer === name}
            onClick={() => {
              onRelease();
              setLayer(name);
            }}
          >
            {name}
          </button>
        ))}
        {layer === "ABC" && (
          <button
            type="button"
            aria-label="Lowercase"
            aria-pressed={lowercase}
            onClick={() => {
              onRelease();
              setLowercase(!lowercase);
            }}
          >
            a/A
          </button>
        )}
        {LAYERS[layer].map((key) =>
          holdKey(layer === "ABC" && lowercase ? key.toLowerCase() : key),
        )}
      </div>
    </>
  );
}

/**
 * The Hack keyboard (RAM[24576]): a button that opens a sheet of keys. A key is
 * pressed for as long as it is touched.
 */
export const Keyboard = ({
  keyboard,
  update,
}: {
  keyboard: KeyboardAdapter;
  update?: () => void;
}) => {
  const { Sheet } = useContext(SheetContext);
  const [open, setOpen] = useState(false);
  const [character, setCharacter] = useState("");
  const { hold, release } = useHackKeys(keyboard, update, (key) =>
    setCharacter(getKeyDisplay(key)),
  );

  return (
    <article className="panel">
      <div className="flex row align-baseline">
        <button type="button" onClick={() => setOpen(true)} className="flex-0">
          Keyboard
        </button>
        <div className="flex-1"></div> {/* padding */}
        <div className="flex-4">Key: {character}</div>
        <div className="flex-4">
          <RegisterComponent name="Char code" bits={keyboard.getKey()} />
        </div>
      </div>
      {open && (
        <Sheet
          title="Hack keyboard"
          modal={false}
          onClose={() => {
            release();
            setOpen(false);
          }}
        >
          <HackKeys onHold={hold} onRelease={release} />
        </Sheet>
      )}
    </article>
  );
};
