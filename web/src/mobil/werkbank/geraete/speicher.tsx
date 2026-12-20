// RAM und ROM als Liste: Adresse links, Wert rechts. Nur die Zeilen im Bild
// werden gezeichnet, ein RAM16K hat 16384.
import { useLingui } from "@lingui/react/macro";
import { asm } from "@nand2tetris/simulator/util/asm.js";
import { useLayoutEffect, useRef, useState } from "react";
import { Karte } from "../../ui/karte";
import { Knopf } from "../../ui/knopf";
import { Schalter } from "../../ui/schalter";
import { Segment } from "../../ui/segment";
import { Speicherliste, type SpeicherlisteGriff } from "../../ui/speicherliste";
import { Kopfzeile, Reihe, Stapel } from "../../ui/stapel";
import { Text } from "../../ui/text";
import type { Format } from "../../ui/zahlenblock";
import { formatiere } from "../zahlen";
import type { Geraet, SpeicherGeraet } from "./finden";
import type { Zahl } from "./register";

/** Das Format der Liste: die drei Zahlenformate und beim ROM der Befehl. */
export type SpeicherFormat = Format | "asm";

export const wortText = (wert: number, format: SpeicherFormat): string => {
  if (format !== "asm") return formatiere(wert, 16, format);
  try {
    return asm(wert & 0xffff);
  } catch {
    return formatiere(wert, 16, "bin");
  }
};

/** Wie viele Bits die Adresse hat: Ein RAM8 hat 3. */
const adressBreite = (groesse: number) => Math.max(1, Math.log2(groesse));

export function SpeicherKarte({
  geraet,
  format,
  onFormat,
  onZahl,
  onAenderung,
  onLaden,
}: {
  geraet: SpeicherGeraet;
  format: Format;
  onFormat: (format: Format) => void;
  onZahl: (zahl: Zahl) => void;
  /** Nach einer Änderung am Speicher: auswerten und neu zeichnen. */
  onAenderung: () => void;
  /** Nur beim ROM: „Programm laden“. Gibt das Format der Datei zurück. */
  onLaden?: (geraet: SpeicherGeraet) => Promise<Format | "asm" | undefined>;
}) {
  const { t } = useLingui();
  const { name, speicher } = geraet;
  const groesse = speicher.size;
  const [folgen, setFolgen] = useState(true);
  const [alsBefehl, setAlsBefehl] = useState(false);
  const liste = useRef<SpeicherlisteGriff>(null);
  const adresse = geraet.adresse();
  const anzeige: SpeicherFormat = alsBefehl ? "asm" : format;
  const rolleZu = (zeile: number) => liste.current?.rolleZu(zeile);

  // Die Liste folgt der Adresse, solange „Folgen“ an ist.
  useLayoutEffect(() => {
    if (folgen) rolleZu(adresse);
  }, [folgen, adresse]);

  const bits = adressBreite(groesse);

  const zeigeFormat = (neu: SpeicherFormat) => {
    if (neu === "asm") setAlsBefehl(true);
    else {
      setAlsBefehl(false);
      onFormat(neu);
    }
  };

  return (
    <Karte>
      <Stapel abstand="3">
        <Kopfzeile>
          <Text art="title-small" als="h3" trennen={false}>
            {name}
          </Text>
          <Text art="footnote" farbe="ink-2">
            {t`${groesse} words`}
          </Text>
        </Kopfzeile>
        <Segment<SpeicherFormat>
          label={t`Number format of ${name}`}
          optionen={[
            { wert: "dez", inhalt: t`Dec` },
            { wert: "hex", inhalt: t`Hex` },
            { wert: "bin", inhalt: t`Bin` },
            ...(geraet.art === "rom"
              ? [{ wert: "asm" as const, inhalt: t`Asm` }]
              : []),
          ]}
          wert={anzeige}
          onWahl={zeigeFormat}
        />
        <Reihe umbruch>
          <Schalter
            label={t`Follow the address of ${name}`}
            an={folgen}
            onWechsel={setFolgen}
          />
          <Text>{t`Follow`}</Text>
          <Knopf
            onDruck={() =>
              onZahl({
                titel: t`Jump in ${name}`,
                breite: bits,
                alt: adresse,
                setze: (zeile) => {
                  // Wer springt, schaut woanders hin als der Chip.
                  setFolgen(false);
                  rolleZu(zeile);
                },
              })
            }
          >
            {t`Jump`}
          </Knopf>
          {onLaden && geraet.art === "rom" && (
            <Knopf
              onDruck={async () => {
                const geladen = await onLaden(geraet);
                if (geladen === "asm") setAlsBefehl(true);
                else if (geladen) {
                  setAlsBefehl(false);
                  onFormat(geladen);
                }
                onAenderung();
              }}
            >
              {t`Load program …`}
            </Knopf>
          )}
        </Reihe>
        <Speicherliste
          label={name}
          groesse={groesse}
          aktuell={adresse}
          text={(i) => wortText(speicher.get(i) & 0xffff, anzeige)}
          beschrifte={(i, text) => t`Address ${i}, value ${text}`}
          onZeile={(i) =>
            onZahl({
              titel: `${name}[${i}]`,
              breite: 16,
              alt: speicher.get(i) & 0xffff,
              setze: (neu) => {
                speicher.set(i, neu);
                onAenderung();
              },
            })
          }
          griff={liste}
        />
      </Stapel>
    </Karte>
  );
}
