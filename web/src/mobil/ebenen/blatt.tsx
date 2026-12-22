import { t } from "@lingui/core/macro";
import {
  type CSSProperties,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useBesitz } from "./besitz";
import styles from "./blatt.module.css";
import {
  type Lagen,
  naechsteStufe,
  STUFEN,
  type Stufe,
  stufeBei,
  zielStufe,
} from "./blatt_stufen";
import { Ebene, type EbeneProps } from "./ebene";
import ebene from "./ebene.module.css";
import { gleiteWeiter, laufende } from "./gleiten";
import { Griff } from "./griff";
import { mitPunkt, type Spurpunkt, tempo } from "./ruhelage";
import { ebenen } from "./speicher";

// So lange nach dem letzten Rollen steht das Blatt still: JavaScript erfährt die
// Rollstellung erst einige Bilder später.
const STILL = 100;
// So weit rollt WebKit nach dem Loslassen noch, bis die App es übernimmt (ms).
const NACHLAUF = 48;

/**
 * Blatt von unten; sperrt die Seite wie ein Modal. Mit `modal={false}` bleibt
 * es in niedriger Höhe über der Seite, die bedienbar bleibt, und geht nur über
 * „Fertig“, den Griff oder hinausgeschoben zu.
 */
export function Blatt(
  props: EbeneProps & {
    modal?: boolean;
    /** „Abbrechen“, wo der Inhalt selbst bestätigt. */
    schliessKnopf?: "fertig" | "abbrechen";
  },
) {
  return <Ebene {...props} art="blatt" />;
}

/**
 * Das dauerhafte Blatt der Werkbank: liegt in der Seite, sperrt nichts, hat die
 * Stufen klein, mittel und groß. Von außen ansteuern mit
 * `ebenen.sende({ art: "stufe", id, stufe })`. An seiner Stelle im Fluss hält
 * ein Platzhalter den Raum frei, den es verdeckt, höchstens bis „mittel“.
 *
 * Die Rollstellung ist die Lage, wie im Rahmen (framework.md 5.4). Unter dem
 * Finger und nach dem Loslassen bewegt und rastet nur WebKit; hier wird bloß
 * abgelesen, wo es angekommen ist. Stellt die App eine Stufe, gleitet es per
 * transform.
 */
