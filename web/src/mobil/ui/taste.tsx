import { type PointerEvent, type ReactNode, useState } from "react";
import { createPortal } from "react-dom";
import { signal } from "../../shell/feedback";
import { useGeste } from "../ebenen/use_geste";
import { karteAttr } from "./karte";
import stil from "./taste.module.css";

export type TasteProps = {
  /** Name für VoiceOver und die Großansicht. */
  label: string;
  /** Sichtbar auf der Taste: Zeichen, Name oder Symbol. */
  kappe: ReactNode;
  /** Wort neben dem Symbol; bei AX-Schrift bleibt nur das Symbol. */
  wort?: string;
  /** Kleines Zeichen in der Ecke: Die Taste hat eine Zweitbelegung. */
  marke?: ReactNode;
  /** Nur im AX-Layout zu sehen. */
  nurAx?: boolean;
  onDruck: () => void;
  /** Zweitbelegung. Bei AX-Schrift zeigt langer Druck die Großansicht. */
  onLang?: () => void;
};

const istAx = () => document.documentElement.dataset.schrift === "ax";

/** Eine Taste der Tastaturzeile, 40 × 44 sichtbar, 44 breit zu treffen. */
export function Taste({
  label,
  kappe,
  wort,
  marke,
  nurAx,
  onDruck,
  onLang,
}: TasteProps) {
  const [gross, setGross] = useState(false);
  const druecke = () => {
    signal({ type: "key" });
    onDruck();
  };
  const geste = useGeste(
    () => istAx() || onLang !== undefined,
    (ausgang) => {
      if (ausgang.art !== "langerDruck") return;
      if (istAx()) {
        setGross(true);
        return;
      }
      signal({ type: "key" });
      onLang?.();
    },
  );

  // Wie die iOS-Großansicht: Loslassen löst aus, Wegziehen bricht ab. Den
  // Klick danach schluckt useGeste.
  const loslassen = (ereignis: PointerEvent<HTMLButtonElement>) => {
    geste.onPointerUp(ereignis);
    if (!gross) return;
    setGross(false);
    const r = ereignis.currentTarget.getBoundingClientRect();
    const { clientX: x, clientY: y } = ereignis;
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) druecke();
  };

  return (
    <>
      <button
        type="button"
        className={stil.taste}
        aria-label={label}
        data-breit={wort !== undefined || undefined}
        data-nur-ax={nurAx || undefined}
        {...geste}
        onPointerUp={loslassen}
        onPointerCancel={() => {
          geste.onPointerCancel();
          setGross(false);
        }}
        onClick={druecke}
      >
        {wort !== undefined && <span className={stil.wort}>{wort}</span>}
        {kappe}
        {marke && (
          <span className={stil.marke} aria-hidden>
            {marke}
          </span>
        )}
      </button>
      {gross &&
        createPortal(
          <Grossansicht label={label} kappe={kappe} />,
          document.body,
        )}
    </>
  );
}

/**
 * Das Popup in der Bildschirmmitte, über der Leiste und nie unter dem Finger:
 * Sonst schickt WebKit den Klick dorthin.
 */
export function Grossansicht({
  label,
  kappe,
}: Pick<TasteProps, "label" | "kappe">) {
  return (
    <div {...karteAttr("hinweis", { zusatz: stil.grossansicht })} aria-hidden>
      <span>{kappe}</span>
      <span>{label}</span>
    </div>
  );
}

/** Strich zwischen den Gruppen der Tastaturzeile. */
export function Trenner() {
  return <span className={stil.trenner} aria-hidden />;
}
