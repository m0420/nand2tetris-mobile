import { Keyboard } from "@capacitor/keyboard";
import { useEffect } from "react";

export function Schlecht() {
  useEffect(() => {
    const warte = Keyboard.addListener("keyboardWillShow", () => undefined); // FUND
    return () => {
      warte.then((griff) => griff.remove());
    };
  }, []);
  return null;
}
