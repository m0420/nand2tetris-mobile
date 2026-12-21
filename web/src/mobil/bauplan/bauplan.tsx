/** Die Wurzel von „Bauen“: die Kapitel als Schichten und der Werkzeugkasten. */
import { Trans, useLingui } from "@lingui/react/macro";
import type { ProgressData } from "@nand2tetris/components/stores/progress.store.js";
import { useEffect, useRef, useState } from "react";
import { SEITEN_TITEL, WERKZEUGKASTEN } from "../kapitel/werkzeuge";
import { kapitelVon } from "../nav/rueckkehr";
import { GrundsteinBlatt } from "../platine/grundstein_blatt";
import { chipsVon, manifestVon, projektVon, weiter } from "../platine/modell";
import { Abschnitt } from "../ui/abschnitt";
import { Bildschirm } from "../ui/bildschirm";
import { Liste, Zeile } from "../ui/liste";
import { markiert } from "../ui/markiert";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { Schicht } from "../ui/schicht";
import { Stapel } from "../ui/stapel";
import { Text } from "../ui/text";
import { WeiterKarte } from "../ui/weiter_karte";
import { useFortschritt } from "../zustand/use_fortschritt";
import { bauplanSchichten, GRUNDSTEIN, GRUNDSTEIN_KAPITEL } from "./modell";

export interface BauplanAnsichtProps {
  fortschritt: ProgressData;
  onKapitel: (kapitel: string) => void;
  /** Direkt zurück zu einem Chip. */
  onWeiter: (kapitel: string, chip: string) => void;
  onGrundstein: () => void;
  onWerkzeug: (seite: string) => void;
}

export function BauplanAnsicht({
  fortschritt,
  onKapitel,
  onWeiter,
  onGrundstein,
  onWerkzeug,
}: BauplanAnsichtProps) {
  const { t, i18n } = useLingui();
  const projekt = kapitelVon(fortschritt.last?.project);
  const aktuell = Number(projekt);
  const manifest = manifestVon(projekt);
  const chips = manifest ? chipsVon(manifest) : [];
  const chip = weiter(fortschritt, projekt, chips);
  const folgendes =
    chips.length > 0 && !chip
      ? manifestVon(projektVon(aktuell + 1))
      : undefined;
  const ziel = aktuell + 1;

  // Das aktuelle Kapitel rollt nur in die obere Hälfte, wenn es sonst nicht
  // zu sehen wäre. Sonst bleibt die Weiter-Karte oben im Bild.
  const zeile = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const flaeche = zeile.current?.closest("main");
    if (!zeile.current || !flaeche) return;
    const oben =
      zeile.current.getBoundingClientRect().top -
      flaeche.getBoundingClientRect().top;
    const unten = oben + zeile.current.getBoundingClientRect().height;
    const sichtbar = oben >= 0 && unten <= flaeche.clientHeight;
    if (!sichtbar) {
      flaeche.scrollTop += oben - flaeche.clientHeight / 4;
    }
  }, []);

  return (
    <Bildschirm
      schluessel="bauplan"
      kopf={<Navigationsleiste titel={t`Blueprint`} gross />}
    >
      <Stapel abstand="4">
        <Text als="p" farbe="ink-2">
          {markiert(
            t`From a \`${GRUNDSTEIN}\` *gate* to an operating system, layer by layer.`,
          )}
        </Text>
        {chip && (
          <WeiterKarte
            ueber={fortschritt.last ? t`Continue with` : t`Start with`}
            titel={chip}
            aktion={fortschritt.last ? t`Continue` : t`Start`}
            onDruck={() => onWeiter(projekt, chip)}
          />
        )}
        {folgendes && (
          <WeiterKarte
            ueber={t`Next`}
            titel={t`Chapter ${ziel}`}
            aktion={t`Start`}
            onDruck={() => onKapitel(projektVon(ziel))}
          />
        )}
        <Stapel abstand="2">
          {bauplanSchichten(fortschritt).map((schicht) => {
            const { nummer, gruen, alle } = schicht;
            const zahl = projektVon(nummer);
            if (!schicht.manifest) {
              return (
                <Schicht
                  key={nummer}
                  nummer={zahl}
                  titel={GRUNDSTEIN ?? ""}
                  ende={t`built in`}
                  label={t`${GRUNDSTEIN}, built in`}
                  schraffiert
                  onDruck={onGrundstein}
                />
              );
            }
            const titel = i18n._(schicht.manifest.titel);
            const ist = nummer === aktuell;
            // Ohne Fortschritt steht nur beim aktuellen Kapitel eine Zahl.
            const zeigtZahl = gruen > 0 || (ist && alle !== undefined);
            const ende = zeigtZahl
              ? alle === undefined
                ? `${gruen}`
                : `${gruen}/${alle}`
              : t`open`;
            const stand =
              zeigtZahl && alle !== undefined
                ? t`${gruen} of ${alle} built`
                : zeigtZahl
                  ? t`${gruen} built`
                  : t`open`;
            return (
              <div key={nummer} ref={ist ? zeile : undefined}>
                <Schicht
                  nummer={zahl}
                  titel={titel}
                  ende={ende}
                  label={t`Chapter ${nummer}, ${titel}, ${stand}`}
                  fuellung={alle ? gruen / alle : 0}
                  aktuell={ist}
                  versiegelt={gruen === alle}
                  onDruck={() => onKapitel(zahl)}
                />
              </div>
            );
          })}
        </Stapel>
        <Abschnitt titel={t`Toolbox`}>
          <Liste>
            {WERKZEUGKASTEN.map(({ seite, unter }) => (
              <Zeile
                key={seite}
                titel={i18n._(SEITEN_TITEL[seite])}
                unter={i18n._(unter)}
                pfeil
                onDruck={() => onWerkzeug(seite)}
              />
            ))}
          </Liste>
        </Abschnitt>
      </Stapel>
    </Bildschirm>
  );
}

export function Bauplan(
  props: Pick<BauplanAnsichtProps, "onKapitel" | "onWeiter" | "onWerkzeug">,
) {
  const { fortschritt } = useFortschritt();
  const [nand, setNand] = useState(false);
  return (
    <>
      <BauplanAnsicht
        {...props}
        fortschritt={fortschritt}
        onGrundstein={() => setNand(true)}
      />
      <GrundsteinBlatt
        manifest={GRUNDSTEIN_KAPITEL}
        id="bauplan/nand"
        offen={nand}
        onSchliessen={() => setNand(false)}
      />
    </>
  );
}
