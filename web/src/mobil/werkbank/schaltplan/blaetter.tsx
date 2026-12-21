// Die Blätter des Schaltplans: Drahtname, Bits eines Busses, ein Baustein mit
// seinen Pins und die Liste aller Anschlüsse als Text. Sie zeigen nur, was
// schaltplan.tsx ihnen gibt.
import { useLingui } from "@lingui/react/macro";
import { useState } from "react";
import { Blatt } from "../../ebenen/blatt";
import { Bitwahl } from "../../ui/bitwahl";
import { Eingabe } from "../../ui/eingabe";
import { Knopf } from "../../ui/knopf";
import { Liste, Zeile } from "../../ui/liste";
import { markiert } from "../../ui/markiert";
import { Pin } from "../../ui/pin";
import { Stapel } from "../../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../../ui/symbol";
import { Text } from "../../ui/text";
import type { Bereich, Bits } from "./modell";

/** Einen Draht umbenennen; `pruefe` sagt, ob der Name geht. */
export function NameBlatt({
  name,
  pruefe,
  onFertig,
  onSchliessen,
}: {
  /** Der jetzige Name; ohne ihn ist das Blatt zu. */
  name?: string;
  pruefe(neu: string): boolean;
  onFertig(neu: string): void;
  onSchliessen(): void;
}) {
  const { t } = useLingui();
  return (
    <Blatt
      id="schaltplan-name"
      offen={name !== undefined}
      titel={t`Rename wire`}
      onSchliessen={onSchliessen}
      schliessKnopf="abbrechen"
    >
      {name !== undefined && (
        <NameFeld key={name} {...{ name, pruefe, onFertig }} />
      )}
    </Blatt>
  );
}

function NameFeld({
  name,
  pruefe,
  onFertig,
}: {
  name: string;
  pruefe(neu: string): boolean;
  onFertig(neu: string): void;
}) {
  const { t } = useLingui();
  const [neu, setNeu] = useState(name);
  const geht = pruefe(neu);
  const fertig = () => {
    if (geht) onFertig(neu);
  };
  return (
    <Stapel abstand="4">
      <Eingabe
        label={t`Wire name`}
        wert={neu}
        onAenderung={setNeu}
        enterkeyhint="done"
        autofokus
        code
        onAbsenden={fertig}
      />
      {!geht && (
        <Text als="p" art="footnote" farbe="coral">
          {t`Use letters and digits, and a name that is still free.`}
        </Text>
      )}
      <Knopf variante="primaer" deaktiviert={!geht} onDruck={fertig}>
        {t`Rename`}
      </Knopf>
    </Stapel>
  );
}

/** Ein Ende einer Leitung, deren Bits die Person wählt. */
export interface BitsEnde {
  name: string;
  breite: number;
  wahl: Bereich;
}

const anzahl = (b: Bereich) => b.bis - b.von + 1;

/** Quelle und Ziel sind genannt, gewählt werden nur noch ihre Bits. */
export function BitsBlatt({
  enden,
  onVerbinde,
  onSchliessen,
}: {
  enden?: { quelle: BitsEnde; ziel: BitsEnde };
  onVerbinde(bits: Bits): void;
  onSchliessen(): void;
}) {
  const { t } = useLingui();
  return (
    <Blatt
      id="schaltplan-bits"
      offen={enden !== undefined}
      titel={t`Which bits?`}
      onSchliessen={onSchliessen}
      schliessKnopf="abbrechen"
    >
      {enden && <BitsFelder {...enden} onVerbinde={onVerbinde} />}
    </Blatt>
  );
}

function BitsFelder({
  quelle,
  ziel,
  onVerbinde,
}: {
  quelle: BitsEnde;
  ziel: BitsEnde;
  onVerbinde(bits: Bits): void;
}) {
  const { t } = useLingui();
  const [von, setVon] = useState(quelle.wahl);
  const [nach, setNach] = useState(ziel.wahl);
  const [n, m] = [anzahl(von), anzahl(nach)];
  return (
    <Stapel abstand="4">
      <Text als="p" art="footnote" farbe="ink-2">
        {t`Tap the first and the last bit. Both ends need the same number of bits.`}
      </Text>
      <Bitwahl
        name={quelle.name}
        breite={quelle.breite}
        wert={von}
        onWahl={setVon}
      />
      <Bitwahl
        name={ziel.name}
        breite={ziel.breite}
        wert={nach}
        onWahl={setNach}
      />
      <Text
        als="p"
        art="footnote"
        farbe={n === m ? "ink-2" : "coral"}
      >{t`Source ${n}, target ${m}`}</Text>
      <Knopf
        variante="primaer"
        deaktiviert={n !== m}
        onDruck={() => onVerbinde({ quelle: von, ziel: nach })}
      >
        {t`Connect`}
      </Knopf>
    </Stapel>
  );
}

export function TeilBlatt({
  offen,
  titel,
  pins,
  onPin,
  onVerdopple,
  onEntferne,
  onImText,
  onSchliessen,
}: {
  offen: boolean;
  titel: string;
  pins: readonly Listenzeile[];
  onPin(schluessel: string): void;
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
      <Stapel abstand="4">
        <Anschluesse zeilen={pins} onWahl={onPin} />
        <Liste>
          <Zeile symbol="copy" titel={t`Duplicate`} onDruck={onVerdopple} />
          <Zeile symbol="text" titel={t`Show in text`} onDruck={onImText} />
          <Zeile symbol="trash" titel={t`Remove`} onDruck={onEntferne} />
        </Liste>
      </Stapel>
    </Blatt>
  );
}

export interface Listenzeile {
  schluessel: string;
  titel: string;
  /** Name des Drahts oder `0`, `1`; fehlt er, ist der Anschluss offen. */
  draht?: string;
  gewaehlt: boolean;
}

function Anschluesse({
  zeilen,
  onWahl,
}: {
  zeilen: readonly Listenzeile[];
  onWahl(schluessel: string): void;
}) {
  const { t } = useLingui();
  return (
    <Liste>
      {zeilen.map((z) => (
        <Zeile
          key={z.schluessel}
          titel={z.titel}
          unter={z.draht ?? t`open`}
          ende={
            z.gewaehlt ? <Symbol name="check" label={t`Selected`} /> : undefined
          }
          onDruck={() => onWahl(z.schluessel)}
        />
      ))}
    </Liste>
  );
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
      <Anschluesse zeilen={zeilen} onWahl={onWahl} />
    </Blatt>
  );
}

/** Der Wert eines Busses am Eingang: Bits umlegen oder die Zahl antippen. */
export function BusBlatt({
  bus,
  onBit,
  onZahl,
  onSchliessen,
}: {
  bus?: { name: string; breite: number; wert: number; text: string };
  onBit(bit: number): void;
  onZahl(): void;
  onSchliessen(): void;
}) {
  const { t } = useLingui();
  const name = bus?.name ?? "";
  return (
    <Blatt
      id="schaltplan-bus"
      offen={bus !== undefined}
      titel={t`Bus ${name}`}
      onSchliessen={onSchliessen}
    >
      {bus && <Pin {...bus} onSchalten={onBit} onWert={onZahl} />}
    </Blatt>
  );
}
