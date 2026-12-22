import { t } from "@lingui/core/macro";
import type { GestenAusgang } from "../ebenen/geste";
import { useGeste } from "../ebenen/use_geste";
import stile from "./baustein.module.css";
import fokus from "./fokus.module.css";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "./symbol";
import { Text } from "./text";

export type BausteinZustand =
  | "offen"
  | "rot"
  | "gruen"
  | "naechster"
  | "gesperrt";

/** Für VoiceOver; sichtbar unterscheiden sich die Zustände auch in der Form. */
export function zustandsText(zustand: BausteinZustand): string {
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

/** Je Pin ein Strich; ein Bus ist ein dicker. */
function Stifte({ breiten }: { breiten: readonly number[] }) {
  return (
    <span className={stile.stifte} aria-hidden="true">
      {breiten.map((breite, i) => (
        <i key={i} className={breite > 1 ? stile.bus : stile.stift} />
      ))}
    </span>
  );
}

export function Baustein({
  name,
  zustand,
  anschluesse,
  onDruck,
  onLangDruck,
}: {
  name: string;
  zustand: BausteinZustand;
  /** Die Breite jedes Ein- und Ausgangs; ohne sie hat er keine Pins. */
  anschluesse?: { ein: readonly number[]; aus: readonly number[] };
  onDruck?: () => void;
  /** Nur zusammen mit `onDruck`. */
  onLangDruck?: () => void;
}) {
  const geste = useGeste(
    () => true,
    (ausgang: GestenAusgang) => {
      if (ausgang.art === "langerDruck") onLangDruck?.();
    },
  );
  const stand = zustandsText(zustand);
  const label = `${name}, ${stand}`;
  const breite = Math.max(
    1,
    ...(anschluesse?.ein ?? []),
    ...(anschluesse?.aus ?? []),
  );
  const inhalt = (
    <>
      <span className={stile.bild}>
        {anschluesse && <Stifte breiten={anschluesse.ein} />}
        <span className={stile.gehaeuse}>
          {zustand === "gruen" ? (
            <span className={stile.zeichen}>
              <Symbol name="check" />
            </span>
          ) : (
            breite > 1 && <span className={stile.breite}>{breite}</span>
          )}
        </span>
        {anschluesse && <Stifte breiten={anschluesse.aus} />}
      </span>
      <span className={stile.schild}>
        <Text trennen={false} art="footnote">
          {name}
        </Text>
        {/* Nur in der Liste bei AX-Schrift sichtbar. */}
        <span className={stile.stand}>
          <Text art="footnote" farbe="ink-2">
            {stand}
          </Text>
        </span>
      </span>
    </>
  );
  const klasse = `${stile.baustein} ${stile[zustand] ?? ""}`;
  return onDruck ? (
    <button
      type="button"
      className={`${klasse} ${stile.knopf} ${fokus.ring}`}
      aria-label={label}
      onClick={onDruck}
      {...(onLangDruck && geste)}
    >
      {inhalt}
    </button>
  ) : (
    <div className={klasse} role="img" aria-label={label}>
      {inhalt}
    </div>
  );
}
