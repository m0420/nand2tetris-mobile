// Die Dateiliste des freien Simulators (Werkzeugkasten › Hardware Simulator):
// die Ordner des Kurses und Eigene, mit ihren Chips und deren Stand.
import { useLingui } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { fileStatus } from "@nand2tetris/components/stores/progress.badges.js";
import type { ProgressData } from "@nand2tetris/components/stores/progress.store.js";
import {
  type ContextType,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { pickFiles } from "../../../platform";
import { KAPITEL_MANIFESTE } from "../../kapitel";
import { SEITEN_TITEL } from "../../kapitel/werkzeuge";
import { Abschnitt } from "../../ui/abschnitt";
import { Bildschirm } from "../../ui/bildschirm";
import { Knopf } from "../../ui/knopf";
import { Liste, Zeile } from "../../ui/liste";
import { markiert } from "../../ui/markiert";
import { Navigationsleiste } from "../../ui/navigationsleiste";
import { Reihe, Stapel } from "../../ui/stapel";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../../ui/symbol";
import { Text } from "../../ui/text";
import { useFortschritt } from "../../zustand/use_fortschritt";
import { EIGENE, eigeneChips, legeAn, type NameFehler } from "./chip_anlegen";
import { Ersetzen } from "./ersetzen";
import {
  type Einlesen,
  FREI_AKZEPTIERT,
  planeEinlesen,
  schreibeEin,
} from "./importieren";
import { NeuerChip } from "./neuer_chip";

/** Die Ordner in der Reihenfolge der Liste. */
export const ORDNER = ["01", "02", "03", "05", EIGENE] as const;

export interface OrdnerInhalt {
  ordner: string;
  chips: string[];
}

type ContextFs = ContextType<typeof BaseContext>["fs"];

/**
 * Die Chips jedes Ordners, wie sie im Dateisystem liegen. In einem Kurs-Ordner
 * zählen nur die Chips des Kurses: Nur sie kann die Werkbank dem Kapitel
 * zuordnen.
 */
async function liesOrdner(fs: ContextFs): Promise<OrdnerInhalt[]> {
  return Promise.all(
    ORDNER.map(async (ordner) => {
      if (ordner === EIGENE) return { ordner, chips: await eigeneChips(fs) };
      const manifest = KAPITEL_MANIFESTE.find(
        (k) => String(k.nummer).padStart(2, "0") === ordner,
      );
      const dateien = await fs.scandir(`/projects/${ordner}`).catch(() => []);
      const da = new Set(dateien.filter((e) => e.isFile()).map((e) => e.name));
      return {
        ordner,
        // In der Reihenfolge des Kurses.
        chips: (manifest?.gruppen.flatMap((g) => g.chips) ?? []).filter(
          (chip) => da.has(`${chip}.hdl`),
        ),
      };
    }),
  );
}

export interface DateilisteAnsichtProps {
  inhalt: readonly OrdnerInhalt[];
  fortschritt: ProgressData;
  /** Einmal gemeldet, nach „Importieren“. */
  meldung?: string;
  onZurueck: () => void;
  onOeffnen: (ordner: string, chip: string) => void;
  onNeu: () => void;
  onImport: () => void;
}

export function DateilisteAnsicht({
  inhalt,
  fortschritt,
  meldung,
  onZurueck,
  onOeffnen,
  onNeu,
  onImport,
}: DateilisteAnsichtProps) {
  const { t, i18n } = useLingui();
  const titel = (ordner: string) => {
    const manifest = KAPITEL_MANIFESTE.find(
      (k) => String(k.nummer).padStart(2, "0") === ordner,
    );
    return manifest ? `${ordner} · ${i18n._(manifest.titel)}` : t`Own`;
  };
  return (
    <Bildschirm
      schluessel="werkzeug/chip"
      kopf={
        <Navigationsleiste
          titel={i18n._(SEITEN_TITEL.chip)}
          onZurueck={onZurueck}
          zurueckText={t`Blueprint`}
        />
      }
    >
      <Stapel abstand="4">
        <Reihe umbruch>
          <Knopf symbol={<Symbol name="plus" />} onDruck={onNeu}>
            {t`New chip`}
          </Knopf>
          <Knopf symbol={<Symbol name="copy" />} onDruck={onImport}>
            {t`Import`}
          </Knopf>
        </Reihe>
        {meldung && (
          <Text als="p" art="footnote" farbe="ink-2">
            <span role="status">{meldung}</span>
          </Text>
        )}
        {inhalt.map(({ ordner, chips }) => {
          const eigene = ordner === EIGENE;
          // Kurs-Ordner ohne Dateien sind nicht zu öffnen und bleiben weg.
          if (chips.length === 0 && !eigene) return null;
          return (
            <Abschnitt key={ordner} titel={titel(ordner)}>
              {chips.length === 0 ? (
                <Text als="p" farbe="ink-2">
                  {markiert(t`No *chips* of your own yet.`)}
                </Text>
              ) : (
                <Liste>
                  {chips.map((chip) => {
                    const stand = eigene
                      ? "open"
                      : fileStatus(fortschritt, ordner, chip);
                    return (
                      <Zeile
                        key={chip}
                        titel={chip}
                        unter={
                          stand === "green"
                            ? t`built`
                            : stand === "red"
                              ? t`not passing yet`
                              : undefined
                        }
                        pfeil
                        onDruck={() => onOeffnen(ordner, chip)}
                      />
                    );
                  })}
                </Liste>
              )}
            </Abschnitt>
          );
        })}
      </Stapel>
    </Bildschirm>
  );
}

/** Die Dateiliste mit Dateisystem: Anlegen, Importieren, Löschen, Öffnen. */
export function Dateiliste({
  sichtbar,
  onZurueck,
  onOeffnen,
}: Pick<DateilisteAnsichtProps, "onZurueck"> & {
  /** Die Liste liegt oben; beim Zurückkehren liest sie neu. */
  sichtbar: boolean;
  onOeffnen: (ordner: string, chip: string) => void;
}) {
  const { t } = useLingui();
  const { fs } = useContext(BaseContext);
  const { fortschritt } = useFortschritt();
  const [inhalt, setInhalt] = useState<OrdnerInhalt[]>([]);
  const [neu, setNeu] = useState(false);
  const [namensfehler, setNamensfehler] = useState<NameFehler>();
  // Die Dateien, die beim Importieren eine bestehende ersetzen würden.
  const [frage, setFrage] = useState<Einlesen>();
  const [meldung, setMeldung] = useState<string>();

  const lade = useCallback(
    () => liesOrdner(fs).then(setInhalt, (e) => console.error(e)),
    [fs],
  );
  useEffect(() => {
    if (sichtbar) void lade();
  }, [lade, sichtbar]);

  const schliesseNeu = () => {
    setNeu(false);
    setNamensfehler(undefined);
  };
  const lege = async (name: string) => {
    const ergebnis = await legeAn(fs, name);
    if ("fehler" in ergebnis) return setNamensfehler(ergebnis.fehler);
    schliesseNeu();
    await lade();
    onOeffnen(EIGENE, name);
  };

  const schreibe = async (einlesen: Einlesen) => {
    setFrage(undefined);
    const gescheitert = await schreibeEin(fs, einlesen.zuteilungen);
    const anzahl = einlesen.zuteilungen.length - gescheitert.length;
    setMeldung(
      gescheitert.length > 0
        ? t`Imported files: ${anzahl}. Could not be saved: ${gescheitert.join(", ")}`
        : t`Imported files: ${anzahl}`,
    );
    await lade();
  };
  const importiere = async () => {
    // Muss das erste await bleiben, sonst zählt es nicht zum Tippen.
    const gewaehlt = await pickFiles(FREI_AKZEPTIERT);
    if (gewaehlt.length === 0) return;
    const einlesen = await planeEinlesen(fs, gewaehlt);
    if (einlesen.zuteilungen.length === 0) {
      return setMeldung(t`Nothing new to import.`);
    }
    if (einlesen.zuteilungen.some((z) => z.ersetzt)) {
      return setFrage(einlesen);
    }
    await schreibe(einlesen);
  };

  return (
    <>
      <DateilisteAnsicht
        inhalt={inhalt}
        fortschritt={fortschritt}
        meldung={meldung}
        onZurueck={onZurueck}
        onOeffnen={onOeffnen}
        onNeu={() => setNeu(true)}
        onImport={() => void importiere().catch(console.error)}
      />
      <NeuerChip
        offen={neu}
        fehler={namensfehler}
        onAnlegen={(name) => void lege(name)}
        onSchliessen={schliesseNeu}
      />
      <Ersetzen
        zuteilungen={frage?.zuteilungen}
        onUeberschreiben={() => frage && schreibe(frage)}
        onSchliessen={() => setFrage(undefined)}
      />
    </>
  );
}
