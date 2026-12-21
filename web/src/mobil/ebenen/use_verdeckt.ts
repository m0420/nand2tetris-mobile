import { useEffect, useState, useSyncExternalStore } from "react";
import { keyboard } from "../../platform";

/** Höhe, die Tastatur und Zoom unten vom Fenster verdecken. */
export function useVerdeckt(): number {
  const [sicht, setSicht] = useState(0);
  useEffect(() => {
    const fenster = window.visualViewport;
    if (!fenster) return;
    const messen = () =>
      setSicht(
        Math.max(0, window.innerHeight - fenster.height - fenster.offsetTop),
      );
    messen();
    fenster.addEventListener("resize", messen);
    fenster.addEventListener("scroll", messen);
    return () => {
      fenster.removeEventListener("resize", messen);
      fenster.removeEventListener("scroll", messen);
    };
  }, []);
  // In der App ändert die Tastatur `visualViewport` nicht; das Plugin meldet
  // ihre Höhe.
  const tastatur = useSyncExternalStore(keyboard.subscribe, keyboard.height);
  return Math.max(sicht, tastatur);
}
