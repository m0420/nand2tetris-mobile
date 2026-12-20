import { ComponentType, createContext, ReactNode } from "react";
import "./public/touch.css";

export interface SheetProps {
  title: string;
  /**
   * False: the sheet stays low and the page above it stays usable. Defaults to
   * true.
   */
  modal?: boolean;
  /** The sheet was closed by any of its ways out. */
  onClose: () => void;
  children: ReactNode;
}

/** A plain floating box for hosts without sheets, i.e. the VS Code extension. */
function PlainSheet({ title, onClose, children }: SheetProps) {
  return (
    <div role="dialog" aria-label={title} className="plain-sheet">
      {children}
      <button type="button" onClick={onClose}>
        Done
      </button>
    </div>
  );
}

/**
 * How the surrounding app shows touch controls. components/ delivers only
 * their content and state; web/ puts them into a bottom sheet. A sheet is
 * mounted while it is open.
 */
export const SheetContext = createContext<{
  Sheet: ComponentType<SheetProps>;
  /** A key or switch was pressed, for haptics. */
  onPress?: () => void;
}>({ Sheet: PlainSheet });
