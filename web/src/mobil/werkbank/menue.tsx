// Das ⋯-Menü der Werkbank und die Blätter, die es öffnet.
import { useLingui } from "@lingui/react/macro";
import { Blatt } from "../ebenen/blatt";
import { Code } from "../ui/code";
import { Knopf } from "../ui/knopf";
import { Liste, Zeile } from "../ui/liste";
import { markiert } from "../ui/markiert";
import { Stapel } from "../ui/stapel";
import { Text } from "../ui/text";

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
      <Blatt
        id="werkbank-menue"
        offen={offen === "menue"}
        titel={chip}
        onSchliessen={schliesse}
      >
        <Liste>
          <Zeile titel={t`Show parts list`} onDruck={dann(onBauteile)} />
          {onAlsListe && (
            <Zeile titel={t`As list`} onDruck={dann(onAlsListe)} />
          )}
          <Zeile
            titel={t`View test script`}
            onDruck={() => onWechsel("skript")}
          />
          <Zeile
            titel={t`View compare file`}
            onDruck={() => onWechsel("vergleich")}
          />
          <Zeile titel={t`Other test script …`} onDruck={dann(onAndererTest)} />
          {hatEingebaut && (
            <Zeile
              titel={
                eingebaut
                  ? t`Back to your own ${chip}`
                  : t`Try the built-in ${chip}`
              }
              onDruck={dann(onEingebaut)}
            />
          )}
          <Zeile titel={t`Find and replace`} onDruck={dann(onSuchen)} />
          <Zeile
            titel={t`Reset to template …`}
            onDruck={() => onWechsel("zuruecksetzen")}
          />
          <Zeile titel={t`Share file`} onDruck={dann(onTeilen)} />
          {onLoeschen && (
            <Zeile
              titel={t`Delete chip …`}
              onDruck={() => onWechsel("loeschen")}
            />
          )}
        </Liste>
      </Blatt>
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
      <Blatt
        id="werkbank-zuruecksetzen"
        offen={offen === "zuruecksetzen"}
        titel={t`Reset to template`}
        onSchliessen={schliesse}
      >
        <Stapel abstand="4">
          <Text als="p">
            {markiert(
              t`Your text of \`${chip}.hdl\` is replaced by the empty template and latched inputs are released. This cannot be undone.`,
            )}
          </Text>
          <Knopf variante="zerstoerend" onDruck={dann(onZuruecksetzen)}>
            {t`Reset`}
          </Knopf>
        </Stapel>
      </Blatt>
      {onLoeschen && (
        <Blatt
          id="werkbank-loeschen"
          offen={offen === "loeschen"}
          titel={t`Delete chip`}
          onSchliessen={schliesse}
        >
          <Stapel abstand="4">
            <Text als="p">
              {markiert(
                t`The file \`${chip}.hdl\` is deleted. This cannot be undone.`,
              )}
            </Text>
            <Knopf variante="zerstoerend" onDruck={dann(onLoeschen)}>
              {t`Delete`}
            </Knopf>
          </Stapel>
        </Blatt>
      )}
    </>
  );
}
