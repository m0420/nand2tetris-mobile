/**
 * Das App-Gerüst: Tabs, je Tab ein Stapel, Rückkehr und Schriftgröße
 * (docs/architektur/framework.md 6 und 9.1).
 */
import { useLingui } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { progressStore } from "@nand2tetris/components/stores/progress.store.js";
import {
  type ContextType,
  lazy,
  type ReactNode,
  Suspense,
  useContext,
  useEffect,
  useReducer,
  useRef,
} from "react";
import { Bauplan } from "../bauplan/bauplan";
import { ebenen } from "../ebenen/speicher";
import { Ich } from "../ich/ich";
import { KAPITEL_MANIFESTE } from "../kapitel";
import { EIGENE, FREIER_SIMULATOR } from "../kapitel/werkzeuge";
import { EINHEITEN } from "../lektionen/verzeichnis";
import { Platine } from "../platine/platine";
import { starteSchrift } from "../theme/schrift";
import { Bildschirm as Seite } from "../ui/bildschirm";
import { BildschirmStapel, type Schicht } from "../ui/bildschirm_stapel";
import { Laden } from "../ui/laden";
import { Navigationsleiste } from "../ui/navigationsleiste";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "../ui/symbol";
import { TabLeiste } from "../ui/tab_leiste";
import { Kurs } from "./kurs";
import {
  type Bildschirm,
  bildschirm,
  type NavZustand,
  navReducer,
  TABS,
  type UnterArt,
} from "./modell";
import {
  abgelaufen,
  aufPlatine,
  kapitelVon,
  liesOrt,
  merkeOrt,
  startOrt,
} from "./rueckkehr";
import { spiegle, urlAus } from "./url";
import { nachDemStart } from "./vorladen";
import { WerkbankLaedt } from "./werkbank_laedt";
import { WerkzeugBildschirm } from "./werkzeug_bildschirm";

// Erst beim Öffnen geladen: Der Start braucht weder Editor noch Testlauf, und
// das Einstiegsbündel hat ein Budget (qualitaet.md 8, L2).
const ladeWerkbank = () =>
  import("../werkbank/werkbank").then((m) => ({ default: m.Werkbank }));
const Werkbank = lazy(ladeWerkbank);

// Auch die Dateiliste zieht die eingebauten Chips nach sich.
const ladeDateiliste = () =>
  import("../werkbank/frei/dateiliste").then((m) => ({
    default: m.Dateiliste,
  }));
const Dateiliste = lazy(ladeDateiliste);

// Karten und Fragen gehören nicht ins Einstiegsbündel.
const ladeLektion = () =>
  import("../lektionen/lektion").then((m) => ({ default: m.Lektion }));
const Lektion = lazy(ladeLektion);

type FileSystem = ContextType<typeof BaseContext>["fs"];

/**
 * Kapitel der zuletzt geöffneten Datei. Der Store hat den Fortschritt vor dem
 * ersten Rendern geladen und gibt ihn beim Abonnieren sofort heraus.
 */
function aktuellesKapitel(fs: FileSystem): string {
  let projekt: string | undefined;
  progressStore(fs)
    .data.subscribe((fortschritt) => {
      projekt = fortschritt.last?.project;
    })
    .unsubscribe();
  return kapitelVon(projekt);
}

const anfang = (fs: FileSystem): NavZustand =>
  startOrt({
    url: window.location.href,
    ort: liesOrt(),
    jetzt: Date.now(),
    kapitel: aktuellesKapitel(fs),
  });

/** Kapitel der Platine unter dem Chip, sonst das Kapitel, das ihn zeigt. */
function kapitelDerWerkbank(
  stapel: readonly Bildschirm[],
  chip: string,
): string | undefined {
  const platine = stapel.findLast((b) => b.art === "platine");
  if (platine?.parameter) return kapitelVon(platine.parameter);
  const manifest = KAPITEL_MANIFESTE.find(({ gruppen }) =>
    gruppen.some(({ chips }) => chips.includes(chip)),
  );
  if (manifest) return kapitelVon(String(manifest.nummer));
  // Ein Chip, den der freie Simulator aus dem Ordner „Eigene“ öffnet.
  return stapel.some(
    (b) => b.art === "werkzeug" && b.parameter === FREIER_SIMULATOR,
  )
    ? EIGENE
    : undefined;
}

