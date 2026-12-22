// The moment after real work: a card for a file that passes for the first time
// and one for a new badge. It never blocks the page behind it.

import { Trans } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { progressStore } from "@nand2tetris/components/stores/progress.store.js";
import { CHIP_PROJECTS } from "@nand2tetris/projects/base.js";
import { useContext, useEffect, useId, useRef, useState } from "react";
import { abzeichenTitel } from "../mobil/ich/abzeichen_texte";
import { dauer } from "../mobil/theme/bewegung";
import { animationsOn, isQuiet, signal } from "./feedback";
import "./feedback.scss";

/**
 * Later chips that have the chip as a part, so that the learner sees their own
 * work live on. Names only: nothing about pins or wiring.
 */
export const CHIP_USES: Record<string, string[]> = {
  Not: ["Or", "Xor", "Mux", "DMux", "Not16", "ALU"],
  And: ["Xor", "Mux", "DMux", "And16", "HalfAdder"],
  Or: ["Xor", "Mux", "Or16", "Or8Way", "FullAdder"],
  Xor: ["HalfAdder"],
  Mux: ["Mux16", "Bit"],
  DMux: ["DMux4Way", "DMux8Way"],
  Not16: ["ALU"],
  And16: ["ALU"],
  Mux16: ["Mux4Way16", "ALU", "PC"],
  Or8Way: ["ALU"],
  Mux4Way16: ["Mux8Way16", "RAM16K"],
  Mux8Way16: ["RAM8"],
  DMux4Way: ["DMux8Way", "RAM16K"],
  DMux8Way: ["RAM8"],
  HalfAdder: ["FullAdder", "Add16"],
  FullAdder: ["Add16"],
  Add16: ["Inc16", "ALU"],
  Inc16: ["PC"],
  ALU: ["CPU"],
  Bit: ["Register"],
  Register: ["RAM8", "PC"],
  RAM8: ["RAM64"],
  RAM64: ["RAM512"],
  RAM512: ["RAM4K"],
  RAM4K: ["RAM16K"],
  RAM16K: ["Memory"],
  PC: ["CPU"],
  Memory: ["Computer"],
  CPU: ["Computer"],
};

const SHOWN_USES = 3;
// R4/Hektik: wenige, ruhige Punkte; die Dauer ist der Token `celebrate`.
const PARTICLES = 8;

export type Card =
  | { kind: "built"; project: string; file: string }
  | { kind: "badge"; title: string };

function Particles() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const duration = dauer("celebrate");
    const easing =
      ref.current &&
      getComputedStyle(ref.current).getPropertyValue("--kurve-ease-out").trim();
    ref.current?.childNodes.forEach((node, i) => {
      const angle = (2 * Math.PI * i) / PARTICLES;
      const radius = 90 + (i % 2) * 30;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      (node as HTMLElement).animate?.(
        [
          { transform: "translate(0, 0)", opacity: 1 },
          { transform: `translate(${x}px, ${y}px)`, opacity: 0 },
        ],
        { duration, easing: easing || "ease-out", fill: "forwards" },
      );
    });
  }, []);
  return (
    <div
      ref={ref}
      className="particles"
      data-testid="particles"
      aria-hidden="true"
    >
      {Array.from({ length: PARTICLES }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}

export function CelebrationCard({
  card,
  onClose,
}: {
  card: Card;
  onClose: () => void;
}) {
  const heading = useId();
  const isChip =
    card.kind === "built" &&
    (CHIP_PROJECTS as Record<string, string[]>)[card.project]?.includes(
      card.file,
    );
  const uses = card.kind === "built" && isChip ? CHIP_USES[card.file] : [];
  const names =
    uses &&
    uses.slice(0, SHOWN_USES).join(", ") +
      (uses.length > SHOWN_USES ? ", …" : "");

  return (
    <article role="dialog" aria-labelledby={heading}>
      {card.kind === "built" && animationsOn() && <Particles />}
      {card.kind === "built" ? (
        <>
          <h3 id={heading}>
            {isChip ? (
              <Trans>{card.file} built</Trans>
            ) : (
              <Trans>{card.file} passed</Trans>
            )}
          </h3>
          {names && (
            <p>
              <Trans>From now on it plugs into {names}</Trans>
            </p>
          )}
        </>
      ) : (
        <>
          <p>
            <Trans>New badge</Trans>
          </p>
          <h3 id={heading}>{card.title}</h3>
        </>
      )}
      <button type="button" onClick={onClose}>
        <Trans>Continue</Trans>
      </button>
    </article>
  );
}

/** Listens for progress and shows one card after the other. */
export function Celebration() {
  const { fs } = useContext(BaseContext);
  const [cards, setCards] = useState<(Card & { id: number })[]>([]);
  const ids = useRef(0);

  useEffect(() => {
    // A badge that a practice run tips over is recorded, but not celebrated.
    let practice = false;
    const show = (card: Card) => {
      const id = ++ids.current;
      setCards((cards) => [...cards, { ...card, id }]);
    };
    const subscription = progressStore(fs).events.subscribe((event) => {
      if (isQuiet()) return;
      if (event.type === "testRun") practice = !event.own;
      else if (practice) return;
      signal(event);
      if (event.type === "firstGreen") {
        show({ kind: "built", project: event.project, file: event.file });
      } else if (event.type === "badge") {
        show({ kind: "badge", title: abzeichenTitel(event.badge.id) });
      }
    });
    return () => subscription.unsubscribe();
  }, [fs]);

  const [card] = cards;
  return (
    // Always there, so that screen readers announce a card that appears.
    <div className="Celebration" aria-live="polite">
      {card && (
        <CelebrationCard
          key={card.id}
          card={card}
          onClose={() => setCards((cards) => cards.slice(1))}
        />
      )}
    </div>
  );
}
