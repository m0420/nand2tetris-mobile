import stile from "./tabelle.module.css";
import { Text } from "./text";

/** Eine kleine Wahrheitstabelle; die Zeile mit der Belegung ist markiert. */
export function Tabelle({
  label,
  kopf,
  zeilen,
  markiert,
}: {
  label: string;
  kopf: readonly string[];
  zeilen: readonly (readonly number[])[];
  markiert?: number;
}) {
  return (
    <table className={stile.tabelle} aria-label={label}>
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
          >
            {zeile.map((wert, spalte) => (
              <td key={kopf[spalte]} className={stile.zelle}>
                <Text>{wert}</Text>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
