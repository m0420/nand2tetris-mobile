import { useState } from "react";

export function Schlecht() {
  const [x, setX] = useState(0);
  return (
    <div onPointerMove={(e) => setX(e.clientX)}>{x}</div> // FUND
  );
}

export function wiederSchlecht(setY: (y: number) => void) {
  window.addEventListener("pointermove", (e) => setY(e.clientY)); // FUND
}
