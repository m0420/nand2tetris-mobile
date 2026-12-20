import { type CSSProperties, useEffect, useRef } from "react";
import { signal } from "../../shell/feedback";
import stil from "./wahrheitstabelle.module.css";

export interface TabellenSpalte {
  titel: string;
  /** `ist` kann abweichen; `soll` und `ein` stehen vorab fest. */
  rolle: "ein" | "soll" | "ist";
}

export interface TabellenZeile {
  werte: string[];
  zustand?: "laeuft" | "gruen" | "rot";
  /** Je Spalte: Der Wert weicht ab. */
  falsch?: boolean[];
}

export interface TabellenProps {
  /** Name für VoiceOver. */
  name: string;
  spalten: TabellenSpalte[];
  zeilen: TabellenZeile[];
  /** Ein Druck auf eine Zeile; `beschreibung` benennt ihn. */
  onZeile?: {
    beschreibung: (zeile: number) => string;
    tu: (zeile: number) => void;
  };
  /** Diese Zeile rückt in den Ausschnitt. */
  zeige?: number;
  /** Die Zeilen schreiben sich nacheinander ein. */
  schreibt?: boolean;
}

/** Wahrheitstabelle; bei AX-Schrift werden die Zeilen zu Karten. */
export function Wahrheitstabelle({
  name,
  spalten,
  zeilen,
  onZeile,
  zeige,
  schreibt,
}: TabellenProps) {
  const koerper = useRef<HTMLTableSectionElement>(null);
  useEffect(() => {
    if (zeige === undefined) return;
    // jsdom kennt `scrollIntoView` nicht.
    koerper.current?.rows[zeige]?.scrollIntoView?.({ block: "nearest" });
  }, [zeige]);

  return (
    // Breite Tabellen rollen quer; ohne Zeilenknöpfe nur mit Fokus.
    <div className={stil.rolle} data-rollt-quer tabIndex={onZeile ? -1 : 0}>
      <table className={stil.tabelle} aria-label={name}>
        <thead>
          <tr>
            {spalten.map((spalte) => (
              <th key={spalte.titel} scope="col" data-rolle={spalte.rolle}>
                {spalte.titel}
              </th>
            ))}
          </tr>
        </thead>
        <tbody ref={koerper}>
          {zeilen.map((zeile, i) => (
            <tr
              key={i}
              data-zustand={zeile.zustand}
              data-tippbar={onZeile ? "" : undefined}
              data-schreibt={schreibt || undefined}
              style={{ "--zeile": i } as CSSProperties}
              onClick={
                onZeile &&
                (() => {
                  signal({ type: "key" });
                  onZeile.tu(i);
                })
              }
            >
              {spalten.map((spalte, j) => {
                const wert = (
                  <>
                    <span className={stil.name}>{spalte.titel}</span>
                    {zeile.werte[j]}
                  </>
                );
                return (
                  <td
                    key={spalte.titel}
                    data-rolle={spalte.rolle}
                    data-falsch={zeile.falsch?.[j] || undefined}
                  >
                    {/* Die erste Zelle trägt den Knopf der Zeile. */}
                    {j === 0 && onZeile ? (
                      <button
                        type="button"
                        className={stil.knopf}
                        aria-label={`${spalte.titel} ${zeile.werte[j]}. ${onZeile.beschreibung(i)}`}
                      >
                        {wert}
                      </button>
                    ) : (
                      wert
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
