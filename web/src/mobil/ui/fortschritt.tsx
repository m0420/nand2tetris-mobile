import stile from "./fortschritt.module.css";

export function Fortschritt({
  wert,
  label,
  art = "balken",
}: {
  /** 0 bis 1. */
  wert: number;
  label: string;
  art?: "balken" | "ring";
}) {
  const anteil = Math.min(1, Math.max(0, wert || 0));
  const rolle = {
    role: "progressbar",
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": Math.round(anteil * 100),
  };
  if (art === "ring") {
    return (
      <svg {...rolle} className={stile.ring} viewBox="0 0 40 40">
        <circle className={stile.spur} cx="20" cy="20" r="18" />
        {anteil > 0 && (
          <circle
            className={stile.bogen}
            cx="20"
            cy="20"
            r="18"
            pathLength={100}
            strokeDasharray={`${anteil * 100} 100`}
          />
        )}
      </svg>
    );
  }
  return (
    <div {...rolle} className={stile.balken}>
      <div
        className={stile.fuellung}
        style={{ transform: `scaleX(${anteil})` }}
      />
    </div>
  );
}
