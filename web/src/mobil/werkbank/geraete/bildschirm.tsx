// Der Hack-Bildschirm: 512 × 256 Pixel aus 8192 Wörtern, ein gesetztes Bit ist
// ein schwarzer Punkt. Antippen öffnet das Vollbild mit Zoom 1 bis 4.
import { useLingui } from "@lingui/react/macro";
import { useState } from "react";
import { Blatt } from "../../ebenen/blatt";
import {
  SCHIRM_BREITE as BREITE,
  HackSchirm,
  HackSchirmGross,
  SCHIRM_HOEHE as HOEHE,
} from "../../ui/hack_schirm";
import { Karte } from "../../ui/karte";
import { Segment } from "../../ui/segment";
import { Stapel } from "../../ui/stapel";
import { Text } from "../../ui/text";
import type { Geraet } from "./finden";

const WOERTER_JE_ZEILE = BREITE / 16;

interface Woerter {
  get(index: number): number;
}

/** Ob der Punkt in Spalte `x` und Zeile `y` schwarz ist. */
export const gesetzt = (speicher: Woerter, x: number, y: number): boolean =>
  ((speicher.get(WOERTER_JE_ZEILE * y + (x >> 4)) >> (x & 15)) & 1) === 1;

/** Malt alle Punkte; ein Wort sind 16 Punkte nebeneinander, das niederste Bit links. */
export function zeichne(ctx: CanvasRenderingContext2D, speicher: Woerter) {
  const bild = ctx.createImageData(BREITE, HOEHE);
  const punkte = new Uint32Array(bild.data.buffer);
  const SCHWARZ = 0xff000000;
  const WEISS = 0xffffffff;
  for (let y = 0; y < HOEHE; y++) {
    for (let w = 0; w < WOERTER_JE_ZEILE; w++) {
      const wort = speicher.get(WOERTER_JE_ZEILE * y + w);
      const start = y * BREITE + w * 16;
      for (let bit = 0; bit < 16; bit++) {
        punkte[start + bit] = (wort >> bit) & 1 ? SCHWARZ : WEISS;
      }
    }
  }
  ctx.putImageData(bild, 0, 0);
}

const ZOOM = [1, 2, 3, 4] as const;

export function BildschirmKarte({
  geraet,
  vollAmAnfang = false,
}: {
  geraet: Extract<Geraet, { art: "bildschirm" }>;
  /** Für den Katalog. */
  vollAmAnfang?: boolean;
}) {
  const { t } = useLingui();
  const [voll, setVoll] = useState(vollAmAnfang);
  const [zoom, setZoom] = useState(1);
  const male = (ctx: CanvasRenderingContext2D) => zeichne(ctx, geraet.speicher);

  return (
    <Karte>
      <Stapel abstand="3">
        <Text art="title-small" als="h3" trennen={false}>
          {geraet.name}
        </Text>
        <HackSchirm
          male={male}
          label={t`Open the screen full size`}
          onDruck={() => setVoll(true)}
        />
      </Stapel>
      <Blatt
        id="geraete-bildschirm"
        offen={voll}
        titel={geraet.name}
        onSchliessen={() => setVoll(false)}
      >
        <Stapel abstand="3">
          <Segment
            label={t`Zoom`}
            optionen={ZOOM.map((z) => ({ wert: String(z), inhalt: `${z}×` }))}
            wert={String(zoom)}
            onWahl={(wert) => setZoom(Number(wert))}
          />
          <HackSchirmGross
            male={male}
            label={t`Screen`}
            zoom={zoom}
            onZoom={(neu) => setZoom(Math.min(4, Math.max(1, neu)))}
          />
        </Stapel>
      </Blatt>
    </Karte>
  );
}
