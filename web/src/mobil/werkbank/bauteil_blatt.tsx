// Das Bauteil-Blatt (kapitel-1.md 2.3). Lernschutz: die erlaubten Chips in
// Kursreihenfolge, nie nach Passung sortiert, mit leeren Anschlüssen.
import { t } from "@lingui/core/macro";
import { useEffect, useState } from "react";
import { HdlSignatures } from "../../languages/hdl";
import { partSignature } from "../../shell/part_picker";
import { Blatt } from "../ebenen/blatt";
import { Eingabe } from "../ui/eingabe";
import { Liste, Zeile } from "../ui/liste";

export function BauteilBlatt({
  offen,
  teile,
  onWahl,
  onSchliessen,
}: {
  offen: boolean;
  /** Aus `allowedParts`, in dessen Reihenfolge. */
  teile: string[];
  onWahl: (signatur: string) => void;
  onSchliessen: () => void;
}) {
  const [suche, setSuche] = useState("");
  // Vorab geladen: Eingesetzt wird noch im Tipp, sonst öffnet iOS die Tastatur
  // nicht wieder.
  const [signaturen, setSignaturen] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!offen) return;
    setSuche("");
    let aktuell = true;
    Promise.all(
      teile.map(async (name) => [name, await partSignature(name)]),
    ).then((eintraege) => {
      if (aktuell) setSignaturen(Object.fromEntries(eintraege));
    });
    return () => {
      aktuell = false;
    };
  }, [offen, teile]);

  const nadel = suche.trim().toLowerCase();

  return (
    <Blatt
      id="bauteil-blatt"
      offen={offen}
      titel={t`Insert part`}
      onSchliessen={onSchliessen}
    >
      <Eingabe
        label={t`Search parts`}
        platzhalter={t`Search parts`}
        wert={suche}
        onAenderung={setSuche}
        enterkeyhint="done"
        code
      />
      <Liste>
        {teile
          .filter((name) => name.toLowerCase().includes(nadel))
          .map((name) => {
            // Bis partSignature antwortet, steht die feste Signatur da: So
            // springt das Blatt beim Öffnen nicht.
            const signatur = signaturen[name] ?? HdlSignatures[name];
            return (
              <Zeile
                key={name}
                titel={name}
                unter={signatur}
                onDruck={() => onWahl(signatur)}
              />
            );
          })}
      </Liste>
    </Blatt>
  );
}
