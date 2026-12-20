// Der Reiter „Geräte“: für jedes Gerät des Chips und seiner eingebauten Bauteile
// eine Karte, in fester Reihenfolge (docs/aufgaben/h-hardware-simulator.md, H5).
import { useLingui } from "@lingui/react/macro";
import { loadMemoryFile } from "@nand2tetris/components/chips/memory.js";
import type { Chip } from "@nand2tetris/simulator/chip/chip.js";
import { useState } from "react";
import { pickFiles } from "../../../platform";
import { Kartenraster } from "../../ui/kartenraster";
import { Text } from "../../ui/text";
import { type Format, Zahlenblock } from "../../ui/zahlenblock";
import { formatiere, lies } from "../zahlen";
import { AluKarte } from "./alu";
import { BildschirmKarte } from "./bildschirm";
import type { Geraet, SpeicherGeraet } from "./finden";
import { RegisterKarte, type Zahl } from "./register";
import { SpeicherKarte } from "./speicher";
import { TastaturKarte } from "./tastatur";

export function Geraete({
  geraete,
  format,
  onFormat,
  kopie,
  hinweis,
  onAenderung,
}: {
  geraete: readonly Geraet[];
  format: Format;
  onFormat: (format: Format) => void;
  /** Der Chip, den ein laufendes Testskript treibt; es wartet womöglich auf Tasten. */
  kopie?: Chip;
  /** Was ein laufender Test gerade sagt: Das Blatt der Tastatur deckt die Statuszeile zu. */
  hinweis?: string;
  /** Nach einer Änderung am Simulator: auswerten und neu zeichnen. */
  onAenderung: () => void;
}) {
  const { t } = useLingui();
  const [zahl, setZahl] = useState<Zahl>();
  const [fehler, setFehler] = useState("");

  const lade = async (rom: SpeicherGeraet) => {
    const [datei] = await pickFiles([".hack", ".asm"]);
    if (!datei) return undefined;
    try {
      const geladen = await loadMemoryFile(
        rom.speicher,
        datei.name,
        await datei.text(),
      );
      setFehler("");
      return geladen === "bin" || geladen === "asm" ? geladen : undefined;
    } catch (e) {
      setFehler(t`Could not load ${datei.name}: ${(e as Error).message}`);
      return undefined;
    }
  };

  return (
    <>
      <Kartenraster>
        {geraete.map((geraet) => {
          switch (geraet.art) {
            case "register":
              return (
                <RegisterKarte
                  key={geraet.name}
                  geraet={geraet}
                  format={format}
                  onZahl={setZahl}
                />
              );
            case "alu":
              return (
                <AluKarte key={geraet.name} geraet={geraet} format={format} />
              );
            case "rom":
            case "ram":
              return (
                <SpeicherKarte
                  key={`${geraet.art}-${geraet.name}`}
                  geraet={geraet}
                  format={format}
                  onFormat={onFormat}
                  onZahl={setZahl}
                  onAenderung={onAenderung}
                  onLaden={geraet.art === "rom" ? lade : undefined}
                />
              );
            case "bildschirm":
              return <BildschirmKarte key={geraet.name} geraet={geraet} />;
            case "tastatur":
              return (
                <TastaturKarte
                  key={geraet.name}
                  geraet={geraet}
                  kopie={kopie}
                  hinweis={hinweis}
                  format={format}
                  onAenderung={onAenderung}
                />
              );
          }
        })}
      </Kartenraster>
      {fehler && (
        <Text farbe="coral" als="p">
          {fehler}
        </Text>
      )}
      <Zahlenblock
        offen={zahl !== undefined}
        titel={zahl?.titel ?? ""}
        format={format}
        alt={zahl ? formatiere(zahl.alt, zahl.breite, format) : ""}
        lies={(text) => lies(text, zahl?.breite ?? 16, format)}
        onFertig={(wert) => {
          zahl?.setze(wert);
          setZahl(undefined);
          onAenderung();
        }}
        onSchliessen={() => setZahl(undefined)}
      />
    </>
  );
}
