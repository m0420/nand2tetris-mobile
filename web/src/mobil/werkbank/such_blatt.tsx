// Das Blatt hinter „Suchen und Ersetzen“ im ⋯-Menü (kapitel-1.md 2.2).
import { plural, t } from "@lingui/core/macro";
import { useState } from "react";
import { Blatt } from "../ebenen/blatt";
import { Eingabe } from "../ui/eingabe";
import { Knopf } from "../ui/knopf";
import { Reihe, Stapel } from "../ui/stapel";
import { Text } from "../ui/text";
import { treffer } from "./suche";

export function SuchBlatt({
  offen,
  text,
  gesperrt = false,
  onWeiter,
  onErsetze,
  onErsetzeAlle,
  onSchliessen,
}: {
  offen: boolean;
  /** Der Text, in dem gesucht wird. */
  text: string;
  /** Nur lesen: Der eingebaute Chip läuft. */
  gesperrt?: boolean;
  onWeiter: (nadel: string) => void;
  onErsetze: (nadel: string, ersatz: string) => void;
  onErsetzeAlle: (nadel: string, ersatz: string) => void;
  onSchliessen: () => void;
}) {
  const [nadel, setNadel] = useState("");
  const [ersatz, setErsatz] = useState("");
  const anzahl = treffer(text, nadel).length;

  return (
    <Blatt
      id="such-blatt"
      offen={offen}
      titel={t`Find and replace`}
      onSchliessen={onSchliessen}
    >
      <Stapel abstand="3">
        <Eingabe
          label={t`Find`}
          platzhalter={t`Find`}
          wert={nadel}
          onAenderung={setNadel}
          enterkeyhint="search"
          onAbsenden={() => onWeiter(nadel)}
          autofokus
          code
        />
        <Eingabe
          label={t`Replace with`}
          platzhalter={t`Replace with`}
          wert={ersatz}
          onAenderung={setErsatz}
          enterkeyhint="done"
          code
        />
        <Text als="p" art="footnote" farbe="ink-2">
          {plural(anzahl, { one: "# match", other: "# matches" })}
        </Text>
        <Reihe umbruch>
          <Knopf deaktiviert={!anzahl} onDruck={() => onWeiter(nadel)}>
            {t`Find next`}
          </Knopf>
          <Knopf
            deaktiviert={!anzahl || gesperrt}
            onDruck={() => onErsetze(nadel, ersatz)}
          >
            {t`Replace`}
          </Knopf>
          <Knopf
            deaktiviert={!anzahl || gesperrt}
            onDruck={() => onErsetzeAlle(nadel, ersatz)}
          >
            {t`Replace all`}
          </Knopf>
        </Reihe>
      </Stapel>
    </Blatt>
  );
}
