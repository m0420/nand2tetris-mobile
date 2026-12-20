// Der Aufbau der Werkbank (kapitel-1.md 2.2), ohne Stores: Leiste, Segment,
// Werk und dauerhaftes Blatt, oder im Fokus-Modus nur Werk und Kapsel.
import { useLingui } from "@lingui/react/macro";
import { type ReactNode, useState } from "react";
import type { Stufe } from "../ebenen/blatt_stufen";
import { Arbeitsflaeche } from "../ui/arbeitsflaeche";
import { Bildschirm } from "../ui/bildschirm";
import { Knopf } from "../ui/knopf";
import { Leerzustand } from "../ui/leerzustand";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { Segment } from "../ui/segment";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import type { Befund } from "./befund";
import { type Reiter, WerkbankBlatt } from "./blatt";
import { Fokus } from "./fokus";

export type Ansicht = "text" | "schaltplan";

export interface WerkbankAnsichtProps {
  chip: string;
  kapitel?: number;
  onZurueck: () => void;
  onTitel: () => void;
  onMenue: () => void;
  ansicht: Ansicht;
  onAnsicht: (ansicht: Ansicht) => void;
  editor: ReactNode;
  /** Die iOS-Tastatur oder die Bauteil-Liste ist offen. */
  tastatur: boolean;
  fokus: boolean;
  onFokus: (fokus: boolean) => void;
  /** Im Fokus wurde das Blatt hochgewischt. */
  onBlattImFokus: () => void;
  blattId: string;
  befund: Befund;
  onTesten: () => void;
  onAbbrechen: () => void;
  onZumFehler: () => void;
  reiter: readonly Reiter[];
  wahl: Reiter;
  onWahl: (reiter: Reiter) => void;
  /** Inhalt des gewählten Reiters. */
  inhalt: ReactNode;
  /** Stufe des Blatts beim Aufbau. */
  stufe?: Stufe;
}

export function WerkbankAnsicht({
  chip,
  kapitel,
  onZurueck,
  onTitel,
  onMenue,
  ansicht,
  onAnsicht,
  editor,
  tastatur,
  fokus,
  onFokus,
  onBlattImFokus,
  blattId,
  befund,
  onTesten,
  onAbbrechen,
  onZumFehler,
  reiter,
  wahl,
  onWahl,
  inhalt,
  stufe,
}: WerkbankAnsichtProps) {
  const { t } = useLingui();
  // Im Fokus holt ein Wischen das Blatt zurück, ohne den Fokus zu verlassen.
  const [blattImFokus, setBlattImFokus] = useState(false);
  const blattSichtbar = !tastatur && (!fokus || blattImFokus);
  const beende = () => {
    setBlattImFokus(false);
    onFokus(false);
  };
  return (
    <Bildschirm
      schluessel={`werkbank/${chip}`}
      randlos
      kopf={
        !fokus && (
          <Navigationsleiste
            titel={chip}
            onTitel={onTitel}
            onZurueck={onZurueck}
            zurueckText={
              kapitel === undefined ? undefined : t`Chapter ${kapitel}`
            }
            aktionen={[
              <Knopf
                key="fokus"
                variante="still"
                nurSymbol
                symbol={<Symbol name="expand" />}
                label={t`Focus mode`}
                onDruck={() => onFokus(true)}
              />,
              <Knopf
                key="mehr"
                variante="still"
                nurSymbol
                symbol={<Symbol name="more" />}
                label={t`More`}
                onDruck={onMenue}
              />,
            ]}
          />
        )
      }
      fuss={
        <WerkbankBlatt
          id={blattId}
          befund={befund}
          onTesten={onTesten}
          onAbbrechen={onAbbrechen}
          onZumFehler={onZumFehler}
          reiter={reiter}
          wahl={wahl}
          onWahl={onWahl}
          verborgen={!blattSichtbar}
          anfang={stufe}
        >
          {inhalt}
        </WerkbankBlatt>
      }
    >
      <Arbeitsflaeche
        kopf={
          fokus ? undefined : (
            <Segment
              label={t`View`}
              optionen={[
                { wert: "text", inhalt: t`Text` },
                { wert: "schaltplan", inhalt: t`Schematic` },
              ]}
              wert={ansicht}
              onWahl={onAnsicht}
            />
          )
        }
        andere={
          ansicht === "schaltplan" ? (
            <Leerzustand
              symbol={<Symbol name="graph" />}
              satz={t`The schematic view is not built yet.`}
            />
          ) : undefined
        }
      >
        {editor}
      </Arbeitsflaeche>
      {fokus && !tastatur && (
        <Fokus
          befund={befund}
          onTesten={onTesten}
          onEnde={beende}
          onBlatt={() => {
            onBlattImFokus();
            setBlattImFokus(true);
          }}
          ueberBlatt={blattImFokus}
        />
      )}
    </Bildschirm>
  );
}