export function DauerBlatt({
  id,
  titel,
  anfang = "klein",
  kopf,
  verborgen = false,
  unter = null,
  children,
}: {
  id: string;
  titel: string;
  anfang?: Stufe;
  /** Zeile unter dem Griff statt der Überschrift. */
  kopf?: ReactNode;
  /** Fokus-Modus oder offene Tastatur. */
  verborgen?: boolean;
  /** Unter diesem Element endet „groß“, weil es bedienbar bleibt. */
  unter?: HTMLElement | null;
  children?: ReactNode;
}) {
  useBesitz(id, true, () => ({
    id,
    art: "blatt",
    stufe: anfang,
    ausloeser: null,
    erlaubtDarueber: false,
    sperrt: false,
    dauerhaft: true,
  }));
  const stufe = useSyncExternalStore(
    ebenen.abonniere,
    () => ebenen.zustand().stapel.find((e) => e.id === id)?.stufe ?? anfang,
  );
  const titelId = useId();
  const huelle = useRef<HTMLDivElement>(null);
  const roller = useRef<HTMLDivElement>(null);
  const flaeche = useRef<HTMLElement>(null);
  const kopfzeile = useRef<HTMLDivElement>(null);
  const inhalt = useRef<HTMLDivElement>(null);
  // Finger und Lage stehen in Refs: Ein Zug rendert nichts (S24).
  const finger = useRef(false);
  const gerollt = useRef(0);
  const hoehe = useRef(0);
  const spur = useRef<Spurpunkt[]>([]);
  const voraus = useRef(0);
  const uhr = useRef<ReturnType<typeof setTimeout>>(undefined);
  // „klein“ richtet sich nach dem Kopf, „groß“ nach dem, was frei bleibt.
  const [masse, setMasse] = useState({ kopf: 0, unter: 0 });

  const setze = (neu: Stufe) => ebenen.sende({ art: "stufe", id, stufe: neu });

  /** Die Rollstellungen der Stufen. */
  const lagen = (): Lagen => {
    const mass = (wahl: string) =>
      roller.current?.querySelector<HTMLElement>(`[data-rast="${wahl}"]`);
    return {
      klein: 0,
      mittel: mass("mittel")?.offsetTop ?? 0,
      gross: mass("klein")?.parentElement?.offsetHeight ?? 0,
    };
  };

  /** `bewegt`: nicht in Ruhe. `rastet`: Ein Finger liegt auf oder lag gerade. */
  const melde = (was: "bewegt" | "rastet", ja: boolean) =>
    huelle.current?.toggleAttribute(`data-${was}`, ja);

  /** Liest ab, wo das Blatt steht. Solange ein Finger es hält, zählt nichts. */
  const lies = (still: boolean) => {
    const element = roller.current;
    // Verborgen hat es keine Lage.
    if (!element?.clientHeight || !flaeche.current) return;
    const lage = element.scrollTop;
    const wo = lagen();
    if (finger.current) {
      // Hält der Finger an, zählt beim Loslassen die Nähe. WebKit ginge weiter
      // in Zugrichtung, darum rastet dann die App ein (`lasseLos`).
      if (still && lage < wo.gross) melde("rastet", false);
      return;
    }
    if (laufende(flaeche.current).length > 0) return;
    // Beim Drehen klemmt WebKit die Lage und meldet das wie ein Rollen.
    if (element.clientHeight !== hoehe.current) {
      stelle(false);
      return;
    }
    const neu = stufeBei(lage, wo, stufe);
    if (!neu) {
      // Nach einem Finger rastet WebKit selbst ein. Rollt etwas anderes, will
      // es zeigen, was unter dem Rand liegt (Fokus, VoiceOver): eine Stufe höher.
      const rastet = huelle.current?.hasAttribute("data-rastet");
      const ziel = rastet
        ? still && zielStufe(lage, wo, 0)
        : STUFEN.find((s) => wo[s] > lage);
      if (!ziel) return;
      if (ziel === stufe) stelle(true);
      else setze(ziel);
      return;
    }
    gerollt.current = neu === "gross" ? Math.max(0, lage - wo.gross) : 0;
    if (neu !== stufe) setze(neu);
    // Bis zuletzt offen, sonst schnitte der Rand die letzten Punkte ab.
    if (Math.abs(lage - gerollt.current - wo[neu]) < 1) {
      melde("bewegt", false);
      melde("rastet", false);
    }
  };
  const lese = useRef(lies);
  lese.current = lies;

  /** Stellt das Blatt in seine Stufe, gleitend oder sofort. */
  const stelle = (gleitend: boolean) => {
    const element = roller.current;
    if (!element?.clientHeight || !flaeche.current) return;
    hoehe.current = element.clientHeight;
    // Der Finger geht vor; wo er loslässt, meldet `lies` danach.
    if (finger.current) return;
    const wo = lagen();
    const jetzt = element.scrollTop;
    const alt = jetzt + voraus.current;
    voraus.current = 0;
    // Dorthin ist es schon selbst gerollt. Nach dem Drehen gilt das nicht: Da
    // steht es hinter „groß“, ohne dass jemand den Inhalt gerollt hat.
    if (gleitend && stufeBei(jetzt, wo, stufe) === stufe) return;
    element.scrollTop = wo[stufe] + gerollt.current;
    if (!gleitend) return;
    melde("bewegt", true);
    const innen = Math.max(0, alt - wo.gross);
    gleiteWeiter(
      flaeche.current,
      wo[stufe] - (alt - innen),
      "ease-in-out",
      () => lese.current(true),
    );
    // Gerollter Inhalt läuft mit zurück, statt zum Anfang zu springen.
    if (innen && inhalt.current) {
      gleiteWeiter(inhalt.current, -innen, "ease-in-out");
    }
  };
  const stellt = useRef(stelle);
  stellt.current = stelle;

  // Vor dem ersten Bild, sonst springt die Seite darüber.
  useLayoutEffect(() => {
    const miss = () => {
      const neu = {
        kopf: kopfzeile.current?.offsetHeight ?? 0,
        unter: unter?.getBoundingClientRect().bottom ?? 0,
      };
      // Verborgen misst es nichts.
      if (!neu.kopf) return;
      setMasse((alt) =>
        alt.kopf === neu.kopf && alt.unter === neu.unter ? alt : neu,
      );
      // Drehen und Wiederkommen verschieben die Stufen.
      stellt.current(false);
    };
    miss();
    if (!window.ResizeObserver) return;
    const beobachter = new ResizeObserver(miss);
    // `unter` rückt auch, wenn die Leiste darüber wächst: Dann schrumpft die
    // Fläche, in der es steht.
    for (const element of [
      kopfzeile.current,
      roller.current,
      unter,
      unter?.parentElement,
    ]) {
      if (element) beobachter.observe(element);
    }
    return () => beobachter.disconnect();
  }, [unter]);

  // Nur eine neue Stufe gleitet. Neue Maße und das Wiederkommen nach dem
  // Fokus-Modus stellen sofort; `masse` verschiebt die Stufen.
  const war = useRef<Stufe>(undefined);
  useLayoutEffect(() => {
    const gleitend = war.current !== undefined && war.current !== stufe;
    war.current = verborgen ? undefined : stufe;
    if (stufe !== "gross") gerollt.current = 0;
    stellt.current(gleitend);
  }, [stufe, masse, verborgen]);

  useLayoutEffect(() => {
    const element = roller.current;
    const halte = () => {
      finger.current = true;
      huelle.current?.setAttribute("data-rastet", "");
    };
    // Nicht passiv, wie React es anmeldete: So wartet WebKit mit dem Rollen,
    // bis das Einrasten an ist. Ein schneller Wischer käme ihm sonst zuvor.
    element?.addEventListener("touchstart", halte, { passive: false });
    return () => {
      element?.removeEventListener("touchstart", halte);
      clearTimeout(uhr.current);
    };
  }, []);

  const warte = () => {
    clearTimeout(uhr.current);
    // biome-ignore lint/plugin: S15: merkt, wann das Rollen steht, kein langer Druck
    uhr.current = setTimeout(() => lese.current(true), STILL);
  };
  const lasseLos = () => {
    finger.current = false;
    warte();
    const lage = roller.current?.scrollTop ?? 0;
    const wo = lagen();
    // Mit Schwung rastet WebKit ein; angekommen ist es, wo schon eine Stufe ist.
    if (
      huelle.current?.hasAttribute("data-rastet") ||
      stufeBei(lage, wo, stufe)
    ) {
      return;
    }
    const schwung = tempo(spur.current, performance.now());
    const ziel = zielStufe(lage, wo, schwung);
    voraus.current = schwung * NACHLAUF;
    if (ziel === stufe) stelle(true);
    else setze(ziel);
  };

  const mass = {
    "--kopf-hoehe": `${masse.kopf}px`,
    "--unter": `${masse.unter}px`,
  } as CSSProperties;

  return (
    <>
      <div
        className={styles.platz}
        data-stufe={stufe}
        hidden={verborgen}
        style={mass}
      />
      <div
        ref={huelle}
        className={`${ebene.ebene} ${styles.dauer}`}
        data-art="dauer"
        data-stufe={stufe}
        hidden={verborgen}
        style={mass}
      >
        <div
          ref={roller}
          className={`${ebene.roller} ${styles.roller}`}
          data-roller
          onScroll={({ currentTarget }) => {
            spur.current = mitPunkt(spur.current, {
              lage: currentTarget.scrollTop,
              zeit: performance.now(),
            });
            melde("bewegt", true);
            lies(false);
            warte();
          }}
          onTouchEnd={(ereignis) => {
            if (ereignis.touches.length === 0) lasseLos();
          }}
          onTouchCancel={lasseLos}
        >
          <div className={styles.frei}>
            <span className={styles.rast} data-rast="klein" />
            <span className={styles.rast} data-rast="mittel" />
          </div>
          <div className={`${ebene.halt} ${styles.halt}`}>
            <section
              ref={flaeche}
              className={`${ebene.flaeche} ${styles.flaeche}`}
              data-flaeche
              data-animiert
              aria-label={kopf ? titel : undefined}
              aria-labelledby={kopf ? undefined : titelId}
              data-stufe={stufe}
            >
              <Griff
                label={t`Resize sheet`}
                onClick={() => setze(naechsteStufe(stufe))}
              />
              <div ref={kopfzeile} className={styles.kopf}>
                {kopf ?? (
                  <h2 id={titelId} className={styles.titel}>
                    {titel}
                  </h2>
                )}
              </div>
              {/* Rollt mit den Pfeiltasten; ohne Zeiger nur mit Fokus. */}
              {/* biome-ignore lint/a11y/noNoninteractiveTabindex: siehe oben */}
              <div ref={inhalt} className={styles.inhalt} tabIndex={0}>
                {children}
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
