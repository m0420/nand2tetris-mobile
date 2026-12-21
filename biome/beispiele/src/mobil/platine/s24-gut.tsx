import { useRef, useState } from "react";

export function Gut() {
  const stand = useRef(0);
  const [fertig, setFertig] = useState(false);
  return (
    <div
      onPointerMove={(e) => {
        stand.current = e.clientX;
      }}
      onPointerUp={() => setFertig(true)}
    >
      {fertig}
    </div>
  );
}
