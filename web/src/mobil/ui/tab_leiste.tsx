import type { ReactNode } from "react";
import fokus from "./fokus.module.css";
import stile from "./tab_leiste.module.css";
import { Text } from "./text";

export interface TabEintrag<Id extends string> {
  id: Id;
  label: string;
  symbol?: ReactNode;
}

export function TabLeiste<Id extends string>({
  tabs,
  aktiv,
  onWahl,
}: {
  tabs: readonly TabEintrag<Id>[];
  aktiv: Id;
  /** Auch für den aktiven Tab: er springt dann zu seiner Wurzel. */
  onWahl: (id: Id) => void;
}) {
  return (
    <nav className={stile.leiste} data-leiste>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`${stile.tab} ${fokus.ring}`}
          aria-current={tab.id === aktiv ? "page" : undefined}
          onClick={() => onWahl(tab.id)}
        >
          {tab.symbol && <span aria-hidden="true">{tab.symbol}</span>}
          {/* Einzeilig auch bei großer Schrift. */}
          <Text art="footnote" zeilen={1}>
            {tab.label}
          </Text>
        </button>
      ))}
    </nav>
  );
}
