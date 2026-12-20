import stile from "./busleitung.module.css";
import { Text } from "./text";

/**
 * Die Sammelleitung am Ende einer Platine, zum nächsten Kapitel. Sie verbindet
 * nie Chips (Lernschutz).
 */
export function Busleitung({
  ziel,
  voll = false,
  fuellt = false,
}: {
  ziel: string;
  /** Das Kapitel ist komplett. */
  voll?: boolean;
  /** Sie füllt sich gerade, einmal von links nach rechts. */
  fuellt?: boolean;
}) {
  return (
    <div className={stile.busleitung}>
      <span className={stile.leitung} aria-hidden="true">
        {voll && (
          <span
            className={`${stile.strom} ${fuellt ? stile.fuellt : ""}`}
            data-animiert={fuellt || undefined}
          />
        )}
      </span>
      <Text art="footnote" farbe="ink-2">
        {ziel}
      </Text>
    </div>
  );
}
