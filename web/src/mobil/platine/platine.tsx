/** Die Platine eines Kapitels: seine Chips als Bausteine und womit es weitergeht. */
import { plural } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  type Day,
  type ProgressData,
  streak,
} from "@nand2tetris/components/stores/progress.store.js";
import { useEffect, useState } from "react";
import { Blatt } from "../ebenen/blatt";
import { SEITEN_TITEL, WERKZEUG_SEITE } from "../kapitel/werkzeuge";
import { Abschnitt } from "../ui/abschnitt";
import { Baustein } from "../ui/baustein";
import { Bildschirm } from "../ui/bildschirm";
import { Busleitung } from "../ui/busleitung";
import { Karte } from "../ui/karte";
import { Knopf } from "../ui/knopf";
import { Leerzustand } from "../ui/leerzustand";
import { markiert } from "../ui/markiert";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { Schicht } from "../ui/schicht";
import { Raster, Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";
import { WeiterKarte } from "../ui/weiter_karte";
import { useFortschritt } from "../zustand/use_fortschritt";
import { GrundsteinBlatt } from "./grundstein_blatt";
import { gemerkt, merke } from "./merker";
import {
  chipsVon,
  chipZustand,
  erstesMal,
  manifestVon,
  projektVon,
  stand,
  weiter,
  willkommen,
} from "./modell";
import { Vorschau } from "./vorschau";

export interface PlatineAnsichtProps {
  /** Zweistellige Kapitelnummer. */
  kapitel: string;
  fortschritt: ProgressData;
  heute: Day;
  /** Die Karte zum ersten Start wurde schon weggelegt. */
  begruesst: boolean;
  onBegruesst: () => void;
  /** Der Grundstein wird aufgestempelt. */
  stempelt?: boolean;
  /** Die Sammelleitung füllt sich gerade. */
  feiert?: boolean;
  onChip: (chip: string) => void;
  onVorschau: (chip: string) => void;
  onGrundstein: () => void;
  onNaechstes: (kapitel: string) => void;
  onWerkzeug: (seite: string) => void;
  onZurueck: () => void;
}

export function PlatineAnsicht({
  kapitel,
  fortschritt,
  heute,
  begruesst,
  onBegruesst,
  stempelt,
  feiert,
  onChip,
  onVorschau,
  onGrundstein,
  onNaechstes,
  onWerkzeug,
  onZurueck,
}: PlatineAnsichtProps) {
  const { t, i18n } = useLingui();
  const nummer = Number(kapitel);
  const manifest = manifestVon(kapitel);
  const chips = manifest ? chipsVon(manifest) : [];
  const projekt = projektVon(nummer);
  const naechster = weiter(fortschritt, projekt, chips);
  const komplett = chips.length > 0 && naechster === undefined;
  const { gruen } = stand(fortschritt, projekt);
  const serie = streak(fortschritt, heute);
  const neu = erstesMal(fortschritt);
  const folgendes = manifestVon(projektVon(nummer + 1));
  const titel = manifest ? i18n._(manifest.titel) : "";
  const grundstein = manifest?.grundstein;
  const gesamt = chips.length;
  const laenge = serie.current;
  const bester = serie.best;
  const ziel = nummer + 1;
  const erster = chips[0];
  const serienText =
    laenge > 0
      ? plural(laenge, { one: "#-day streak", other: "#-day streak" })
      : t`new streak`;

  return (
    <Bildschirm
      schluessel={`platine/${kapitel}`}
      kopf={
        <Navigationsleiste
          titel={t`Chapter ${nummer}`}
          gross
          onZurueck={onZurueck}
          zurueckText={t`Blueprint`}
        />
      }
    >
      <Stapel abstand="4">
        <Stapel abstand="1">
          <Text art="title-small" als="h2">
            {titel}
          </Text>
          {gesamt > 0 && (
            <Text art="footnote" farbe="ink-2">
              <Trans>
                {gruen} of {gesamt} built · {serienText}
              </Trans>
            </Text>
          )}
        </Stapel>

        {chips.length > 0 && neu && !begruesst && (
          <Karte art="hinweis">
            <Stapel>
              <Text als="p">
                {markiert(
                  t`Everything in this course is made from a single part: \`${grundstein}\`. Your first *chip* of your own is \`${erster}\`.`,
                )}
              </Text>
              <Knopf onDruck={onBegruesst}>
                <Trans>Got it</Trans>
              </Knopf>
            </Stapel>
          </Karte>
        )}
        {chips.length > 0 && willkommen(fortschritt, heute) && (
          <Karte art="hinweis">
            <Text als="p">
              {t`Welcome back. Your best streak: ${plural(bester, {
                one: "# day",
                other: "# days",
              })}.`}
            </Text>
          </Karte>
        )}

        {naechster && (
          <WeiterKarte
            ueber={neu ? t`Start with` : t`Continue with`}
            titel={naechster}
            aktion={neu ? t`Start` : t`Continue`}
            onDruck={() => onChip(naechster)}
          />
        )}
        {komplett && (
          <Karte art="betont">
            <Stapel ausrichtung="mitte">
              <Symbol name="seal" />
              <Text als="p">
                <Trans>{titel}: complete</Trans>
              </Text>
            </Stapel>
          </Karte>
        )}
        {komplett && folgendes && (
          <WeiterKarte
            ueber={t`Next`}
            titel={t`Chapter ${ziel}`}
            aktion={t`Start`}
            onDruck={() => onNaechstes(projektVon(ziel))}
          />
        )}

        {grundstein && (
          <Schicht
            titel={grundstein}
            unter={t`Built in. Tap to try it.`}
            label={t`${grundstein}, built in`}
            schraffiert
            stempelt={stempelt}
            onDruck={onGrundstein}
          />
        )}
        {manifest?.gruppen.map((gruppe) => (
          <Abschnitt key={gruppe.chips[0]} titel={i18n._(gruppe.titel)}>
            <Raster spalten={4} abstand="2" beiAx={1}>
              {gruppe.chips.map((chip) => (
                <Baustein
                  key={chip}
                  name={chip}
                  zustand={chipZustand(fortschritt, projekt, chip, naechster)}
                  anschluesse={manifest.anschluesse?.[chip]}
                  onDruck={() => onChip(chip)}
                  onLangDruck={() => onVorschau(chip)}
                />
              ))}
            </Raster>
          </Abschnitt>
        ))}
        {gesamt > 0 && folgendes && (
          <Busleitung
            ziel={t`to chapter ${ziel}`}
            voll={komplett}
            fuellt={feiert}
          />
        )}

        {manifest && gesamt === 0 && (
          <Leerzustand
            symbol={<Symbol name="tool" />}
            satz={t`This chapter has no board yet.`}
            aktion={
              <Knopf
                onDruck={() => onWerkzeug(WERKZEUG_SEITE[manifest.werkzeug])}
              >
                {i18n._(SEITEN_TITEL[WERKZEUG_SEITE[manifest.werkzeug]])}
              </Knopf>
            }
          />
        )}
      </Stapel>
    </Bildschirm>
  );
}

export function Platine({
  kapitel,
  onChip,
  onNaechstes,
  onWerkzeug,
  onZurueck,
}: Pick<
  PlatineAnsichtProps,
  "kapitel" | "onChip" | "onNaechstes" | "onWerkzeug" | "onZurueck"
>) {
  const { i18n } = useLingui();
  const { fortschritt, heute } = useFortschritt();
  const [blatt, setBlatt] = useState<"nand" | { chip: string }>();
  const [begruesst, setBegruesst] = useState(() => gemerkt("begruesst"));
  const [stempelt] = useState(() => !gemerkt("nand-gestempelt"));
  const manifest = manifestVon(kapitel);
  const projekt = projektVon(Number(kapitel));
  const chips = manifest ? chipsVon(manifest) : [];
  const naechster = weiter(fortschritt, projekt, chips);
  const komplett = chips.length > 0 && naechster === undefined;
  const [schonGefeiert] = useState(() => gemerkt(`gefeiert/${kapitel}`));

  useEffect(() => {
    if (manifest?.grundstein) merke("nand-gestempelt");
  }, [manifest]);
  useEffect(() => {
    if (komplett) merke(`gefeiert/${kapitel}`);
  }, [komplett, kapitel]);

  const zu = () => setBlatt(undefined);
  const chip = typeof blatt === "object" ? blatt.chip : undefined;
  const eintrag = chip ? fortschritt.files[`${projekt}/${chip}`] : undefined;
  const auftrag = chip ? manifest?.auftrag[chip] : undefined;

  return (
    <>
      <PlatineAnsicht
        kapitel={kapitel}
        fortschritt={fortschritt}
        heute={heute}
        begruesst={begruesst}
        onBegruesst={() => {
          merke("begruesst");
          setBegruesst(true);
        }}
        stempelt={stempelt}
        feiert={komplett && !schonGefeiert}
        onChip={onChip}
        onVorschau={(chip) => setBlatt({ chip })}
        onGrundstein={() => setBlatt("nand")}
        onNaechstes={onNaechstes}
        onWerkzeug={onWerkzeug}
        onZurueck={onZurueck}
      />
      <GrundsteinBlatt
        manifest={manifest}
        id={`platine/${kapitel}/nand`}
        offen={blatt === "nand"}
        onSchliessen={zu}
      />
      <Blatt
        id={`platine/${kapitel}/vorschau`}
        offen={chip !== undefined}
        titel={chip ?? ""}
        onSchliessen={zu}
      >
        {chip && (
          <Vorschau
            auftrag={auftrag && i18n._(auftrag)}
            zustand={chipZustand(fortschritt, projekt, chip, naechster)}
            laeufe={eintrag?.runs ?? 0}
            erstesGruen={eintrag?.firstGreen}
            onOeffnen={() => {
              zu();
              onChip(chip);
            }}
          />
        )}
      </Blatt>
    </>
  );
}
