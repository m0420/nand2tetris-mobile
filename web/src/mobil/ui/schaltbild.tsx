// Die Zeichnung des Schaltplans (kapitel-1.md 2.4): Bausteine auf einer Fläche,
// die sich schieben und zoomen lässt, und am Rand die Ein- und Ausgänge des
// Chips als Kacheln, die immer stehen bleiben.
//
// React rendert, WAS da ist; WO es ist, malt `male` direkt ins DOM. Schieben,
// Zoomen und Ziehen rendern darum nichts. Zeiger gehen als Punkte hinaus.
import { useLingui } from "@lingui/react/macro";
import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { useGeste } from "../ebenen/use_geste";
import { touch } from "../theme/touch";
import { bausteinform } from "./bausteinform";
import { karteAttr } from "./karte";
import {
  bitsBreite,
  type Flaeche,
  type Kachel,
  type Kasten,
  masse,
  type Ortsplan,
  ortsplan,
  type PinBild,
  type Punkt,
  pinHoehe,
  SCHIENE,
  type Stand,
  type Szene,
  schiene,
  schildBreite,
  type TeilBild,
  ZEICHEN,
} from "./leitung";
import stil from "./schaltbild.module.css";
import { abstandZu, abzweige, fuehre, type Strecke, type Weg } from "./wege";

/** Eine Leitung von einem Pin zu einem anderen. */
export interface LeitungBild {
  /** Eindeutig im Bild. */
  id: string;
  /** Leitungen eines Netzes führen dasselbe Signal. */
  netz: number;
  von: string;
  nach: string;
  /** Fehlt ohne Simulation und bei Bussen. */
  wert?: 0 | 1;
  bus?: boolean;
  /** Stufen hinter den Eingängen, für die Verzögerung der Signale. */
  tiefe: number;
  /** Welche Bits, z. B. `[0..7]`; steht am Ziel. */
  text?: string;
}

export interface SchaltbildGriff {
  /** Malt den Stand sofort, ohne Render. */
  male(): void;
  /** Wo beim letzten Malen alles war. */
  plan(): Ortsplan | undefined;
  /** Die Leitung unter einem Punkt der Fläche. */
  leitungBei(p: Punkt): string | undefined;
}

/** „Nand“, bei mehreren gleichen „Nand 2“: für VoiceOver und die Liste. */
export function bausteinName(
  teile: readonly { id: string; name: string }[],
  id: string,
): string {
  const name = teile.find((b) => b.id === id)?.name ?? "";
  const gleiche = teile.filter((b) => b.name === name);
  return gleiche.length > 1
    ? `${name} ${gleiche.findIndex((b) => b.id === id) + 1}`
    : name;
}

export interface SchaltbildProps extends Szene {
  leitungen: readonly LeitungBild[];
  stand: RefObject<Stand>;
  /** Nur zum Ansehen (Spickzettel): Teile und Pins sind keine Schaltflächen. */
  statisch?: boolean;
  griff?: Ref<SchaltbildGriff>;
  /** Pin, von dem gerade verbunden wird, und der, auf dem der Finger steht. */
  gewaehlt?: string;
  gefangen?: string;
  /** Hervorgehobenes Netz und darin die eine Leitung, die gemeint ist. */
  netz?: number;
  leitung?: string;
  /** Gewählter Baustein; der Ring zeigt seine Aktionen. */
  teil?: string;
  /** Baustein oder Kachel, die ein Finger gerade trägt. */
  gehoben?: string;
  /** Eben hinzugefügt: kurz hervorgehoben. */
  neu?: string;
  /** Der Name des Pins über dem Finger, solange er zieht. */
  sprechblase?: string;
  gesperrt?: boolean;
  /** Zeile über der Fläche und Leiste darunter. */
  hinweis?: ReactNode;
  leiste?: ReactNode;
  /** In der Mitte der leeren Fläche. */
  leer?: ReactNode;
  /** Schwebt unten über der Zeichnung und verschiebt sie nicht. */
  meldung?: ReactNode;
  /** Über der Zeichnung, in Punkten der Fläche: der Aktionsring. */
  ueber?: ReactNode;
  onGroesse?: (flaeche: Flaeche) => void;
  onAb?: (finger: number, punkt: Punkt) => void;
  onZug?: (finger: number, punkt: Punkt, zeit: number) => void;
  onAuf?: (finger: number, punkt: Punkt, zeit: number) => void;
  onAbbruch?: (finger: number) => void;
  /** Langer Druck, ohne dass der Finger losgelassen hat. */
  onLang?: () => void;
  /** Ein Eingang wurde ohne Finger auf der Fläche betätigt (VoiceOver). */
  onEingang?: (name: string) => void;
  onBaustein?: (id: string) => void;
  onPin?: (schluessel: string) => void;
}

