// Die Projektdateien: als ZIP teilen, einlesen und auf die Vorlagen zurücksetzen.
import { Trans, useLingui } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { useContext, useState } from "react";
import { PageContext } from "../../Page.context";
import { appFiles, pickFiles, share } from "../../platform";
import {
  IMPORT_ACCEPT,
  type ImportPlan,
  planImport,
  writeImport,
  zipProjects,
} from "../../shell/project_files";
import { getVersion, setVersion } from "../../versions";
import { Modal } from "../ebenen/modal";
import { Auswahl } from "../ui/auswahl";
import { Knopf } from "../ui/knopf";
import { Liste, Zeile } from "../ui/liste";
import { Stapel } from "../ui/stapel";
import { Text } from "../ui/text";

interface Meldung {
  titel: string;
  saetze: string[];
  /** Offene Seiten halten Inhalte fest, deshalb wird danach neu geladen. */
  neuLaden?: boolean;
}

export function Dateien() {
  const { t } = useLingui();
  const { fs, localFsRoot, backupFiles } = useContext(BaseContext);
  const { stores } = useContext(PageContext);
  const [plan, setPlan] = useState<ImportPlan>();
  // Der gewählte Ordner je Eintrag ohne Ziel.
  const [ordner, setOrdner] = useState<Record<number, string>>({});
  const [meldung, setMeldung] = useState<Meldung>();
  const [fragt, setFragt] = useState(false);
  const [sicherungFehlt, setSicherungFehlt] = useState(false);

  // Beim Desktop-Speicher liegen die Dateien schon auf der Platte.
  if (localFsRoot) return null;

  const scheitert = (fehler: unknown) => {
    console.error(fehler);
    setMeldung({
      titel: t`That did not work`,
      saetze: [fehler instanceof Error ? fehler.message : String(fehler)],
    });
  };

  const ziele = (plan: ImportPlan, gewaehlt: Record<number, string>) =>
    plan.items.map(
      (item, i) =>
        item.target ??
        (gewaehlt[i] ? `${gewaehlt[i]}/${item.name}` : undefined),
    );

  const schreibe = async (
    plan: ImportPlan,
    gewaehlt: Record<number, string>,
  ) => {
    setPlan(undefined);
    const dateien = ziele(plan, gewaehlt).flatMap((path, i) =>
      path ? [{ path, content: plan.items[i].content }] : [],
    );
    const gescheitert = await writeImport(fs, dateien);
    const anzahl = dateien.length - gescheitert.length;
    const uebergangen = plan.ignored;
    const namen = gescheitert.join(", ");
    setMeldung({
      titel: t`Import files`,
      neuLaden: anzahl > 0,
      saetze: [
        t`Imported files: ${anzahl}`,
        ...(uebergangen > 0
          ? [t`Ignored, not project files: ${uebergangen}`]
          : []),
        ...(gescheitert.length > 0 ? [t`Could not be saved: ${namen}`] : []),
      ],
    });
  };

  const liesEin = async () => {
    // Muss das erste await bleiben, sonst zählt es nicht zum Tippen.
    const gewaehlt = await pickFiles(IMPORT_ACCEPT);
    if (gewaehlt.length === 0) return;
    const neu = await planImport(fs, gewaehlt);
    const fragen = neu.items.some(
      ({ target }) => target === undefined || neu.existing.has(target),
    );
    setOrdner({});
    if (fragen) setPlan(neu);
    else await schreibe(neu, {});
  };

  const teile = async () => {
    const data = await zipProjects(fs);
    const datum = new Date().toISOString().slice(0, 10);
    await share({ name: `nand2tetris-${datum}.zip`, data });
  };

  const setzeZurueck = async () => {
    setSicherungFehlt(false);
    try {
      await backupFiles();
    } catch (fehler) {
      console.error("Failed to back up the files", fehler);
      setSicherungFehlt(true);
      return;
    }
    const version = getVersion();
    localStorage.clear();
    setVersion(version);
    localStorage["/chip/project"] = "01";
    localStorage["/chip/chip"] = "Not";
    const loaders = await import("@nand2tetris/projects/loader.js");
    await loaders.resetFiles(fs);
    stores.cpu.actions.clear();
    stores.asm.actions.clear();
    stores.vm.actions.initialize();
    stores.compiler.actions.reset();
    setFragt(false);
    setMeldung({
      titel: t`Reset files`,
      saetze: [t`Your files were reset.`],
      neuLaden: true,
    });
  };

  const pfade = plan ? ziele(plan, ordner) : [];
  const ueberschreibt = pfade.some((p) => p && plan?.existing.has(p));
  const zuMeldung = () => {
    setMeldung(undefined);
    if (meldung?.neuLaden) window.location.reload();
  };

  return (
    <>
      <Liste>
        <Zeile
          titel={t`Share projects as ZIP`}
          symbol="share"
          onDruck={() => teile().catch(scheitert)}
        />
        <Zeile
          titel={t`Import files`}
          symbol="copy"
          onDruck={() => liesEin().catch(scheitert)}
        />
        <Zeile
          titel={t`Reset files to templates`}
          symbol="restart"
          onDruck={() => setFragt(true)}
        />
        {appFiles && (
          <Zeile
            titel={t`Copy in the Files app`}
            unter={t`Your projects and progress are also kept under On My iPhone.`}
          />
        )}
      </Liste>

      <Modal
        id="ich/import"
        titel={t`Import files`}
        offen={plan !== undefined}
        schliessKnopf="abbrechen"
        onSchliessen={() => setPlan(undefined)}
      >
        {plan && (
          <Stapel abstand="4">
            {plan.items.map((item, i) => {
              const name = item.name;
              return (
                <Stapel key={i} abstand="1">
                  <Text>{item.target ?? name}</Text>
                  {item.folders && (
                    <Auswahl
                      label={t`Folder for ${name}`}
                      leer={t`Do not import`}
                      optionen={item.folders}
                      wert={ordner[i] ?? ""}
                      onWahl={(wahl) => setOrdner({ ...ordner, [i]: wahl })}
                    />
                  )}
                  {plan.existing.has(pfade[i] ?? "") && (
                    <Text art="footnote" farbe="ink-2">
                      <Trans>(replaces your file)</Trans>
                    </Text>
                  )}
                </Stapel>
              );
            })}
            <Knopf
              variante="primaer"
              deaktiviert={!pfade.some(Boolean)}
              onDruck={() => schreibe(plan, ordner).catch(scheitert)}
            >
              {ueberschreibt ? t`Overwrite` : t`Import`}
            </Knopf>
          </Stapel>
        )}
      </Modal>

      <Modal
        id="ich/zuruecksetzen"
        titel={t`Reset files`}
        offen={fragt}
        schliessKnopf="abbrechen"
        onSchliessen={() => {
          setFragt(false);
          setSicherungFehlt(false);
        }}
      >
        <Stapel abstand="4">
          <Text als="p">
            <Trans>
              All project files go back to the course templates. Your progress
              and settings are erased.
            </Trans>
          </Text>
          {appFiles && (
            <Text als="p">
              <Trans>A backup is saved in the Files app first.</Trans>
            </Text>
          )}
          {sicherungFehlt && (
            <div role="alert">
              <Text als="p" farbe="coral">
                <Trans>
                  Your files could not be backed up, so nothing was reset.
                </Trans>
              </Text>
            </div>
          )}
          <Knopf
            variante="zerstoerend"
            onDruck={() => setzeZurueck().catch(scheitert)}
          >
            <Trans>Reset</Trans>
          </Knopf>
        </Stapel>
      </Modal>

      <Modal
        id="ich/meldung"
        titel={meldung?.titel ?? ""}
        offen={meldung !== undefined}
        onSchliessen={zuMeldung}
      >
        <Stapel>
          {meldung?.saetze.map((satz) => (
            <Text key={satz} als="p">
              {satz}
            </Text>
          ))}
        </Stapel>
      </Modal>
    </>
  );
}
