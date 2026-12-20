import { type TouchEvent, useLayoutEffect, useRef } from "react";
import { signal } from "../../shell/feedback";
import stile from "./hack_schirm.module.css";

export const SCHIRM_BREITE = 512;
export const SCHIRM_HOEHE = 256;

function Leinwand({
  male,
  label,
  gross,
}: {
  male: (ctx: CanvasRenderingContext2D) => void;
  label: string;
  gross?: boolean;
}) {
  const leinwand = useRef<HTMLCanvasElement>(null);
  // Der Speicher meldet keine Änderung: Jedes Bild zeichnet neu.
  useLayoutEffect(() => {
    const ctx = leinwand.current?.getContext("2d");
    if (ctx) male(ctx);
  });
  return (
    <canvas
      ref={leinwand}
      className={`${stile.schirm} ${gross ? stile.gross : ""}`}
      width={SCHIRM_BREITE}
      height={SCHIRM_HOEHE}
      role="img"
      aria-label={label}
    />
  );
}

const abstand = (beruehrungen: TouchEvent["touches"]) =>
  Math.hypot(
    (beruehrungen[0]?.clientX ?? 0) - (beruehrungen[1]?.clientX ?? 0),
    (beruehrungen[0]?.clientY ?? 0) - (beruehrungen[1]?.clientY ?? 0),
  );

/** Der Hack-Bildschirm, 512 × 256; `male` zeichnet in 512 × 256 Punkten. */
export function HackSchirm({
  male,
  label,
  onDruck,
}: {
  male: (ctx: CanvasRenderingContext2D) => void;
  label: string;
  /** Antippen, etwa um das Vollbild zu öffnen; ohne ist er nur ein Bild. */
  onDruck?: () => void;
}) {
  if (!onDruck) return <Leinwand male={male} label={label} />;
  return (
    <button
      type="button"
      className={stile.knopf}
      aria-label={label}
      onClick={() => {
        signal({ type: "press" });
        onDruck();
      }}
    >
      <Leinwand male={male} label="" />
    </button>
  );
}

/**
 * Der Bildschirm im Vollbild: `zoom` mal so breit, wie er in die Höhe passt;
 * was überragt, rollt, zwei Finger ändern den Zoom.
 */
export function HackSchirmGross({
  male,
  label,
  zoom,
  onZoom,
}: {
  male: (ctx: CanvasRenderingContext2D) => void;
  label: string;
  zoom: number;
  /** Mit dem Wunsch, nicht begrenzt: der Aufrufer kennt die Stufen. */
  onZoom: (zoom: number) => void;
}) {
  // Zwei Finger: Abstand und Zoom beim Aufsetzen.
  const pinch = useRef<{ abstand: number; zoom: number }>(undefined);
  const beruehre = (e: TouchEvent) => {
    if (e.touches.length !== 2) {
      pinch.current = undefined;
      return;
    }
    pinch.current ??= { abstand: abstand(e.touches), zoom };
    const start = pinch.current;
    onZoom(
      Math.round(start.zoom * (abstand(e.touches) / (start.abstand || 1))),
    );
  };
  return (
    <div
      className={stile.voll}
      data-rollt-quer
      style={{ ["--zoom" as string]: zoom }}
      onTouchStart={beruehre}
      onTouchMove={beruehre}
      onTouchEnd={() => {
        pinch.current = undefined;
      }}
    >
      <Leinwand male={male} label={label} gross />
    </div>
  );
}
