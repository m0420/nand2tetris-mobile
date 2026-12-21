// Der Spickzettel eines eingebauten Chips (kapitel-1.md 6): oben sein Symbol im
// Stil des Schaltplans, Eingänge links als Taster, Ausgang rechts als Lampe,
// darunter die Wahrheitstabelle. Ein Tipp auf eine Zeile setzt die Eingänge, ein
// Tipp auf einen Taster markiert die Zeile. Nur Anschlüsse und Namen: Das Innere
// des Chips bleibt verborgen (Lernschutz).
import { useLingui } from "@lingui/react/macro";
import { useRef, useState } from "react";
import { signal } from "../../shell/feedback";
import { dynamik } from "../theme/tokens.gen";
import { type ChipPin, chipZeichnung } from "./chip_zeichnung";
import { karteAttr } from "./karte";
import { Knopf } from "./knopf";
import type { Flaeche, Stand } from "./leitung";
import { Schaltbild } from "./schaltbild";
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
  const [flaeche, setFlaeche] = useState<Flaeche>();
  const faktor = schriftFaktor();
  // Erst nach dem Messen liegt der Baustein in der Mitte.
  const { szene, leitungen, ...symbol } = chipZeichnung(
    name,
    eingaenge,
    ausgaenge,
    flaeche ?? { breite: 0, hoehe: 0 },
    faktor,
  );
  const stand = useRef<Stand>(symbol.stand);
  stand.current = symbol.stand;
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
          {...szene}
          leitungen={leitungen}
          stand={stand}
          statisch
          onGroesse={setFlaeche}
          onEingang={(eingang) => {
            signal({ type: "key" });
            onKippe(eingang);
          }}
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