/** Bei diesen Bildschirmen bleibt die Tab-Leiste stehen. */
const MIT_LEISTE: Record<Bildschirm["art"], boolean> = {
  bauplan: true,
  kurs: true,
  ich: true,
  platine: true,
  einheit: true,
  werkbank: false,
  werkzeug: false,
};

export function Geruest({
  werkzeug,
}: {
  /**
   * Die alte Seite eines Werkzeugs. Sie kommt von außen, weil mobil/ weder
   * Pico noch React Router kennt.
   */
  werkzeug: (
    id: string,
    sichtbar: boolean,
    oeffne: (id: string) => void,
  ) => ReactNode;
}) {
  const { t, i18n } = useLingui();
  const { fs } = useContext(BaseContext);
  const [zustand, sende] = useReducer(navReducer, fs, anfang);

  useEffect(() => starteSchrift(), []);
  // Alle sind geladen, bevor jemand hineingeht (R7, docs/design/theme.md).
  useEffect(
    () =>
      nachDemStart(() => {
        void ladeWerkbank();
        void ladeDateiliste();
        void ladeLektion();
      }),
    [],
  );

  // Die URL spiegelt den Ort. Gemerkt wird er bei jedem Wechsel und beim
  // Verlassen; nach dem Zurückholen gilt dieselbe Frist wie beim Start.
  const jetzt = useRef(zustand);
  useEffect(() => {
    jetzt.current = zustand;
    spiegle(zustand);
    merkeOrt({ url: urlAus(zustand), zeit: Date.now() });
  }, [zustand]);
  useEffect(() => {
    const merke = () =>
      merkeOrt({ url: urlAus(jetzt.current), zeit: Date.now() });
    const wechsel = () => {
      if (document.visibilityState === "hidden") return merke();
      const ort = liesOrt();
      if (ort && abgelaufen(ort, Date.now())) {
        sende({
          art: "neustart",
          zustand: aufPlatine(aktuellesKapitel(fs)),
        });
      }
    };
    document.addEventListener("visibilitychange", wechsel);
    window.addEventListener("pagehide", merke);
    return () => {
      document.removeEventListener("visibilitychange", wechsel);
      window.removeEventListener("pagehide", merke);
    };
  }, [fs]);

  const aktiv = zustand.stapel[zustand.tab];
  const oben = aktiv[aktiv.length - 1];
  const chip = oben.art === "werkbank" ? oben.parameter : undefined;
  const projekt = chip && kapitelDerWerkbank(aktiv, chip);
  useEffect(() => {
    // Eigene Chips gehören zu keinem Kapitel: Sie ändern nicht, womit es weitergeht.
    if (chip && projekt && projekt !== EIGENE) {
      void progressStore(fs).opened(projekt, chip);
    }
  }, [fs, projekt, chip]);

  const oeffne = (art: UnterArt, parameter: string) =>
    sende({ art: "oeffnen", bildschirm: bildschirm(art, parameter) });
  // Zurück gehört erst der offenen Ebene (framework.md 6).
  const zurueck = () => {
    const hatModal = ebenen.hatModal();
    if (hatModal) ebenen.sende({ art: "zurueck" });
    sende({ art: "zurueck", hatModal });
  };

  const oeffneWerkzeug = (id: string) => oeffne("werkzeug", id);
  // Aus dem Ende einer Einheit: In „Lernen“ bleibt die Liste zurück, in „Bauen“
  // liegt die Platine direkt über dem Bauplan.
  const zurPlatine = (kapitel: number) => {
    sende({ art: "zurueck", hatModal: false });
    sende({ art: "tab", tab: "bauen" });
    sende({ art: "zurueckBis", ziel: "bauplan" });
    oeffne("platine", kapitelVon(String(kapitel)));
  };

  const inhalt = (
    stapel: readonly Bildschirm[],
    b: Bildschirm,
    sichtbar: boolean,
  ) => {
    switch (b.art) {
      case "bauplan":
        return (
          <Bauplan
            onKapitel={(k) => oeffne("platine", k)}
            onWeiter={(k, c) => {
              oeffne("platine", k);
              oeffne("werkbank", c);
            }}
            onWerkzeug={oeffneWerkzeug}
          />
        );
      case "platine":
        return (
          <Platine
            kapitel={b.parameter as string}
            onChip={(c) => oeffne("werkbank", c)}
            onNaechstes={(k) =>
              sende({ art: "ersetzen", bildschirm: bildschirm("platine", k) })
            }
            onWerkzeug={oeffneWerkzeug}
            onZurueck={zurueck}
          />
        );
      case "werkbank":
        return (
          <Suspense
            fallback={
              <WerkbankLaedt chip={b.parameter as string} onZurueck={zurueck} />
            }
          >
            <Werkbank
              chip={b.parameter as string}
              kapitel={kapitelDerWerkbank(stapel, b.parameter as string)}
              onZurueck={zurueck}
            />
          </Suspense>
        );
      case "werkzeug":
        if (b.parameter === FREIER_SIMULATOR) {
          return (
            <Suspense
              fallback={
                <WerkzeugBildschirm id={FREIER_SIMULATOR} onZurueck={zurueck}>
                  <Laden aktiv />
                </WerkzeugBildschirm>
              }
            >
              <Dateiliste
                sichtbar={sichtbar}
                onZurueck={zurueck}
                onOeffnen={(_, c) => oeffne("werkbank", c)}
              />
            </Suspense>
          );
        }
        return (
          <WerkzeugBildschirm id={b.parameter as string} onZurueck={zurueck}>
            {werkzeug(b.parameter as string, sichtbar, oeffneWerkzeug)}
          </WerkzeugBildschirm>
        );
      case "kurs":
        return <Kurs onEinheit={(n) => oeffne("einheit", n)} />;
      case "einheit": {
        const einheit = EINHEITEN.find((e) => e.nummer === b.parameter);
        // Eine Adresse ohne Einheit führt zur Liste.
        if (!einheit) {
          return (
            <Kurs onEinheit={(n) => oeffne("einheit", n)} onZurueck={zurueck} />
          );
        }
        return (
          <Suspense
            fallback={
              <Seite
                schluessel=""
                kopf={
                  <Navigationsleiste
                    titel={i18n._(einheit.titel)}
                    onZurueck={zurueck}
                  />
                }
              >
                <Laden aktiv />
              </Seite>
            }
          >
            <Lektion
              einheit={einheit}
              onZurueck={zurueck}
              onBauen={zurPlatine}
            />
          </Suspense>
        );
      }
      case "ich":
        return <Ich onUeber={() => oeffneWerkzeug("about")} />;
    }
  };

  const schichten = (stapel: readonly Bildschirm[]): Schicht[] =>
    stapel.map((b) => ({
      schluessel: b.schluessel,
      mitLeiste: MIT_LEISTE[b.art],
      inhalt: (sichtbar) => inhalt(stapel, b, sichtbar),
    }));

  return (
    <BildschirmStapel
      stapel={{
        bauen: schichten(zustand.stapel.bauen),
        lernen: schichten(zustand.stapel.lernen),
        ich: schichten(zustand.stapel.ich),
      }}
      aktiv={zustand.tab}
      onZurueck={zurueck}
      leiste={
        <TabLeiste
          tabs={TABS.map((id) => ({
            id,
            label: { bauen: t`Build`, lernen: t`Learn`, ich: t`Me` }[id],
            symbol: (
              <Symbol
                name={
                  ({ bauen: "chip", lernen: "book", ich: "person" } as const)[
                    id
                  ]
                }
                groesse="tab"
              />
            ),
          }))}
          aktiv={zustand.tab}
          onWahl={(tab) => sende({ art: "tab", tab })}
        />
      }
    />
  );
}
