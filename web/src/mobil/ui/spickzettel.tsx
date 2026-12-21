// Der Spickzettel eines eingebauten Chips (kapitel-1.md 6): oben sein Symbol im
// Stil des Schaltplans, Eingänge links als Taster, Ausgang rechts als Lampe,
// darunter die Wahrheitstabelle. Ein Tipp auf eine Zeile setzt die Eingänge, ein
// Tipp auf einen Taster markiert die Zeile. Nur Anschlüsse und Namen: Das Innere
// des Chips bleibt verborgen (Lernschutz).
import { useLingui } from "@lingui/react/macro";
import { useState } from "react";
import { signal } from "../../shell/feedback";
import { dynamik } from "../theme/tokens.gen";
import { type ChipPin, chipZeichnung, passeEin } from "./chip_zeichnung";
import { karteAttr } from "./karte";
import { Knopf } from "./knopf";
import { Schaltbild, type Taster } from "./schaltbild";
import stile from "./spickzettel.module.css";
import { Symbol as Zeichen } from "./symbol";
import { Tabelle } from "./tabelle";
import { Text } from "./text";

export type { ChipPin };

/** Beschriftungen wachsen mit der Systemschrift, höchstens 1,35-fach. */
const schriftFaktor = () => {
  const wurzel = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  return Math.max(
    1,
    Math.min(dynamik["bar-max-scale"], (wurzel || dynamik.base) / dynamik.base),
  );
};

const nichts = () => undefined;

export interface SpickzettelProps {
  name: string;
  eingaenge: readonly ChipPin[];
  ausgaenge: readonly ChipPin[];
  /** Alle Belegungen, Eingänge zuerst; fehlt sie, gibt es keine Tabelle. */
  tabelle?: readonly (readonly number[])[];
  /** Die Zeile der Tabelle, die der Belegung entspricht. */
  zeile?: number;
  /** Ein Tipp auf einen Taster dreht seinen Eingang um. */
  onKippe: (eingang: string) => void;
  /** Ein Tipp auf eine Zeile der Tabelle. */
  onZeile: (zeile: number) => void;
  /** Ein Chip mit Takt: ein voller Takt vorwärts. */
  onTakt?: () => void;
}

export function Spickzettel({
  name,
  eingaenge,
  ausgaenge,
  tabelle,
  zeile,
  onKippe,
  onZeile,
  onTakt,
}: SpickzettelProps) {
  const { t } = useLingui();
  const [flaeche, setFlaeche] = useState<{ breite: number; hoehe: number }>();
  const symbol = chipZeichnung(name, eingaenge, ausgaenge);
  // Erst nach dem Messen ist die Sicht richtig.
  const sicht = flaeche
    ? passeEin(symbol.zeichnung, flaeche)
    : { zoom: 1, x: 0, y: 0 };
  // Der Taster dreht beim Loslassen um, wie ein Schalter: kein Halten, kein
  // Feststellen. Die Zeile der Tabelle zeigt, was gilt.
  const taster: Taster[] = eingaenge.map((e) => {
    const kippe = () => {
      signal({ type: "key" });
      onKippe(e.name);
    };
    return {
      name: e.name,
      wert: e.wert,
      breite: e.breite,
      fest: false,
      onDruecke: nichts,
      onLasseLos: kippe,
      onAbbruch: nichts,
      onKippe: kippe,
      onBus: nichts,
    };
  });
  const belegung = (n: number) =>
    (tabelle?.[n] ?? [])
      .slice(0, eingaenge.length)
      .map((wert, i) => `${eingaenge[i]?.name}=${wert}`)
      .join(", ");

  return (
    <section
      {...karteAttr("still", { zusatz: stile.karte })}
      aria-label={t`Cheat sheet ${name}`}
    >
      <div className={stile.symbol} data-bereit={flaeche ? "" : undefined}>
        <Schaltbild
          zeichnung={symbol.zeichnung}
          sicht={sicht}
          statisch
          netze={symbol.netze}
          ausgaenge={symbol.ausgaenge}
          taster={taster}
          schrift={13 * schriftFaktor()}
          onGroesse={(breite, hoehe) => setFlaeche({ breite, hoehe })}
        />
      </div>
      {onTakt && (
        <div className={stile.takt}>
          <Knopf
            variante="sekundaer"
            symbol={<Zeichen name="takt" />}
            onDruck={onTakt}
          >
            {t`Next clock cycle`}
          </Knopf>
        </div>
      )}
      {tabelle && (
        <div className={stile.unten}>
          <Tabelle
            label={t`Truth table`}
            kopf={[...eingaenge, ...ausgaenge].map((p) => p.name)}
            zeilen={tabelle}
            markiert={zeile}
            gross
            onZeile={{
              beschreibung: (n) => t`Set ${belegung(n)}`,
              tu: onZeile,
            }}
          />
          <Text art="footnote" farbe="ink-2">
            {t`Tap a row to set the inputs.`}
          </Text>
        </div>
      )}
    </section>
  );
}
