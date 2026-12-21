import { signal } from "../../shell/feedback";
import fokus from "./fokus.module.css";
import stile from "./tabelle.module.css";
import { Text } from "./text";

/**
 * Eine kleine Wahrheitstabelle; die Zeile mit der Belegung ist markiert. Mit
 * `onZeile` ist jede Zeile ein Druckfeld, das die Belegung setzt.
 */
export function Tabelle({
  label,
  kopf,
  zeilen,
  markiert,
  onZeile,
  gross = false,
}: {
  label: string;
  kopf: readonly string[];
  zeilen: readonly (readonly number[])[];
  markiert?: number;
  /** `beschreibung` benennt die Zeile für VoiceOver. */
  onZeile?: {
    beschreibung: (zeile: number) => string;
    tu: (zeile: number) => void;
  };
  /** Größere Ziffern und höhere Zeilen, wie auf dem Spickzettel. */
  gross?: boolean;
}) {
  return (
    <table
      className={`${stile.tabelle} ${gross ? stile.gross : ""}`}
      aria-label={label}
    >
      <thead>
        <tr>
          {kopf.map((spalte) => (
            <th key={spalte} className={stile.zelle} scope="col">
              <Text art="footnote" farbe="ink-2">
                {spalte}
              </Text>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {zeilen.map((zeile, i) => (
          <tr
            key={zeile.join()}
            className={i === markiert ? stile.markiert : undefined}
            aria-current={i === markiert || undefined}
            data-tippbar={onZeile ? "" : undefined}
            onClick={
              onZeile &&
              (() => {
                signal({ type: "key" });
                onZeile.tu(i);
              })
            }
          >
            {zeile.map((wert, spalte) => {
              const inhalt = gross ? (
                <span className={stile.ziffer} data-wert={wert}>
                  {wert}
                </span>
              ) : (
                <Text>{wert}</Text>
              );
              return (
                <td key={kopf[spalte]} className={stile.zelle}>
                  {/* Die erste Zelle trägt den Knopf der Zeile. */}
                  {spalte === 0 && onZeile ? (
                    <button
                      type="button"
                      className={`${stile.knopf} ${fokus.ring}`}
                      aria-label={onZeile.beschreibung(i)}
                    >
                      {inhalt}
                    </button>
                  ) : (
                    inhalt
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
