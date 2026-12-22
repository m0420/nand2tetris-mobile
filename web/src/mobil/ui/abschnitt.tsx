import { type ReactNode, useId } from "react";
import stile from "./abschnitt.module.css";
import { Text } from "./text";

export function Abschnitt({
  titel,
  children,
}: {
  titel: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      className={stile.abschnitt}
      aria-labelledby={id}
      // Den Abstand zur Gruppe davor setzt der Stapel.
      data-abschnitt
    >
      <div className={stile.kopf}>
        <Text art="group" als="h2" farbe="ink-2" id={id}>
          {titel}
        </Text>
      </div>
      {children}
    </section>
  );
}
