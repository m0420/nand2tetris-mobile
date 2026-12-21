import { useEffect } from "react";

export function Schlecht({ dunkel }: { dunkel: boolean }) {
  useEffect(() => { // FUND
    document.documentElement.dataset.theme = dunkel ? "dark" : "light";
  }, [dunkel]);
  return null;
}
