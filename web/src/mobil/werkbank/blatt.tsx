// Das dauerhafte Blatt der Werkbank: Statuszeile im Kopf, darunter die Reiter.
import { useLingui } from "@lingui/react/macro";
import type { ReactNode } from "react";
import { DauerBlatt } from "../ebenen/blatt";
import type { Stufe } from "../ebenen/blatt_stufen";
import type { BlattReiterId } from "../kapitel/typen";
import { Knopf } from "../ui/knopf";
import { Segment } from "../ui/segment";
import { Stapel } from "../ui/stapel";
import { Statuszeile } from "../ui/statuszeile";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import type { Befund } from "./befund";

export type Reiter = BlattReiterId;

export function WerkbankBlatt({
  id,
  befund,
  onTesten,
  onAbbrechen,
  onZumFehler,
  reiter,
  wahl,
  onWahl,
  verborgen,
  anfang,
  unter,
  children,
}: {
  id: string;
  befund: Befund;
  onTesten: () => void;
  onAbbrechen: () => void;
  onZumFehler: () => void;
  reiter: readonly Reiter[];
  wahl: Reiter;
  onWahl: (reiter: Reiter) => void;
  verborgen?: boolean;
  /** Stufe beim Aufbau. */
  anfang?: Stufe;
  /** Die Ansichtswahl, unter der das große Blatt endet. */
  unter?: HTMLElement | null;
  /** Der Inhalt des gewählten Reiters. */
  children?: ReactNode;
}) {
  const { t } = useLingui();
  const titel = {
    auftrag: t`Task`,
    test: t`Test`,
    pins: t`Pins`,
    geraete: t`Devices`,
  };
  const aktion =
    befund.art === "fehler" ? (
      <Knopf onDruck={onZumFehler}>{t`Go to the error`}</Knopf>
    ) : befund.art === "laeuft" ? (
      <Knopf onDruck={onAbbrechen}>{t`Stop`}</Knopf>
    ) : (
      <Knopf
        variante="primaer"
        symbol={<Symbol name="play" />}
        onDruck={onTesten}
      >
        {t`Test`}
      </Knopf>
    );
  return (
    <DauerBlatt
      id={id}
      titel={t`Task, test and pins`}
      verborgen={verborgen}
      anfang={anfang}
      unter={unter}
      kopf={<Statuszeile text={befund.text} ton={befund.ton} aktion={aktion} />}
    >
      <Stapel abstand="3">
        <Segment
          label={t`Sheet`}
          optionen={reiter.map((r) => ({ wert: r, inhalt: titel[r] }))}
          wert={wahl}
          onWahl={onWahl}
        />
        {children}
      </Stapel>
    </DauerBlatt>
  );
}
