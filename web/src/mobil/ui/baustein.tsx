import { t } from "@lingui/core/macro";
import stile from "./baustein.module.css";
import fokus from "./fokus.module.css";
import { Text } from "./text";

export type BausteinZustand =
  | "offen"
  | "rot"
  | "gruen"
  | "naechster"
  | "gesperrt";

/** Für VoiceOver; sichtbar unterscheiden sich die Zustände auch in der Form. */
function zustandsText(zustand: BausteinZustand): string {
  switch (zustand) {
    case "offen":
      return t`open`;
    case "rot":
      return t`differs`;
    case "gruen":
      return t`built`;
    case "naechster":
      return t`next`;
    case "gesperrt":
      return t`locked`;
  }
}

export function Baustein({
  name,
  zustand,
  onDruck,
}: {
  name: string;
  zustand: BausteinZustand;
  onDruck?: () => void;
}) {
  const label = `${name}, ${zustandsText(zustand)}`;
  const inhalt = (
    <>
      <span className={stile.gehaeuse}>
        <span className={stile.zeichen}>{zustand === "gruen" && "✓"}</span>
      </span>
      <Text art="footnote" trennen={false}>
        {name}
      </Text>
    </>
  );
  const klasse = `${stile.baustein} ${stile[zustand] ?? ""}`;
  return onDruck ? (
    <button
      type="button"
      className={`${klasse} ${stile.knopf} ${fokus.ring}`}
      aria-label={label}
      onClick={onDruck}
    >
      {inhalt}
    </button>
  ) : (
    <div className={klasse} role="img" aria-label={label}>
      {inhalt}
    </div>
  );
}
