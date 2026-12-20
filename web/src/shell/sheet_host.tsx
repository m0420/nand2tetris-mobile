// Puts the touch controls of components/ into bottom sheets of mobil/ebenen.
import type { SheetProps } from "@nand2tetris/components/sheet.js";
import { useId } from "react";
import { Blatt } from "../mobil/ebenen/blatt";
import "../mobil/theme/tokens.gen.css";
import { signal } from "./feedback";

function EbenenSheet({ title, modal, onClose, children }: SheetProps) {
  const id = useId();
  return (
    <Blatt id={id} titel={title} modal={modal} offen onSchliessen={onClose}>
      {children}
    </Blatt>
  );
}

export const SHEET_HOST = {
  Sheet: EbenenSheet,
  onPress: () => void signal({ type: "press" }),
};
