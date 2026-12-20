// Das Bauteil-Blatt (kapitel-1.md 2.3). Lernschutz: die erlaubten Chips in
// Kursreihenfolge, nie nach Passung sortiert, mit leeren Anschlüssen.
import { t } from "@lingui/core/macro";
import type { ProgressData } from "@nand2tetris/components/stores/progress.store.js";
import { Fragment, useEffect, useState } from "react";
import { HdlSignatures } from "../../languages/hdl";
import { partGroup, partSignature } from "../../shell/part_picker";
import { Blatt } from "../ebenen/blatt";
import { Eingabe } from "../ui/eingabe";
import { Liste, Zeile } from "../ui/liste";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";

export function BauteilBlatt({
  offen,
  teile,
  onWahl,
  onSchliessen,
  mitTastatur = false,
  fortschritt = {},
}: {
  offen: boolean;
  /** Aus `allowedParts`, in dessen Reihenfolge. */
  teile: string[];
  onWahl: (signatur: string) => void;
  onSchliessen: () => void;
  /** Die Tastatur war offen: Das Suchfeld übernimmt den Fokus. */
  mitTastatur?: boolean;
  /** Teststände je Datei: Ein Haken steht an jedem grünen Kurs-Chip. */
  fortschritt?: ProgressData["files"];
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
  // Überschriften, wo in der Reihenfolge eine neue Herkunft beginnt.
  const gruppen: { gruppe: ReturnType<typeof partGroup>; namen: string[] }[] =
    [];
  for (const name of teile) {
    if (!name.toLowerCase().includes(nadel)) continue;
    const gruppe = partGroup(name);
    const letzte = gruppen.at(-1);
    if (letzte?.gruppe === gruppe) letzte.namen.push(name);
    else gruppen.push({ gruppe, namen: [name] });
  }
  const ueberschrift = (gruppe: ReturnType<typeof partGroup>) =>
    gruppe === "builtin"
      ? t`Built in`
      : gruppe === "own"
        ? t`Your own`
        : t`Chapter ${gruppe}`;
  // Eigene und eingebaute Chips haben keinen Test.
  const gruen = (name: string) => {
    const gruppe = partGroup(name);
    if (typeof gruppe !== "number") return false;
    return fortschritt[`${String(gruppe).padStart(2, "0")}/${name}`]?.passed;
  };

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
        autofokus={mitTastatur}
        code
      />
      <Text als="p" art="footnote" farbe="ink-2">
        {t`✓ Test passed. Computation always uses the built-in version.`}
      </Text>
      {gruppen.map(({ gruppe, namen }) => (
        <Fragment key={namen[0]}>
          <Text als="h3" art="group" farbe="ink-2">
            {ueberschrift(gruppe)}
          </Text>
          <Liste>
            {namen.map((name) => {
              // Bis partSignature antwortet, steht die feste Signatur da: So
              // springt das Blatt beim Öffnen nicht.
              const signatur = signaturen[name] ?? HdlSignatures[name];
              return (
                <Zeile
                  key={name}
                  titel={name}
                  unter={signatur}
                  ende={
                    gruen(name) ? (
                      <Symbol name="check" label={t`Test passed`} />
                    ) : undefined
                  }
                  onDruck={() => onWahl(signatur)}
                />
              );
            })}
          </Liste>
        </Fragment>
      ))}
    </Blatt>
  );
}
