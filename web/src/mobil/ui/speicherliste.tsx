import {
  type RefObject,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { signal } from "../../shell/feedback";
import stile from "./speicherliste.module.css";

/** Höhe einer Zeile in Pixeln, mindestens eine Berührfläche. */
export const ZEILE = 44;
const SICHTBAR = 5;
/** Zeilen, die über und unter dem Ausschnitt schon stehen. */
const UEBER = 2;

export interface SpeicherlisteGriff {
  /** Rückt die Zeile in die Mitte, soweit Anfang und Ende es zulassen. */
  rolleZu: (zeile: number) => void;
}

/**
 * Ein Speicher als lange Liste: Adresse links, Wert rechts. Nur die Zeilen im
 * Bild gibt es im Baum; die Zeile `aktuell` ist markiert.
 */
export function Speicherliste({
  label,
  groesse,
  aktuell,
  text,
  beschrifte,
  onZeile,
  griff,
}: {
  label: string;
  groesse: number;
  aktuell: number;
  /** Der Wert einer Zeile, fertig formatiert. */
  text: (zeile: number) => string;
  /** Der Name einer Zeile für VoiceOver, mit dem Wert. */
  beschrifte: (zeile: number, wert: string) => string;
  onZeile: (zeile: number) => void;
  griff: RefObject<SpeicherlisteGriff | null>;
}) {
  const liste = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const [oben, setOben] = useState(0);
  // Bei großer Schrift bricht der Wert um; dann sind die Zeilen höher.
  const [zeile, setZeile] = useState(ZEILE);
  const sichtbar = Math.min(groesse, zeile > ZEILE ? 3 : SICHTBAR);

  useImperativeHandle(griff, () => ({
    rolleZu: (nummer) => {
      const element = liste.current;
      if (!element) return;
      const mitte = nummer * zeile - ((sichtbar - 1) / 2) * zeile;
      element.scrollTop = Math.max(0, mitte);
      setOben(element.scrollTop);
    },
  }));

  // Die Probezeile trägt den breitesten Wert und sagt, wie hoch eine Zeile wird.
  useLayoutEffect(() => {
    const gemessen = probe.current?.getBoundingClientRect().height ?? 0;
    const hoehe = Math.max(ZEILE, Math.ceil(gemessen));
    if (hoehe !== zeile) setZeile(hoehe);
  });

  // Wächst die Zeile, bleibt die oberste Zeile oben.
  const vorher = useRef(zeile);
  useLayoutEffect(() => {
    const element = liste.current;
    if (element && vorher.current !== zeile) {
      element.scrollTop =
        Math.round(element.scrollTop / vorher.current) * zeile;
      setOben(element.scrollTop);
    }
    vorher.current = zeile;
  }, [zeile]);

  // Bleibt die Liste stehen, wenn der Speicher sich ändert, weiß sie ihre Zeilen.
  useEffect(() => {
    if (liste.current) setOben(liste.current.scrollTop);
  }, []);

  const erste = Math.max(0, Math.floor(oben / zeile) - UEBER);
  const letzte = Math.min(groesse - 1, erste + sichtbar + 2 * UEBER);

  return (
    <div
      ref={liste}
      className={stile.liste}
      data-rollfeld
      style={{ height: sichtbar * zeile }}
      role="group"
      aria-label={label}
      onScroll={(e) => setOben(e.currentTarget.scrollTop)}
    >
      <div className={stile.hoehe} style={{ height: groesse * zeile }}>
        <div ref={probe} className={stile.probe} aria-hidden="true" inert>
          <span className={`${stile.adresse} ${stile.zahl}`}>
            {groesse - 1}
          </span>
          <span className={stile.zahl}>{"0".repeat(16)}</span>
        </div>
        {Array.from({ length: letzte - erste + 1 }, (_, n) => {
          const i = erste + n;
          const wert = text(i);
          return (
            <button
              key={i}
              type="button"
              className={stile.zeile}
              style={{ top: i * zeile, height: zeile }}
              aria-current={i === aktuell ? "true" : undefined}
              aria-label={beschrifte(i, wert)}
              onClick={() => {
                signal({ type: "press" });
                onZeile(i);
              }}
            >
              <span className={`${stile.adresse} ${stile.zahl}`}>{i}</span>
              <span className={stile.zahl}>{wert}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
