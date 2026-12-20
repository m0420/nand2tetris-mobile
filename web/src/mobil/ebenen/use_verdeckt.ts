import { useEffect, useState } from "react";

/** Höhe, die Tastatur und Zoom unten vom Fenster verdecken. */
export function useVerdeckt(): number {
  const [verdeckt, setVerdeckt] = useState(0);
  useEffect(() => {
    const sicht = window.visualViewport;
    if (!sicht) return;
    const messen = () =>
      setVerdeckt(
        Math.max(0, window.innerHeight - sicht.height - sicht.offsetTop),
      );
    messen();
    sicht.addEventListener("resize", messen);
    sicht.addEventListener("scroll", messen);
    return () => {
      sicht.removeEventListener("resize", messen);
      sicht.removeEventListener("scroll", messen);
    };
  }, []);
  return verdeckt;
}
