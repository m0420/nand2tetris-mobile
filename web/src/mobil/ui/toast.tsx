import type { ReactNode } from "react";
import stil from "./toast.module.css";

/**
 * Nur die Darstellung. Wann ein Toast erscheint, wo er liegt und dass es
 * höchstens einen gibt, regelt ebenen/.
 */
export function Toast({ children }: { children: ReactNode }) {
  return (
    <div className={stil.toast} role="status" data-animiert>
      {children}
    </div>
  );
}
