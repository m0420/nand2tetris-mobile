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
import { Blatt } from "../ebenen/blatt";
import { Liste, Zeile } from "../ui/liste";

const eintraege = (): [string, Command][] => [
  [t`Comment in or out`, toggleLineComment],
  [t`Duplicate`, copyLineDown],
  [t`Move up`, moveLineUp],
  [t`Move down`, moveLineDown],
  [t`Indent`, indentMore],
  [t`Outdent`, indentLess],
  [t`Delete line`, deleteLine],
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
    <Blatt
      id="zeilenmenue"
      offen={zeile !== undefined}
      titel={t`Line ${zeile ?? 0}`}
      onSchliessen={onSchliessen}
    >
      <Liste>
        {eintraege().map(([titel, befehl]) => (
          <Zeile key={titel} titel={titel} onDruck={() => onWahl(befehl)} />
        ))}
      </Liste>
    </Blatt>
  );
}
