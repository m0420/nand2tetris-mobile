/** Die Platine eines Kapitels: seine Chips als Bausteine und womit es weitergeht. */
import { plural } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import {
  type Day,
  type ProgressData,
  streak,
} from "@nand2tetris/components/stores/progress.store.js";
import { useContext, useEffect, useState } from "react";
import { share } from "../../platform";
import { Blatt } from "../ebenen/blatt";
import { SEITEN_TITEL, WERKZEUG_SEITE } from "../kapitel/werkzeuge";
import { Abschnitt } from "../ui/abschnitt";
import { Baustein } from "../ui/baustein";
import { Bildschirm } from "../ui/bildschirm";
import { Busleitung } from "../ui/busleitung";
import { Eingebaut } from "../ui/eingebaut";
import { Karte } from "../ui/karte";
import { Knopf } from "../ui/knopf";
import { Leerzustand } from "../ui/leerzustand";
import { markiert } from "../ui/markiert";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { Serienstand } from "../ui/serie";
import { Raster, Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";
import { WeiterKarte } from "../ui/weiter_karte";
import { useFortschritt } from "../zustand/use_fortschritt";
import { AlleTestenBlatt } from "./alle_testen";
import { GrundsteinBlatt } from "./grundstein_blatt";
import { zipKapitel } from "./kapitel_teilen";
import { PlatineMenue } from "./menue";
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
  /** Das ⋯-Menü; fehlt, solange das Kapitel keine Platine hat. */
  onMenue?: () => void;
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
  onMenue,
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
          onZurueck={onZurueck}
          zurueckText={t`Blueprint`}
          aktionen={
            onMenue
              ? [
                  <Knopf
                    key="mehr"
                    variante="still"
                    nurSymbol
                    symbol={<Symbol name="more" />}
                    label={t`More`}
                    onDruck={onMenue}
                  />,
                ]
              : undefined
          }
        />
      }
    >
      <Stapel abstand="4">
        <Stapel abstand="1">
          <Text art="title-large" als="h2">
            {titel}
          </Text>
          {gesamt > 0 && (
            <Serienstand
              stand={t`${gruen} of ${gesamt} built ·`}
              serie={serienText}
            />
          )}
        </Stapel>

        {chips.length > 0 && neu && !begruesst && (
          <Karte
            art="hinweis"
            schliessen={{ label: t`Close`, onDruck: onBegruesst }}
          >
            <Text art="reading" als="p">
              {markiert(
                t`Everything in this course is made from a single part: \`${grundstein}\`. Your first *chip* of your own is \`${erster}\`.`,
              )}
            </Text>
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
          <Eingebaut
            name={grundstein}
            satz={t`Built in. Tap to try it.`}
            label={t`${grundstein}, built in`}
            stempelt={stempelt}
            onDruck={onGrundstein}
          />
        )}
        {manifest?.gruppen.map((gruppe) => (
          <Abschnitt key={gruppe.chips[0]} titel={i18n._(gruppe.titel)}>
            <Raster spalten={4} abstand="3" beiAx={1}>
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
  const { fs } = useContext(BaseContext);
  const { fortschritt, heute } = useFortschritt();
  const [blatt, setBlatt] = useState<
    "nand" | "menue" | "alle" | { chip: string }
  >();
  const [begruesst, setBegruesst] = useState(() => gemerkt("begruesst"));
  const [stempelt] = useState(() => !gemerkt("nand-gestempelt"));
  const manifest = manifestVon(kapitel);
  const projekt = projektVon(Number(kapitel));
  const chips = manifest ? chipsVon(manifest) : [];
  const naechster = weiter(fortschritt, projekt, chips);
  const komplett = chips.length > 0 && naechster === undefined;
  const [schonGefeiert, setSchonGefeiert] = useState(() =>
    gemerkt(`gefeiert/${kapitel}`),
  );
  // „Alle Chips testen“ zeigt nur eine Übersicht: Wer dabei das letzte Chip
  // grün macht, bekommt keine Feier dafür.
  const [uebersicht, setUebersicht] = useState(false);

  useEffect(() => {
    if (manifest?.grundstein) merke("nand-gestempelt");
  }, [manifest]);
  useEffect(() => {
    if (komplett) merke(`gefeiert/${kapitel}`);
    if (komplett && uebersicht) setSchonGefeiert(true);
  }, [komplett, kapitel, uebersicht]);

  const zu = () => setBlatt(undefined);
  const teile = async () => {
    try {
      await share({
        name: `nand2tetris-${projekt}.zip`,
        data: await zipKapitel(fs, projekt),
      });
    } catch (e) {
      // Abgebrochen.
      console.info("Teilen nicht abgeschlossen", e);
    }
  };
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
        feiert={komplett && !schonGefeiert && !uebersicht}
        onChip={onChip}
        onVorschau={(chip) => setBlatt({ chip })}
        onGrundstein={() => setBlatt("nand")}
        onNaechstes={onNaechstes}
        onWerkzeug={onWerkzeug}
        onZurueck={onZurueck}
        onMenue={chips.length > 0 ? () => setBlatt("menue") : undefined}
      />
      <PlatineMenue
        kapitel={kapitel}
        offen={blatt === "menue"}
        onSchliessen={zu}
        onAlleTesten={() => {
          setUebersicht(true);
          setBlatt("alle");
        }}
        onTeilen={() => void teile()}
      />
      <AlleTestenBlatt
        projekt={projekt}
        chips={chips}
        offen={blatt === "alle"}
        onSchliessen={() => {
          zu();
          setUebersicht(false);
        }}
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
