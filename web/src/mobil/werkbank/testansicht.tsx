// Der Reiter „Test“: Soll und Ist, Zeile für Zeile.
import { useLingui } from "@lingui/react/macro";
import { cellMatches } from "@nand2tetris/components/compare.js";
import { Knopf } from "../ui/knopf";
import { markiert } from "../ui/markiert";
import { Reihe, Stapel } from "../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { Text } from "../ui/text";
import {
  type TabellenSpalte,
  type TabellenZeile,
  Wahrheitstabelle,
} from "../ui/wahrheitstabelle";
import type { Tabelle, Testlauf } from "./testlauf";

/** So viele Zeilen sind geprüft und zu sehen. */
export const gezeigt = (lauf: Testlauf): number =>
  lauf.art === "fertig"
    ? lauf.ergebnis.soll.length
    : lauf.art === "laeuft"
      ? lauf.zeile
      : 0;

export const ergebnisVon = (lauf: Testlauf) =>
  lauf.art === "fertig" || lauf.art === "laeuft" ? lauf.ergebnis : undefined;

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

export interface TestansichtProps {
  /** Aus der Vergleichsdatei, schon vor dem ersten Lauf. */
  tabelle?: Pick<Tabelle, "spalten" | "soll">;
  eingaenge: readonly string[];
  lauf: Testlauf;
  onZeile: (zeile: number) => void;
  onAlle: () => void;
  onSchritt: () => void;
  onVonVorn: () => void;
  /** Aus dieser Zeile sind die Eingänge festgestellt. */
  festAus?: number;
  onGrafik: () => void;
}

export function Testansicht({
  tabelle,
  eingaenge,
  lauf,
  onZeile,
  onAlle,
  onSchritt,
  onVonVorn,
  festAus,
  onGrafik,
}: TestansichtProps) {
  const { t } = useLingui();
  const ergebnis = ergebnisVon(lauf);
  const stand = ergebnis ?? tabelle;
  const sichtbar = gezeigt(lauf);

  let inhalt = (
    <Text als="p" farbe="ink-2">
      {markiert(t`This *chip* has no test.`)}
    </Text>
  );
  if (stand) {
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
      return {
        werte: [
          ...ein.map((name) => von(name, soll)),
          ...aus.map((name) => von(name, soll)),
          ...aus.map((name) => (ist ? von(name, ist) : "")),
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
    const erste = ergebnis?.abweichend[0];
    inhalt = (
      <Wahrheitstabelle
        name={t`Test results`}
        spalten={spalten}
        zeilen={zeilen}
        zeige={
          erste !== undefined && erste < sichtbar
            ? erste
            : lauf.art === "laeuft"
              ? sichtbar
              : undefined
        }
        onZeile={{
          beschreibung: (i) => {
            const nummer = i + 1;
            return t`Latch the inputs of row ${nummer}`;
          },
          tu: onZeile,
        }}
      />
    );
  }

  const zeile = festAus === undefined ? undefined : festAus + 1;
  return (
    <Stapel abstand="3">
      {inhalt}
      {zeile !== undefined && (
        <Reihe umbruch>
          <Text als="p" art="footnote" farbe="ink-2">
            {t`Inputs from row ${zeile} latched`}
          </Text>
          <Knopf variante="still" onDruck={onGrafik}>
            {t`Show in diagram`}
          </Knopf>
        </Reihe>
      )}
      <Reihe umbruch>
        <Knopf symbol={<Symbol name="play" />} onDruck={onAlle}>
          {t`Run all tests`}
        </Knopf>
        <Knopf symbol={<Symbol name="step" />} onDruck={onSchritt}>
          {t`Step`}
        </Knopf>
        <Knopf symbol={<Symbol name="restart" />} onDruck={onVonVorn}>
          {t`Start over`}
        </Knopf>
      </Reihe>
    </Stapel>
  );
}
