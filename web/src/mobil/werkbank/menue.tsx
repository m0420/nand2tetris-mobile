// Das ⋯-Menü der Werkbank und die Blätter, die es öffnet.
import { useLingui } from "@lingui/react/macro";
import { Blatt } from "../ebenen/blatt";
import { Code } from "../ui/code";
import { markiert } from "../ui/markiert";
import { Menue } from "../ui/menue";
import { Rueckfrage } from "../ui/rueckfrage";

export type Auswahl =
  | "menue"
  | "skript"
  | "vergleich"
  | "zuruecksetzen"
  | "loeschen";

export function WerkbankMenue({
  chip,
  offen,
  skript,
  vergleich,
  eingebaut,
  hatEingebaut,
  onWechsel,
  onBauteile,
  onAlsListe,
  onSuchen,
  onEingebaut,
  onZuruecksetzen,
  onTeilen,
  onAndererTest,
  onLoeschen,
}: {
  chip: string;
  offen?: Auswahl;
  skript: string;
  vergleich: string;
  /** Gerade läuft der eingebaute Chip. */
  eingebaut: boolean;
  /** Es gibt einen eingebauten Chip dieses Namens; eigene Chips haben keinen. */
  hatEingebaut: boolean;
  onWechsel: (offen: Auswahl | undefined) => void;
  onBauteile: () => void;
  /** Nur im Schaltplan: seine Bausteine und Verbindungen als Text. */
  onAlsListe?: () => void;
  onSuchen: () => void;
  onEingebaut: () => void;
  onZuruecksetzen: () => void;
  onTeilen: () => void;
  /** Lädt ein Testskript aus der Dateien-App für diesen Chip. */
  onAndererTest: () => void;
  /** Nur bei eigenen Chips: die Datei löschen. */
  onLoeschen?: () => void;
}) {
  const { t } = useLingui();
  const schliesse = () => onWechsel(undefined);
  const dann = (tu: () => void) => () => {
    schliesse();
    tu();
  };
  return (
    <>
      <Menue
        id="werkbank-menue"
        offen={offen === "menue"}
        titel={chip}
        onSchliessen={schliesse}
        eintraege={[
          {
            titel: t`Show parts list`,
            symbol: "chip",
            onDruck: dann(onBauteile),
          },
          onAlsListe && {
            titel: t`As list`,
            symbol: "text",
            onDruck: dann(onAlsListe),
          },
          {
            titel: t`View test script`,
            symbol: "flask",
            onDruck: () => onWechsel("skript"),
          },
          {
            titel: t`View compare file`,
            symbol: "check",
            onDruck: () => onWechsel("vergleich"),
          },
          {
            titel: t`Other test script …`,
            symbol: "folder",
            onDruck: dann(onAndererTest),
          },
          hatEingebaut && {
            titel: eingebaut
              ? t`Back to your own ${chip}`
              : t`Try the built-in ${chip}`,
            symbol: eingebaut ? "undo" : "seal",
            onDruck: dann(onEingebaut),
          },
          {
            titel: t`Find and replace`,
            symbol: "search",
            onDruck: dann(onSuchen),
          },
          { titel: t`Share file`, symbol: "share", onDruck: dann(onTeilen) },
          {
            titel: t`Reset to template …`,
            symbol: "restart",
            onDruck: () => onWechsel("zuruecksetzen"),
            loeschend: true,
          },
          onLoeschen && {
            titel: t`Delete chip …`,
            symbol: "trash",
            onDruck: () => onWechsel("loeschen"),
            loeschend: true,
          },
        ]}
      />
      <Blatt
        id="werkbank-skript"
        offen={offen === "skript"}
        titel={`${chip}.tst`}
        onSchliessen={schliesse}
      >
        <Code>{skript}</Code>
      </Blatt>
      <Blatt
        id="werkbank-vergleich"
        offen={offen === "vergleich"}
        titel={`${chip}.cmp`}
        onSchliessen={schliesse}
      >
        <Code>{vergleich}</Code>
      </Blatt>
      <Rueckfrage
        id="werkbank-zuruecksetzen"
        offen={offen === "zuruecksetzen"}
        titel={t`Reset to template`}
        onSchliessen={schliesse}
        satz={markiert(
          t`Your text of \`${chip}.hdl\` is replaced by the empty template and latched inputs are released. This cannot be undone.`,
        )}
        knopf={t`Reset`}
        onBestaetigen={dann(onZuruecksetzen)}
      />
      {onLoeschen && (
        <Rueckfrage
          id="werkbank-loeschen"
          offen={offen === "loeschen"}
          titel={t`Delete chip`}
          onSchliessen={schliesse}
          satz={markiert(
            t`The file \`${chip}.hdl\` is deleted. This cannot be undone.`,
          )}
          knopf={t`Delete`}
          onBestaetigen={dann(onLoeschen)}
        />
      )}
    </>
  );
}
