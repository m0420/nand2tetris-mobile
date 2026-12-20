// Die Blätter des Schaltplans: Drahtname, Menü eines Bausteins und die Liste
// aller Anschlüsse als Text. Sie zeigen nur, was schaltplan.tsx ihnen gibt.
import { useLingui } from "@lingui/react/macro";
import { Blatt } from "../../ebenen/blatt";
import { Eingabe } from "../../ui/eingabe";
import { Knopf } from "../../ui/knopf";
import { Liste, Zeile } from "../../ui/liste";
import { markiert } from "../../ui/markiert";
import { Stapel } from "../../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../../ui/symbol";
import { Text } from "../../ui/text";

export function NameBlatt({
  offen,
  platzhalter,
  wert,
  onAenderung,
  onVerbinde,
  onSchliessen,
}: {
  offen: boolean;
  platzhalter?: string;
  wert: string;
  onAenderung(wert: string): void;
  onVerbinde(): void;
  onSchliessen(): void;
}) {
  const { t } = useLingui();
  return (
    <Blatt
      id="schaltplan-name"
      offen={offen}
      titel={t`Name the wire`}
      onSchliessen={onSchliessen}
      schliessKnopf="abbrechen"
    >
      <Stapel abstand="4">
        <Eingabe
          label={t`Wire name`}
          platzhalter={platzhalter}
          wert={wert}
          onAenderung={onAenderung}
          enterkeyhint="done"
          autofokus
          code
          onAbsenden={onVerbinde}
        />
        <Knopf variante="primaer" onDruck={onVerbinde}>
          {t`Connect`}
        </Knopf>
      </Stapel>
    </Blatt>
  );
}

export function TeilBlatt({
  offen,
  titel,
  onVerdopple,
  onEntferne,
  onImText,
  onSchliessen,
}: {
  offen: boolean;
  titel: string;
  onVerdopple(): void;
  onEntferne(): void;
  onImText(): void;
  onSchliessen(): void;
}) {
  const { t } = useLingui();
  return (
    <Blatt
      id="schaltplan-teil"
      offen={offen}
      titel={titel}
      onSchliessen={onSchliessen}
    >
      <Liste>
        <Zeile titel={t`Duplicate`} onDruck={onVerdopple} />
        <Zeile titel={t`Remove`} onDruck={onEntferne} />
        <Zeile titel={t`Show in text`} onDruck={onImText} />
      </Liste>
    </Blatt>
  );
}

export interface Listenzeile {
  schluessel: string;
  titel: string;
  /** Name des Drahts; fehlt er, ist der Anschluss offen. */
  draht?: string;
  gewaehlt: boolean;
}

export function ListenBlatt({
  offen,
  zeilen,
  gewaehlt,
  meldung,
  onWahl,
  onSchliessen,
}: {
  offen: boolean;
  zeilen: Listenzeile[];
  /** Beschriftung der gewählten Quelle. */
  gewaehlt?: string;
  /** Warum die letzte Verbindung nicht zustande kam. */
  meldung?: string;
  onWahl(schluessel: string): void;
  onSchliessen(): void;
}) {
  const { t } = useLingui();
  return (
    <Blatt
      id="schaltplan-liste"
      offen={offen}
      titel={t`Parts and connections`}
      onSchliessen={onSchliessen}
    >
      {meldung && (
        <Text als="p" art="footnote">
          {markiert(meldung)}
        </Text>
      )}
      <Text als="p" art="footnote" farbe="ink-2">
        {markiert(
          gewaehlt
            ? t`Choose the target for \`${gewaehlt}\`.`
            : t`Choose a connection.`,
        )}
      </Text>
      <Liste>
        {zeilen.map((z, i) => (
          <Zeile
            // Ein Bus-Pin steht mit jeder Verbindung in einer eigenen Zeile.
            key={`${z.schluessel}-${i}`}
            titel={z.titel}
            unter={z.draht ?? t`open`}
            ende={
              z.gewaehlt ? (
                <Symbol name="check" label={t`Selected`} />
              ) : undefined
            }
            onDruck={() => onWahl(z.schluessel)}
          />
        ))}
      </Liste>
    </Blatt>
  );
}
