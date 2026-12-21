import { useEffect, useLayoutEffect } from "react";

export function Gut({ dunkel, titel }: { dunkel: boolean; titel: string }) {
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dunkel ? "dark" : "light";
  }, [dunkel]);
  useEffect(() => {
    document.title = titel;
  }, [titel]);
  return null;
}
