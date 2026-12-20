import type { ReactNode } from "react";
import { markiert } from "./markiert";
import stil from "./statuszeile.module.css";

export type StatusTon = "ruhig" | "gruen" | "rot";

/** Ein Befund mit der einen Handlung dazu; bei AX-Schrift untereinander. */
export function Statuszeile({
  text,
  ton = "ruhig",
  aktion,
}: {
  text: string;
  ton?: StatusTon;
  aktion?: ReactNode;
}) {
  return (
    <div className={stil.zeile}>
      {/* <output> ist eine Live-Region: VoiceOver sagt jeden Wechsel an. */}
      <output className={stil.text} data-ton={ton}>
        {markiert(text)}
      </output>
      {aktion && <div className={stil.aktion}>{aktion}</div>}
    </div>
  );
}
