// Der Reiter „Test“: Tabelle, Skript, Vergleich und Ausgabe, darunter die
// Steuerung des Laufs.
import { useLingui } from "@lingui/react/macro";
import { cellMatches } from "@nand2tetris/components/compare.js";
import { Auswahl } from "../ui/auswahl";
import { Code } from "../ui/code";
import { Knopf } from "../ui/knopf";
import { markiert } from "../ui/markiert";
import { Rollfeld } from "../ui/rollfeld";
import { Segment } from "../ui/segment";
import { Reihe, Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";
import {
  type TabellenSpalte,
  type TabellenZeile,
  Wahrheitstabelle,
} from "../ui/wahrheitstabelle";
import type { Format } from "../ui/zahlenblock";
import {
  breiteVon,
  ergebnisVon,
  gezeigt,
  istLang,
  schritte,
  standVon,
  type Tabelle,
  TEMPO,
  type Testlauf,
  zellwert,
} from "./testlauf";

/**
 * Die Werte der Eingänge einer Zeile. Die Vergleichsdateien aus Kapitel 1
 * schreiben Eingänge binär.
 */
export function zeilenEingaenge(
  { spalten, soll }: Pick<Tabelle, "spalten" | "soll">,
  eingaenge: readonly string[],
  zeile: number,
): Record<string, number> {
  return Object.fromEntries(
    eingaenge.flatMap((name) => {
      const zelle = soll[zeile]?.[spalten.indexOf(name)] ?? "";
      return /^[01]+$/.test(zelle)
        ? [[name, Number.parseInt(zelle, 2)] as const]
        : [];
    }),
  );
}

export type Testteil = "tabelle" | "skript" | "vergleich" | "ausgabe";

export interface TestansichtProps {
  /** Die Tests des Chips nach Namen; der gewählte steht in `test`. */
  tests: readonly string[];
  test: string;
  onTest: (test: string) => void;
  teil: Testteil;
  onTeil: (teil: Testteil) => void;
  skript: string;
  vergleich: string;
  /** Aus der Vergleichsdatei, schon vor dem ersten Lauf. */
  tabelle?: Pick<Tabelle, "spalten" | "soll">;
  eingaenge: readonly string[];
  /** Zahlenformat des Chips und die Breiten seiner Pins, für die Tabelle. */
  format: Format;
  breiten: Readonly<Record<string, number>>;
  lauf: Testlauf;
  onZeile: (zeile: number) => void;
  /** ▶/⏸: anfangen, anhalten oder weiterlaufen. */
  onSpiele: () => void;
  onSchritt: () => void;
  onVonVorn: () => void;
  /** Stufe 0 bis 4; wählbar nur bei langen Läufen. */
  tempo: number;
  onTempo: (tempo: number) => void;
  onHaltepunkte: () => void;
  /** Aus dieser Zeile sind die Eingänge festgestellt. */
  festAus?: number;
  onGrafik: () => void;
}

export function Testansicht({
  tests,
  test,
  onTest,
  teil,
  onTeil,
  skript,
  vergleich,
  tabelle,
  eingaenge,
  format,
  breiten,
  lauf,
  onZeile,
  onSpiele,
  onSchritt,
  onVonVorn,
  tempo,
  onTempo,
  onHaltepunkte,
  festAus,
  onGrafik,
}: TestansichtProps) {
  const { t } = useLingui();
  const ergebnis = ergebnisVon(lauf);
  const stand = ergebnis ?? tabelle;
  const sichtbar = gezeigt(lauf);
  const erste = ergebnis?.abweichend[0];
  // Die erste abweichende Zeile, sobald sie gezeigt ist.
  const abweichung =
    erste !== undefined && erste < sichtbar ? erste : undefined;
  const hat = tabelle !== undefined || skript !== "";

  const nichts = (satz: string) => (
    <Text als="p" farbe="ink-2">
      {markiert(satz)}
    </Text>
  );

  const alsTabelle = () => {
    if (!stand) return nichts(t`This *chip* has no test.`);
    const namen = stand.spalten;
    const ein = namen.filter((name) => eingaenge.includes(name));
    const aus = namen.filter((name) => !eingaenge.includes(name));
    const spalten: TabellenSpalte[] = [
      ...ein.map((name) => ({ titel: name, rolle: "ein" as const })),
      ...aus.map((name) => ({
        titel: t`expected ${name}`,
        rolle: "soll" as const,
      })),
      ...aus.map((name) => ({
        titel: t`your ${name}`,
        rolle: "ist" as const,
      })),
    ];
    const zeilen: TabellenZeile[] = stand.soll.map((soll, i) => {
      const von = (name: string, werte: string[]) =>
        werte[namen.indexOf(name)] ?? "";
      const ist = i < sichtbar ? ergebnis?.ist[i] : undefined;
      const falsch = aus.map(
        (name) =>
          ist !== undefined && !cellMatches(von(name, soll), von(name, ist)),
      );
      const zelle = (name: string, werte: string[]) =>
        zellwert(von(name, werte), breiteVon(name, breiten), format);
      return {
        werte: [
          ...ein.map((name) => zelle(name, soll)),
          ...aus.map((name) => zelle(name, soll)),
          ...aus.map((name) => (ist ? zelle(name, ist) : "")),
        ],
        falsch: [...ein, ...aus].map(() => false).concat(falsch),
        zustand:
          ist !== undefined
            ? ergebnis?.abweichend.includes(i)
              ? "rot"
              : "gruen"
            : lauf.art === "laeuft" && i === sichtbar
              ? "laeuft"
              : undefined,
      };
    });
    return (
      <Wahrheitstabelle
        name={t`Test results`}
        spalten={spalten}
        zeilen={zeilen}
        zeige={abweichung ?? (lauf.art === "laeuft" ? sichtbar : undefined)}
        onZeile={{
          beschreibung: (i) => {
            const nummer = i + 1;
            return t`Latch the inputs of row ${nummer}`;
          },
          tu: onZeile,
        }}
      />
    );
  };

  const alsText = () => {
    if (teil === "skript") {
      if (skript === "") return nichts(t`This *chip* has no test.`);
      const zeile = standVon(lauf)?.line;
      return (
        <Code marke={zeile === undefined ? undefined : { zeile }}>
          {skript}
        </Code>
      );
    }
    // Zeile 1 ist in beiden Dateien die Kopfzeile.
    const marke =
      abweichung === undefined ? undefined : { zeile: abweichung + 2 };
    if (teil === "vergleich") {
      if (vergleich === "") return nichts(t`This test has no *compare file*.`);
      return (
        <Code marke={marke && { ...marke, hinweis: t`expected` }}>
          {vergleich}
        </Code>
      );
    }
    const ausgabe = ergebnis?.ausgabe
      .split("\n")
      .slice(0, sichtbar + 1)
      .join("\n")
      .trimEnd();
    if (!ausgabe || sichtbar === 0) return nichts(t`No output yet.`);
    return <Code marke={marke}>{ausgabe}</Code>;
  };

  const laeuft = lauf.art === "laeuft" && !lauf.pause;
  // Sichtbar kurz, damit die Steuerung in eine Zeile passt.
  const [spiele, spieleName] = laeuft
    ? [t`Pause`, undefined]
    : lauf.art === "laeuft"
      ? [t`Resume`, undefined]
      : [t`Run`, t`Run all tests`];
  const zaehlt = lauf.art === "laeuft" || lauf.art === "fertig";
  const anzahl = schritte(lauf);
  const zeile = festAus === undefined ? undefined : festAus + 1;
  const tempi = TEMPO.map((jeSekunde) => t`${jeSekunde}/s`);

  return (
    <Stapel abstand="3">
      {tests.length > 1 && (
        <Auswahl label={t`Test`} optionen={tests} wert={test} onWahl={onTest} />
      )}
      {/* Eine Zeile: Die erste abweichende Zeile bleibt im mittleren Blatt, und
          „⋯“ oben ausgerichtet ragt nicht unten heraus. */}
      {hat && (
        <Reihe abstand="1" ausrichtung="anfang">
          <Segment
            label={t`Test files`}
            optionen={[
              { wert: "tabelle", inhalt: t`Table` },
              { wert: "skript", inhalt: t`Script` },
              { wert: "vergleich", inhalt: t`Compare` },
              { wert: "ausgabe", inhalt: t`Output` },
            ]}
            wert={teil}
            onWahl={onTeil}
          />
          <Knopf
            variante="still"
            nurSymbol
            symbol={<Symbol name="more" />}
            label={t`Breakpoints`}
            onDruck={onHaltepunkte}
          />
        </Reihe>
      )}
      <Rollfeld>
        {teil === "tabelle" || !hat ? alsTabelle() : alsText()}
      </Rollfeld>
      {zeile !== undefined && teil === "tabelle" && (
        <Reihe umbruch>
          <Text als="p" art="footnote" farbe="ink-2">
            {t`Inputs from row ${zeile} latched`}
          </Text>
          <Knopf variante="still" onDruck={onGrafik}>
            {t`Show in diagram`}
          </Knopf>
        </Reihe>
      )}
      {zaehlt && (
        <Text als="p" art="footnote" farbe="ink-2">
          {t`Steps ${anzahl} · Outputs ${sichtbar}`}
        </Text>
      )}
      <Reihe abstand="1" umbruch>
        <Knopf
          symbol={<Symbol name={laeuft ? "pause" : "play"} />}
          label={spieleName}
          onDruck={onSpiele}
        >
          {spiele}
        </Knopf>
        <Knopf symbol={<Symbol name="step" />} onDruck={onSchritt}>
          {t`Step`}
        </Knopf>
        <Knopf
          nurSymbol
          symbol={<Symbol name="restart" />}
          label={t`Start over`}
          onDruck={onVonVorn}
        />
        {tabelle && istLang(tabelle.soll.length) && (
          <Auswahl
            label={t`Speed`}
            optionen={tempi}
            wert={tempi[tempo] ?? ""}
            onWahl={(gewaehlt) => onTempo(tempi.indexOf(gewaehlt))}
            schmal
          />
        )}
      </Reihe>
    </Stapel>
  );
}
