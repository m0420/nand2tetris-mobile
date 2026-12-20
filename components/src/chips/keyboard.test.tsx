import {
  Memory as MemoryChip,
  MemoryKeyboard,
} from "@nand2tetris/simulator/cpu/memory.js";
import { fireEvent, render, screen } from "@testing-library/react";
import { Keyboard, keyPressToHackCharacter } from "./keyboard.js";

describe("keyPressToHackCharacter", () => {
  it("maps keys to the Hack character set", () => {
    const codes = ["A", "a", " ", "~", "Enter", "Escape", "F12", "Shift"].map(
      (key) => keyPressToHackCharacter({ key }),
    );
    expect(codes).toEqual([65, 97, 32, 126, 128, 140, 152, 0]);
  });
});

describe("<Keyboard />", () => {
  const setup = () => {
    const keyboard = new MemoryKeyboard(new MemoryChip(0x6001));
    const view = render(<Keyboard keyboard={keyboard} />);
    fireEvent.click(screen.getByRole("button", { name: "Keyboard" }));
    const key = (name: string) => screen.getByRole("button", { name });
    return { keyboard, view, key };
  };

  it("holds a key while it is touched", () => {
    const { keyboard, key } = setup();
    fireEvent.pointerDown(key("A"));
    expect(keyboard.getKey()).toBe(65);
    fireEvent.pointerUp(key("A"));
    expect(keyboard.getKey()).toBe(0);
  });

  it("keeps the second key when the first one is released", () => {
    const { keyboard, key } = setup();
    fireEvent.pointerDown(key("A"));
    fireEvent.pointerDown(key("B"));
    fireEvent.pointerUp(key("A"));
    expect(keyboard.getKey()).toBe(66);
    fireEvent.pointerCancel(key("B"));
    expect(keyboard.getKey()).toBe(0);
  });

  it("releases the key when the keyboard goes away", () => {
    const { keyboard, view, key } = setup();
    fireEvent.pointerDown(key("L-arrow"));
    expect(keyboard.getKey()).toBe(130);
    view.unmount();
    expect(keyboard.getKey()).toBe(0);
  });

  it("offers every code of the character set", () => {
    const { keyboard, key } = setup();
    const codes = new Set<number>();
    const pressAll = () => {
      for (const button of screen.getAllByRole("button")) {
        fireEvent.pointerDown(button);
        codes.add(keyboard.getKey());
        fireEvent.pointerUp(button);
      }
    };
    for (const layer of ["ABC", "123", "#+=", "More"]) {
      fireEvent.click(key(layer));
      pressAll();
    }
    fireEvent.click(key("ABC"));
    fireEvent.click(key("Lowercase"));
    pressAll();
    codes.delete(0);
    const range = (from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => from + i);
    expect([...codes].sort((a, b) => a - b)).toEqual([
      ...range(32, 126),
      ...range(128, 152),
    ]);
  });
});