/** Kürzt mit „…“, was mehr als `platz` pt bräuchte (Näherung je Zeichen). */
const kuerze = (text: string, platz: number, zeichen = ZEICHEN) => {
  const n = Math.max(2, Math.floor(platz / zeichen));
  return text.length <= n ? text : `${text.slice(0, n - 1)}…`;
};

const SCHILD_HOEHE = 22;
const RASTER = 24;

export function Schaltbild({
  teile,
  ein,
  aus,
  faktor,
  leitungen,
  stand,
  statisch,
  griff,
  gewaehlt,
  gefangen,
  netz,
  leitung: gemeint,
  teil: auswahl,
  gehoben,
  neu,
  sprechblase,
  gesperrt,
  hinweis,
  leiste,
  leer,
  meldung,
  ueber,
  onGroesse,
  onAb,
  onZug,
  onAuf,
  onAbbruch,
  onLang,
  onEingang,
  onBaustein,
  onPin,
}: SchaltbildProps) {
  const { t } = useLingui();
  const id = useId();
  const flaeche = useRef<HTMLDivElement>(null);
  const groesse = useRef<Flaeche>({ breite: 0, hoehe: 0 });
  const gemalt = useRef<{ plan: Ortsplan; wege: Map<string, Weg> }>(undefined);
  /** Die letzten Wege und woraus sie entstanden. */
  const gefuehrt = useRef<{ geometrie: string; wege: Map<string, Weg> }>(
    undefined,
  );
  /** Je `data-mal` die Elemente, die sich mit ihm bewegen. */
  const elemente = useRef(new Map<string, Element[]>());

  const netze = new Map<number, LeitungBild[]>();
  for (const l of leitungen) {
    netze.set(l.netz, [...(netze.get(l.netz) ?? []), l]);
  }
  const kacheln = new Set([...ein, ...aus].map((k) => k.schluessel));
  /** Zu welchem Baustein ein Pin gehört. */
  const besitzer = new Map(
    teile.flatMap((b) =>
      [...b.ein, ...b.aus].map((p) => [p.schluessel, b.id] as const),
    ),
  );

  const male = () => {
    const el = flaeche.current;
    const { breite } = groesse.current;
    if (!el || breite === 0) return;
    const { sicht, gummi } = stand.current;
    const plan = ortsplan(
      { teile, ein, aus, faktor },
      stand.current,
      groesse.current,
    );
    const mal = (
      schluessel: string,
      attribute: Record<string, string | number>,
    ) => {
      for (const e of elemente.current.get(schluessel) ?? []) {
        for (const [name, wert] of Object.entries(attribute)) {
          // Nur anfassen, was sich ändert.
          const neu = String(wert);
          if (e.getAttribute(name) !== neu) e.setAttribute(name, neu);
        }
      }
    };
    mal("raster", {
      x: sicht.x,
      y: sicht.y,
      width: RASTER * sicht.zoom,
      height: RASTER * sicht.zoom,
    });
    for (const [teilId, k] of plan.kaesten) {
      mal(`teil:${teilId}`, {
        transform: `translate(${k.x} ${k.y}) scale(${sicht.zoom})`,
      });
    }
    // Was zum Baustein gehört, schrumpft mit ihm; sonst verdeckten die Pins
    // beim Herauszoomen ihre Namen.
    const klein = Math.min(1, sicht.zoom);
    for (const [schluessel, o] of plan.orte) {
      const aktiv = schluessel === gewaehlt || schluessel === gefangen;
      mal(`pin:${schluessel}`, {
        cx: o.x,
        cy: o.y,
        r:
          (touch[aktiv ? "pin-dot-active" : "pin-dot"] / 2) *
          (kacheln.has(schluessel) || aktiv ? 1 : klein),
      });
      mal(`treffer:${schluessel}`, { cx: o.x, cy: o.y });
      // Neben der Kachel: Die gehört dem Schalten.
      mal(`ziel:${schluessel}`, {
        cx: o.x + o.richtung * (touch["pin-hit"] / 2 - 2),
        cy: o.y,
      });
    }
    el.style.setProperty("--klein", String(klein));
    el.style.setProperty("--duenn", String(Math.max(0.65, klein)));
    for (const [schluessel, k] of plan.kacheln) {
      for (const e of elemente.current.get(`kachel:${schluessel}`) ?? []) {
        const { style } = e as HTMLElement;
        style.setProperty("--oben", `${k.oben}px`);
        style.setProperty("--hoehe", `${k.hoehe}px`);
      }
    }
    const strecken = leitungen.flatMap((l): Strecke[] => {
      const a = plan.orte.get(l.von);
      const b = plan.orte.get(l.nach);
      return a && b
        ? [
            {
              id: l.id,
              netz: l.netz,
              a,
              b,
              von: besitzer.get(l.von),
              nach: besitzer.get(l.nach),
              schild: l.text ? bitsBreite(l.text) : 0,
            },
          ]
        : [];
    });
    // Schilder (`0`, `1`) stehen vor ihrem Pin; Leitungen laufen um sie herum.
    const imWeg = new Map<string, Kasten>(plan.kaesten);
    for (const b of teile) {
      for (const p of b.ein) {
        const o = plan.orte.get(p.schluessel);
        if (p.schild === undefined || !o) continue;
        const breite = (schildBreite(p.schild) + 12) * sicht.zoom;
        const hoehe = SCHILD_HOEHE * sicht.zoom;
        imWeg.set(p.schluessel, {
          x: o.x - breite,
          y: o.y - hoehe / 2,
          breite,
          hoehe,
        });
      }
    }
    // Führen ist das Teuerste hier. Die meisten Renders färben nur um: Solange
    // alles liegt, wo es lag, gelten die alten Wege.
    const geometrie = JSON.stringify([
      strecken,
      [...imWeg],
      sicht.zoom,
      gehoben,
    ]);
    if (gefuehrt.current?.geometrie !== geometrie) {
      gefuehrt.current = {
        geometrie,
        wege: fuehre(strecken, imWeg, sicht.zoom, gehoben),
      };
    }
    const { wege } = gefuehrt.current;
    for (const [leitungId, weg] of wege) {
      mal(`leitung:${leitungId}`, { d: weg.d });
      const ziel = weg.punkte[weg.punkte.length - 1];
      mal(`bits:${leitungId}`, {
        x: ziel.x - 8 * klein,
        y: ziel.y,
        "font-size": 12 * faktor * klein,
      });
    }
    for (const [n, liste] of netze) {
      const punkte = abzweige(liste.flatMap((l) => wege.get(l.id) ?? []));
      mal(`knoten:${n}`, {
        d: punkte.map((p) => `M${p.x} ${p.y}h0.01`).join(""),
      });
    }
    const von = gummi && plan.orte.get(gummi.von);
    mal("gummi", {
      d: von ? `M${von.x} ${von.y}L${gummi.nach.x} ${gummi.nach.y}` : "",
    });
    if (gummi) {
      // Über dem Finger; am oberen Rand darunter, seitlich immer im Bild.
      const y = gummi.nach.y < 96 ? gummi.nach.y + 56 : gummi.nach.y - 72;
      for (const e of elemente.current.get("blase") ?? []) {
        const { style, offsetWidth } = e as HTMLElement;
        const halb = offsetWidth / 2 + 8;
        const x = Math.max(halb, Math.min(breite - halb, gummi.nach.x));
        style.setProperty("--x", `${x}px`);
        style.setProperty("--y", `${y}px`);
      }
    }
    // Unter 13 pt schrumpft die Schrift langsamer als die Zeichnung.
    mal("schrift", {
      "font-size": 13 * faktor * Math.max(1, Math.min(1.3, 0.8 / sicht.zoom)),
    });
    const rollen = [ein, aus].some(
      (k) => schiene(k.length, groesse.current.hoehe).weg > 0,
    );
    el.toggleAttribute("data-rollt-hoch", rollen);
    el.dataset.zoom = String(Math.round(sicht.zoom * 100));
    el.dataset.sicht = `${Math.round(sicht.x)},${Math.round(sicht.y)},${sicht.zoom}`;
    gemalt.current = { plan, wege };
  };
  const maleRef = useRef(male);
  maleRef.current = male;

  // Nach jedem Render steht alles an seinem Ort, bevor es jemand sieht.
  useLayoutEffect(() => {
    const alle = new Map<string, Element[]>();
    for (const e of flaeche.current?.querySelectorAll("[data-mal]") ?? []) {
      const schluessel = e.getAttribute("data-mal") ?? "";
      alle.set(schluessel, [...(alle.get(schluessel) ?? []), e]);
    }
    elemente.current = alle;
    male();
  });

  const melde = useRef(onGroesse);
  melde.current = onGroesse;
  useLayoutEffect(() => {
    const element = flaeche.current;
    if (!element) return;
    const miss = () => {
      groesse.current = {
        breite: element.clientWidth,
        hoehe: element.clientHeight,
      };
      melde.current?.(groesse.current);
      maleRef.current();
    };
    miss();
    if (!window.ResizeObserver) return;
    const beobachter = new ResizeObserver(miss);
    beobachter.observe(element);
    return () => beobachter.disconnect();
  }, []);

  // Sonst wählt iOS beim Halten und Ziehen Text aus oder zeigt seine Lupe. Nur
  // nativ und nicht passiv geht das; der Ring und die Meldung brauchen Klicks.
  useEffect(() => {
    const element = flaeche.current;
    if (!element || statisch) return;
    const halte = (e: TouchEvent) => {
      if (e.target instanceof Element && e.target.closest("[data-eigen]")) {
        return;
      }
      e.preventDefault();
    };
    element.addEventListener("touchstart", halte, { passive: false });
    return () => element.removeEventListener("touchstart", halte);
  }, [statisch]);

  const langer = useGeste(
    () => true,
    (ausgang) => {
      if (ausgang.art === "langerDruck") onLang?.();
    },
  );

  useImperativeHandle(
    griff,
    () => ({
      male: () => maleRef.current(),
      plan: () => gemalt.current?.plan,
      leitungBei(p) {
        let beste: string | undefined;
        let weite = touch["wire-hit"] / 2;
        for (const [schluessel, weg] of gemalt.current?.wege ?? []) {
          const d = abstandZu(weg, p);
          if (d <= weite) {
            weite = d;
            beste = schluessel;
          }
        }
        return beste;
      },
    }),
    [],
  );

  const punkt = (e: PointerEvent): Punkt => {
    const rand = flaeche.current?.getBoundingClientRect();
    return {
      x: e.clientX - (rand?.left ?? 0),
      y: e.clientY - (rand?.top ?? 0),
    };
  };
  const fremd = (e: PointerEvent) =>
    statisch ||
    (e.target instanceof Element && e.target.closest("[data-eigen]") !== null);

  // --- Leitungen -----------------------------------------------------------
  const verzoegert = (tiefe: number): CSSProperties => ({
    transitionDelay: `calc(min(${tiefe} * var(--dauer-signal-step), var(--dauer-signal-max)))`,
  });
  // Das hervorgehobene Netz liegt oben, sonst eins über dem anderen: Der Hof
  // um jede Leitung trennt sie, wo sie sich kreuzen.
  const geordnet = [...netze].sort(
    ([a], [b]) => Number(a === netz) - Number(b === netz),
  );

  // --- Pins ----------------------------------------------------------------
  const pin = (
    p: { schluessel: string; belegt: boolean },
    name: string,
    anKachel = false,
  ) => {
    const aktiv = p.schluessel === gewaehlt || p.schluessel === gefangen;
    return (
      <g key={p.schluessel}>
        <circle
          className={stil.pin}
          data-mal={`pin:${p.schluessel}`}
          data-belegt={p.belegt || undefined}
          data-aktiv={aktiv || undefined}
        />
        {!statisch && (
          <circle
            className={stil.treffer}
            data-mal={`${anKachel ? "ziel" : "treffer"}:${p.schluessel}`}
            role="button"
            tabIndex={0}
            aria-label={name}
            aria-pressed={p.schluessel === gewaehlt}
            r={touch["pin-hit"] / 2}
            // Finger und Maus laufen über die Fläche; das hier ist VoiceOver.
            onClick={(e) => e.detail === 0 && onPin?.(p.schluessel)}
          />
        )}
      </g>
    );
  };

  const belegte = new Set(leitungen.flatMap((l) => [l.von, l.nach]));

  // --- Bausteine -----------------------------------------------------------
  const baustein = (b: TeilBild) => {
    const { breite, hoehe } = masse(b, faktor);
    const form = bausteinform(b.name, { breite, hoehe });
    const beschriftung = (p: PinBild, i: number, n: number, links: boolean) => {
      const y = pinHoehe(b, i, n);
      return (
        <g key={p.schluessel}>
          <text
            className={stil.text}
            x={links ? form.textLinks : breite - form.textRechts}
            y={!links && form.ausUnten ? y + 16 : y}
            textAnchor={links ? "start" : "end"}
            dominantBaseline="central"
            aria-hidden="true"
          >
            {p.text}
          </text>
          {links && form.hinein > 0 && (
            <line
              className={stil.umriss}
              x1={0}
              y1={y}
              x2={form.hinein - 3}
              y2={y}
            />
          )}
          {p.schild !== undefined && (
            <g data-lose={p.lose || undefined}>
              <line className={stil.stummel} x1={-14} y1={y} x2={0} y2={y} />
              <rect
                className={stil.schild}
                x={-12 - schildBreite(p.schild)}
                y={y - SCHILD_HOEHE / 2}
                width={schildBreite(p.schild)}
                height={SCHILD_HOEHE}
                rx={SCHILD_HOEHE / 2}
              />
              <text
                className={stil.text}
                x={-12 - schildBreite(p.schild) / 2}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                aria-hidden="true"
              >
                {p.schild}
              </text>
            </g>
          )}
        </g>
      );
    };
    return (
      <g key={b.id} data-mal={`teil:${b.id}`}>
        <g
          className={stil.koerper}
          data-gehoben={b.id === gehoben || undefined}
          data-gewaehlt={b.id === auswahl || b.id === neu || undefined}
          filter={b.id === gehoben ? `url(#${id}-schatten)` : undefined}
        >
          <rect
            className={stil.teil}
            data-teil={b.id}
            {...(statisch
              ? {}
              : {
                  role: "button",
                  tabIndex: 0,
                  "aria-pressed": b.id === auswahl,
                  "aria-label": t`Part ${bausteinName(teile, b.id)}`,
                  onClick: (e: { detail: number }) =>
                    e.detail === 0 && onBaustein?.(b.id),
                })}
            width={breite}
            height={hoehe}
            rx={8}
          />
          {form.stapel && (
            <path
              className={stil.umriss}
              d={form.umriss}
              transform="translate(4 -4)"
            />
          )}
          <path className={stil.umriss} d={form.umriss} />
          {form.linien && <path className={stil.linie} d={form.linien} />}
          {form.zeichen && (
            <text
              className={stil.zeichen}
              fontSize="1.2em"
              x={breite / 2}
              y={touch["part-head"] + (hoehe - touch["part-head"]) / 2 - 2}
              dominantBaseline="central"
              textAnchor="middle"
              aria-hidden="true"
            >
              {form.zeichen}
            </text>
          )}
          <text
            className={stil.name}
            fontSize="1.15em"
            x={breite / 2}
            y={touch["part-head"] / 2 - (form.stapel ? 3 : 0)}
            textAnchor="middle"
            dominantBaseline="central"
            aria-hidden="true"
          >
            {kuerze(b.name, breite - 8, ZEICHEN * 1.15 * faktor)}
          </text>
          {b.ein.map((p, i) => beschriftung(p, i, b.ein.length, true))}
          {b.aus.map((p, i) => beschriftung(p, i, b.aus.length, false))}
        </g>
      </g>
    );
  };

  const pinsVon = (b: TeilBild) =>
    [...b.ein, ...b.aus].map((p) =>
      pin(p, `${bausteinName(teile, b.id)}.${p.text}`),
    );
  // Was der Finger trägt, liegt mit seinen Pins über allem anderen.
  const oben = teile.find((b) => b.id === gehoben);
  const liegende = teile.filter((b) => b !== oben);

  // --- Kacheln -------------------------------------------------------------
  const zahl = (k: Kachel) => (k.breite > 1 ? k.text : k.wert) ?? "–";
  const wertAttr = (k: Kachel) =>
    k.breite > 1 || k.wert === undefined ? undefined : k.wert ? 1 : 0;
  const eingang = (k: Kachel) => (
    <button
      key={k.schluessel}
      type="button"
      className={stil.kachel}
      data-seite="ein"
      data-mal={`kachel:${k.schluessel}`}
      data-kachel={k.schluessel}
      data-wert={wertAttr(k)}
      data-gehoben={k.schluessel === gehoben || undefined}
      aria-label={k.breite > 1 ? t`Bus ${k.name}, value ${zahl(k)}` : k.name}
      aria-pressed={k.breite > 1 ? undefined : !!k.wert}
      // Auf der Fläche entscheidet die Geste; hier kommen VoiceOver, Tastatur
      // und der Spickzettel an, wo die Fläche keine Gesten kennt.
      onClick={(e) => (statisch || e.detail === 0) && onEingang?.(k.name)}
    >
      <span className={stil.kachelName}>{kuerze(k.name, 48)}</span>
      {k.breite > 1 ? (
        <span className={stil.zahl}>{zahl(k)}</span>
      ) : (
        <span className={stil.stellen} aria-hidden="true">
          <span data-an={!k.wert || undefined}>0</span>
          <span data-an={!!k.wert || undefined}>1</span>
        </span>
      )}
    </button>
  );
  const ausgang = (k: Kachel, tiefe: number) => (
    <div
      key={k.schluessel}
      className={stil.kachel}
      data-seite="aus"
      data-mal={`kachel:${k.schluessel}`}
      data-kachel={k.schluessel}
      data-wert={wertAttr(k)}
      data-gehoben={k.schluessel === gehoben || undefined}
      role="img"
      aria-label={
        k.wert === undefined
          ? t`Output ${k.name}`
          : t`Output ${k.name}, value ${zahl(k)}`
      }
      style={verzoegert(tiefe)}
    >
      <span className={stil.kachelName}>{kuerze(k.name, 48)}</span>
      <span className={stil.zahl}>{zahl(k)}</span>
    </div>
  );
  const tiefeAn = (schluessel: string) =>
    Math.max(
      0,
      ...leitungen.filter((l) => l.nach === schluessel).map((l) => l.tiefe),
    );

  return (
    <div className={stil.schaltplan}>
      {hinweis && <div className={stil.hinweis}>{hinweis}</div>}
      <div
        ref={flaeche}
        className={stil.flaeche}
        data-testid="schaltplan"
        data-statisch={statisch || undefined}
        data-gesperrt={gesperrt || undefined}
        data-verbindet={gewaehlt !== undefined || undefined}
        data-gedimmt={ueber ? "" : undefined}
        style={{ "--schiene": `${SCHIENE}px` } as CSSProperties}
        {...(statisch ? {} : langer)}
        onPointerDown={(e) => {
          if (fremd(e) || e.button !== 0) return;
          langer.onPointerDown(e);
          // Das Ziehen darf die Fläche verlassen.
          e.currentTarget.setPointerCapture?.(e.pointerId);
          onAb?.(e.pointerId, punkt(e));
        }}
        onPointerMove={(e) => {
          if (fremd(e)) return;
          langer.onPointerMove(e);
          onZug?.(e.pointerId, punkt(e), e.timeStamp);
        }}
        onPointerUp={(e) => {
          if (fremd(e)) return;
          langer.onPointerUp(e);
          onAuf?.(e.pointerId, punkt(e), e.timeStamp);
        }}
        onPointerCancel={(e) => {
          if (fremd(e)) return;
          langer.onPointerCancel();
          onAbbruch?.(e.pointerId);
        }}
      >
        <svg
          className={stil.bild}
          data-mal="schrift"
          role="group"
          aria-label={t`Schematic`}
        >
          <defs>
            <filter
              id={`${id}-schatten`}
              x="-20%"
              y="-20%"
              width="140%"
              height="160%"
            >
              <feDropShadow
                className={stil.schatten}
                dx={0}
                dy={6}
                stdDeviation={6}
              />
            </filter>
            <pattern
              data-mal="raster"
              id={`${id}-raster`}
              patternUnits="userSpaceOnUse"
              width={RASTER}
              height={RASTER}
            >
              <circle className={stil.raster} cx={1} cy={1} r={1} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${id}-raster)`} />
          {geordnet.map(([n, liste]) => (
            <g key={n} data-hervor={n === netz || undefined}>
              {liste.map((l) => (
                <path
                  key={l.id}
                  className={stil.hof}
                  data-mal={`leitung:${l.id}`}
                  data-gemeint={l.id === gemeint || undefined}
                />
              ))}
              {liste.map((l) => (
                <path
                  key={l.id}
                  className={stil.draht}
                  data-mal={`leitung:${l.id}`}
                  data-wert={l.wert}
                  data-bus={l.bus || undefined}
                  style={verzoegert(l.tiefe)}
                />
              ))}
              {liste.length > 1 && (
                <path
                  className={stil.knoten}
                  data-mal={`knoten:${n}`}
                  data-wert={liste[0].wert}
                  data-bus={liste[0].bus || undefined}
                  style={verzoegert(liste[0].tiefe)}
                />
              )}
            </g>
          ))}
          {liegende.map(baustein)}
          {leitungen.map(
            (l) =>
              l.text && (
                <text
                  key={l.id}
                  className={stil.bits}
                  data-mal={`bits:${l.id}`}
                  textAnchor="end"
                  dominantBaseline="central"
                  aria-hidden="true"
                >
                  {l.text}
                </text>
              ),
          )}
          {liegende.flatMap(pinsVon)}
          {oben && (
            <g>
              {baustein(oben)}
              {pinsVon(oben)}
            </g>
          )}
          <path className={stil.gummi} data-mal="gummi" />
        </svg>
        {/* Über der Zeichnung: Was hinausgeschoben ist, verschwindet darunter. */}
        <div className={stil.schiene} data-seite="ein" />
        <div className={stil.schiene} data-seite="aus" />
        {ein.map(eingang)}
        {aus.map((k) => ausgang(k, tiefeAn(k.schluessel)))}
        <svg className={stil.kachelPins} role="group">
          <title>{t`Inputs and outputs`}</title>
          {ein.map((k) =>
            pin(
              { schluessel: k.schluessel, belegt: belegte.has(k.schluessel) },
              t`Input ${k.name}, connection`,
              true,
            ),
          )}
          {aus.map((k) =>
            pin(
              { schluessel: k.schluessel, belegt: belegte.has(k.schluessel) },
              t`Output ${k.name}, connection`,
              true,
            ),
          )}
        </svg>
        {leer && <div className={stil.leer}>{leer}</div>}
        {sprechblase && (
          <div
            className={stil.blase}
            data-mal="blase"
            aria-hidden="true"
            // Wächst wie die Zeichnung, höchstens 1,35-fach.
            style={{ fontSize: 15 * faktor, lineHeight: 1.4 }}
          >
            {sprechblase}
          </div>
        )}
        {meldung && (
          <div
            {...karteAttr("hinweis", { zusatz: stil.meldung })}
            data-eigen=""
            role="status"
          >
            {meldung}
          </div>
        )}
        {ueber && (
          <div className={stil.ueber} data-eigen="">
            {ueber}
          </div>
        )}
      </div>
      {leiste && <div className={stil.leiste}>{leiste}</div>}
    </div>
  );
}
