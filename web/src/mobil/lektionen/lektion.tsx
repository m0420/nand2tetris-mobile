// Eine Einheit aus „Lernen“ (docs/aufgaben/l1-lektionen.md): eine Karte je
// Bildschirm, danach die Fragen, dann der Abschluss. Schalter und Tabelle
// rechnen mit der Funktion aus den Daten, hier läuft kein Simulator.
import { useLingui } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { progressStore } from "@nand2tetris/components/stores/progress.store.js";
import { useContext, useState } from "react";
import { Bildschirm } from "../ui/bildschirm";
import { Code } from "../ui/code";
import { EingangsTaste } from "../ui/eingangs_taste";
import { Fortschritt } from "../ui/fortschritt";
import { Fussleiste } from "../ui/fussleiste";
import { Karte } from "../ui/karte";
import { Knopf } from "../ui/knopf";
import { Leerzustand } from "../ui/leerzustand";
import { markiert } from "../ui/markiert";
import { Navigationsleiste } from "../ui/navigationsleiste";
import { Pin } from "../ui/pin";
import { Reihe, Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";
import { Wahrheitstabelle } from "../ui/wahrheitstabelle";
import { useBildschirmZustand } from "../zustand/bildschirm_zustand";
import { kapitel01 } from "./kapitel01";
import type {
  Bit,
  Lektion as Daten,
  Frage,
  Funktion,
  Karte as KartenDaten,
} from "./typen";
import type { Einheit } from "./verzeichnis";

/** Was auf den Karten und bei den Fragen eingestellt ist. */
export interface Stand {
  /** Zuerst die Karten, dann die Fragen; ab 0. */
  seite: number;
  /** Je Karte die Stellung der Eingänge. */
  eingaenge: Readonly<Record<number, readonly Bit[]>>;
  /** Je Karte die eingetragene Spalte der Tabelle; `null` ist leer. */
  zellen: Readonly<Record<number, readonly (Bit | null)[]>>;
  /** Je Frage die gewählte Antwort. */
  antworten: Readonly<Record<number, number>>;
  /** Die Frage, von der es zu einer Karte ging. */
  rueckweg?: number;
}

export const ANFANG: Stand = {
  seite: 0,
  eingaenge: {},
  zellen: {},
  antworten: {},
};

/** Alle Belegungen der Eingänge in Tabellenreihenfolge. */
const faelle = ({ ein }: Funktion): Bit[][] =>
  Array.from({ length: 2 ** ein.length }, (_, i) =>
    ein.map((_, j) => ((i >> (ein.length - 1 - j)) & 1) as Bit),
  );

interface KartenProps {
  index: number;
  stand: Stand;
  onStand: (stand: Stand) => void;
}

/** Schalter je Eingang, darunter der Ausgang. */
function Schalter({
  funktion,
  index,
  stand,
  onStand,
}: KartenProps & { funktion: Funktion }) {
  const werte = stand.eingaenge[index] ?? funktion.ein.map((): Bit => 0);
  return (
    <Stapel abstand="3">
      <Reihe umbruch abstand="4">
        {funktion.ein.map((name, i) => (
          <EingangsTaste
            key={name}
            name={name}
            wert={werte[i]}
            onKippe={() =>
              onStand({
                ...stand,
                eingaenge: {
                  ...stand.eingaenge,
                  [index]: werte.map((w, j) => (j === i ? (w ? 0 : 1) : w)),
                },
              })
            }
          />
        ))}
      </Reihe>
      <Pin name={funktion.aus} wert={funktion.rechne(werte)} />
    </Stapel>
  );
}

/** Alle Fälle mit Ergebnis; der eingestellte ist hervorgehoben. */
function AlleFaelle({
  funktion,
  werte,
}: {
  funktion: Funktion;
  werte: readonly Bit[];
}) {
  const { t } = useLingui();
  return (
    <Wahrheitstabelle
      name={t`Truth table`}
      spalten={[
        ...funktion.ein.map((titel) => ({ titel, rolle: "ein" as const })),
        { titel: funktion.aus, rolle: "soll" },
      ]}
      zeilen={faelle(funktion).map((fall) => ({
        werte: [...fall, funktion.rechne(fall)].map(String),
        zustand: fall.every((w, i) => w === werte[i]) ? "laeuft" : undefined,
      }))}
    />
  );
}

/** Die Ergebnisspalte füllt man selbst; ein Tipp schaltet die Zelle weiter. */
function Ausfuellen({
  funktion,
  index,
  stand,
  onStand,
}: KartenProps & { funktion: Funktion }) {
  const { t } = useLingui();
  const alle = faelle(funktion);
  const zellen = stand.zellen[index] ?? alle.map(() => null);
  const voll = zellen.every((zelle) => zelle !== null);
  const falsch = alle.map(
    (fall, i) => voll && zellen[i] !== funktion.rechne(fall),
  );
  const anzahl = falsch.filter(Boolean).length;
  const spalte = funktion.aus;
  return (
    <Stapel abstand="2">
      <Wahrheitstabelle
        name={t`Truth table`}
        spalten={[
          ...funktion.ein.map((titel) => ({ titel, rolle: "ein" as const })),
          { titel: spalte, rolle: "ist" },
        ]}
        zeilen={alle.map((fall, i) => ({
          werte: [...fall.map(String), String(zellen[i] ?? "?")],
          zustand: voll ? (falsch[i] ? "rot" : "gruen") : undefined,
          falsch: [...fall.map(() => false), falsch[i]],
        }))}
        onZeile={{
          beschreibung: (i) => {
            const wert = zellen[i];
            return wert === null
              ? t`Set ${spalte}`
              : t`${spalte} is ${wert}. Change it`;
          },
          tu: (i) =>
            onStand({
              ...stand,
              zellen: {
                ...stand.zellen,
                [index]: zellen.map((z, j) =>
                  j === i ? (z === 0 ? 1 : 0) : z,
                ),
              },
            }),
        }}
      />
      <div role="status">
        {voll && (
          <Text als="p" art="footnote" farbe={anzahl ? "coral" : "ink-2"}>
            {anzahl ? t`Rows that differ: ${anzahl}` : t`All rows match.`}
          </Text>
        )}
      </div>
    </Stapel>
  );
}

function Inhalt({ karte, ...props }: KartenProps & { karte: KartenDaten }) {
  const { i18n } = useLingui();
  const { index, stand } = props;
  return (
    <Stapel abstand="4">
      <Text als="p" art="reading">
        {markiert(i18n._(karte.text))}
      </Text>
      {karte.art === "tabelle" && (
        <Ausfuellen funktion={karte.funktion} {...props} />
      )}
      {karte.art === "code" && (
        <Code
          art="digits"
          marke={karte.zeile ? { zeile: karte.zeile } : undefined}
          wort={karte.wort}
        >
          {karte.hdl}
        </Code>
      )}
      {(karte.art === "schalter" || karte.art === "code") && karte.funktion && (
        <Schalter funktion={karte.funktion} {...props} />
      )}
      {karte.art === "schalter" && karte.tabelle && (
        <AlleFaelle
          funktion={karte.funktion}
          werte={stand.eingaenge[index] ?? karte.funktion.ein.map(() => 0)}
        />
      )}
    </Stapel>
  );
}

function Fragenblatt({
  frage,
  gewaehlt,
  onWahl,
  onKarte,
}: {
  frage: Frage;
  gewaehlt: number | undefined;
  onWahl: (antwort: number) => void;
  onKarte: () => void;
}) {
  const { t, i18n } = useLingui();
  const falsch = gewaehlt !== undefined && gewaehlt !== frage.richtig;
  const karte = frage.karte;
  return (
    <Stapel abstand="4">
      <Text als="p" art="reading">
        {markiert(i18n._(frage.frage))}
      </Text>
      <Stapel abstand="2">
        {frage.antworten.map((antwort, i) => (
          <Knopf
            key={i}
            variante={
              gewaehlt !== i ? "sekundaer" : falsch ? "zerstoerend" : "primaer"
            }
            onDruck={() => onWahl(i)}
          >
            {typeof antwort === "string" ? antwort : i18n._(antwort)}
          </Knopf>
        ))}
      </Stapel>
      <div role="status">
        {gewaehlt !== undefined && (
          <Text als="p">{falsch ? t`Not quite.` : t`Right.`}</Text>
        )}
      </div>
      {falsch && (
        <Knopf variante="still" onDruck={onKarte}>{t`To card ${karte}`}</Knopf>
      )}
    </Stapel>
  );
}

export interface LektionAnsichtProps {
  einheit: Einheit;
  lektion: Daten;
  stand: Stand;
  onStand: (stand: Stand) => void;
  /** Alle Fragen sind beantwortet; statt einer Seite steht der Abschluss da. */
  fertig?: boolean;
  onFertig: () => void;
  onZurueck: () => void;
  /** Zur Platine des Kapitels, wenn die Einheit dorthin führt. */
  onBauen: (kapitel: number) => void;
}

export function LektionAnsicht({
  einheit,
  lektion,
  stand,
  onStand,
  fertig = false,
  onFertig,
  onZurueck,
  onBauen,
}: LektionAnsichtProps) {
  const { t, i18n } = useLingui();
  const { karten, fragen, bauen } = lektion;
  const letzte = karten.length + fragen.length - 1;
  // Ein gemerkter Stand kann aus einer längeren Fassung der Einheit stammen.
  const seite = Math.min(stand.seite, letzte);
  const karte = karten.at(seite);
  const nummerFrage = seite - karten.length;
  const titel = i18n._(einheit.titel);
  const kopf = <Navigationsleiste titel={titel} onZurueck={onZurueck} />;

  if (fertig) {
    return (
      <Bildschirm schluessel={`einheit/${einheit.nummer}/ende`} kopf={kopf}>
        <Leerzustand
          symbol={<Symbol name="seal" />}
          satz={t`Unit done.`}
          aktion={
            <Knopf
              variante="primaer"
              onDruck={bauen ? () => onBauen(einheit.kapitel) : onZurueck}
            >
              {bauen ? i18n._(bauen) : t`Done`}
            </Knopf>
          }
        />
      </Bildschirm>
    );
  }

  const zu = (ziel: number) => onStand({ ...stand, seite: ziel });
  const position = karte ? seite + 1 : nummerFrage + 1;
  const anzahl = karte ? karten.length : fragen.length;
  // Eine Karte sperrt nie; eine Frage erst, wenn sie richtig beantwortet ist.
  const offen =
    !karte &&
    (seite === letzte
      ? fragen.some((frage, i) => stand.antworten[i] !== frage.richtig)
      : stand.antworten[nummerFrage] !== fragen[nummerFrage].richtig);
  return (
    <Bildschirm
      // Je Seite ein eigener Schlüssel: Jede Karte beginnt oben.
      schluessel={`einheit/${einheit.nummer}/${seite}`}
      kopf={kopf}
      fuss={
        <Fussleiste>
          <Knopf
            label={t`Back one card`}
            deaktiviert={seite === 0}
            onDruck={() => zu(seite - 1)}
          >
            {t`Back`}
          </Knopf>
          <Text art="footnote" farbe="ink-2">
            {karte
              ? t`${position} of ${anzahl}`
              : t`Question ${position} of ${anzahl}`}
          </Text>
          {stand.rueckweg !== undefined && karte ? (
            <Knopf
              variante="primaer"
              onDruck={() =>
                onStand({
                  ...stand,
                  seite: stand.rueckweg as number,
                  rueckweg: undefined,
                })
              }
            >
              {t`To question`}
            </Knopf>
          ) : (
            <Knopf
              variante="primaer"
              deaktiviert={offen}
              onDruck={() => (seite === letzte ? onFertig() : zu(seite + 1))}
            >
              {seite === letzte ? t`Finish` : t`Next`}
            </Knopf>
          )}
        </Fussleiste>
      }
    >
      <Stapel abstand="4">
        <Fortschritt
          wert={(seite + 1) / (letzte + 1)}
          label={t`Progress in this unit`}
        />
        <Karte>
          {karte ? (
            <Inhalt
              key={seite}
              karte={karte}
              index={seite}
              stand={stand}
              onStand={onStand}
            />
          ) : (
            <Fragenblatt
              key={seite}
              frage={fragen[nummerFrage]}
              gewaehlt={stand.antworten[nummerFrage]}
              onWahl={(antwort) =>
                onStand({
                  ...stand,
                  antworten: { ...stand.antworten, [nummerFrage]: antwort },
                })
              }
              onKarte={() =>
                onStand({
                  ...stand,
                  seite: fragen[nummerFrage].karte - 1,
                  rueckweg: seite,
                })
              }
            />
          )}
        </Karte>
      </Stapel>
    </Bildschirm>
  );
}

export function Lektion({
  einheit,
  onZurueck,
  onBauen,
}: {
  einheit: Einheit;
  onZurueck: () => void;
  onBauen: (kapitel: number) => void;
}) {
  const { fs } = useContext(BaseContext);
  const [stand, setStand] = useBildschirmZustand(
    `lektion/${einheit.nummer}`,
    ANFANG,
  );
  const [fertig, setFertig] = useState(false);
  return (
    <LektionAnsicht
      einheit={einheit}
      lektion={kapitel01[einheit.nummer]}
      stand={stand}
      onStand={setStand}
      fertig={fertig}
      onFertig={() => {
        void progressStore(fs).lessonDone(einheit.nummer);
        // Wer die Einheit wieder öffnet, beginnt bei der ersten Karte.
        setStand(ANFANG);
        setFertig(true);
      }}
      onZurueck={onZurueck}
      onBauen={onBauen}
    />
  );
}
