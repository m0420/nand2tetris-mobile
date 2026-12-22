// Das Zeilenmenü nach langem Druck auf eine Zeilennummer (kapitel-1.md 2.1).
import {
  copyLineDown,
  deleteLine,
  indentLess,
  indentMore,
  moveLineDown,
  moveLineUp,
  toggleLineComment,
} from "@codemirror/commands";
import type { Command } from "@codemirror/view";
import { t } from "@lingui/core/macro";
import { Menue } from "../ui/menue";
import type { SymbolName } from "../ui/symbol";

const eintraege = (): [string, SymbolName, Command][] => [
  [t`Comment in or out`, "comment", toggleLineComment],
  [t`Duplicate`, "copy", copyLineDown],
  [t`Move up`, "arrowUp", moveLineUp],
  [t`Move down`, "arrowDown", moveLineDown],
  [t`Indent`, "indent", indentMore],
  [t`Outdent`, "outdent", indentLess],
  [t`Delete line`, "trash", deleteLine],
];

export function ZeilenMenue({
  zeile,
  onWahl,
  onSchliessen,
}: {
  /** Nummer der Zeile; `undefined` hält das Menü zu. */
  zeile: number | undefined;
  onWahl: (befehl: Command) => void;
  onSchliessen: () => void;
}) {
  return (
    <Menue
      id="zeilenmenue"
      offen={zeile !== undefined}
      titel={t`Line ${zeile ?? 0}`}
      onSchliessen={onSchliessen}
      eintraege={eintraege().map(([titel, symbol, befehl]) => ({
        titel,
        symbol,
        onDruck: () => onWahl(befehl),
        loeschend: befehl === deleteLine,
      }))}
    />
  );
}
