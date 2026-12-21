// Die Zeichnung des Schaltplans (kapitel-1.md 2.4): Raster, Bausteine, Drähte,
// Anschlüsse, Lupe und die Eingangstaster darüber. Sie rechnet nichts: Lagen und
// Führung kommen fertig herein, Zeiger gehen als Punkte auf der Fläche hinaus.
import { useLingui } from "@lingui/react/macro";
import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from "react";
import { useGeste } from "../ebenen/use_geste";
import { touch } from "../theme/touch";
import { EingangsTaste } from "./eingangs_taste";
import stil from "./schaltbild.module.css";

export interface Punkt {
  x: number;
  y: number;
}

interface Kasten extends Punkt {
  breite: number;
  hoehe: number;
}

export interface Anschlusspunkt extends Punkt {
  name: string;
  netz: number | null;
}

interface Schild {
  netz: number;
  text: string;
  kasten: Kasten;
}

/** Passt strukturell auf `Bild` aus der Leitungsführung. */
export interface Zeichnung {
  bausteine: (Kasten & {
    id: string;
    name: string;
    pins: (Anschlusspunkt & { seite: "links" | "rechts"; breite: number })[];
  })[];
  anschluesse: (Kasten & {
    art: "eingang" | "ausgang";
    pin: Anschlusspunkt & { breite: number };
  })[];
  segmente: { netz: number; von: Punkt; bis: Punkt }[];
  punkte: (Punkt & { netz: number })[];
  farben: (number | null)[];
  schilder: Schild[];
  fahnen: Schild[];
  konstanten: Schild[];
  marken: { text: string; kasten: Kasten }[];
}

/** Wie ein Netz aussieht. `wert: null`: ohne Simulation. */
export interface Netzbild {
  wert: 0 | 1 | null;
  bus: boolean;
  /** Stufen hinter den Eingängen, für die Verzögerung der Signale. */
  tiefe: number;
}

export interface Taster {
  name: string;
  wert: number;
  fest: boolean;
  breite: number;
  onDruecke: () => void;
  onLasseLos: () => void;
  onAbbruch: () => void;
  onKippe: () => void;
  /** Ein Bus stellt sich im Reiter „Pins“. */
  onBus: () => void;
}

export const pinSchluessel = (teil: string | null, pin: string) =>
  `${teil ?? ""}:${pin}`;

/** „Nand“, bei mehreren gleichen „Nand 2“: für VoiceOver und die Liste. */
export function bausteinName(
  bausteine: readonly { id: string; name: string }[],
  id: string,
): string {
  const name = bausteine.find((b) => b.id === id)?.name ?? "";
  const gleiche = bausteine.filter((b) => b.name === name);
  return gleiche.length > 1
    ? `${name} ${gleiche.findIndex((b) => b.id === id) + 1}`
    : name;
}

export interface SchaltbildProps {
  zeichnung: Zeichnung;
  sicht: Punkt & { zoom: number };
  netze: readonly Netzbild[];
  /** Werte der Chip-Ausgänge; fehlt einer, gilt „ohne Simulation“. */
  ausgaenge: ReadonlyMap<string, number>;
  taster: readonly Taster[];
  /** Schriftgröße der Beschriftungen in Weltkoordinaten. */
  schrift: number;
  /** Anschluss, von dem gerade verdrahtet wird, und der gefangene. */
  gewaehlt?: string;
  gefangen?: string;
  /** Hervorgehobenes Netz. */
  netz?: number;
  /** Wert eines inneren Drahts, als Zahl am Tipp-Punkt. */
  wertMarke?: Punkt & { text: string };
  gummi?: { von: Punkt; nach: Punkt };
  /** Gewählter Baustein; die Leiste zeigt seine Aktionen. */
  teil?: string;
  /** Der Baustein, den ein Finger gerade zieht: Er hebt sich ab. */
  gehoben?: string;
  /** Eben hinzugefügt: kurz hervorgehoben. */
  neu?: string;
  lupe?: { finger: Punkt; ort: Punkt };
  gesperrt?: boolean;
  /** Hinweiszeile über der Fläche und Leiste darunter. */
  hinweis?: ReactNode;
  leiste?: ReactNode;
  onGroesse?: (breite: number, hoehe: number) => void;
  onAb?: (finger: number, punkt: Punkt) => void;
  onZug?: (finger: number, punkt: Punkt) => void;
  onAuf?: (finger: number, punkt: Punkt, zeit: number) => void;
  onAbbruch?: (finger: number) => void;
  /** Langer Druck auf einen Baustein, ohne dass der Finger losgelassen hat. */
  onLang?: (id: string) => void;
  /** VoiceOver öffnet das Menü eines Bausteins. */
  onBausteinMenue?: (id: string) => void;
  /** VoiceOver wählt einen Anschluss. */
  onPin?: (schluessel: string) => void;
}

/** Kürzt mit „…“, was breiter als `breite` würde (Näherung je Zeichen). */
const kuerze = (text: string, breite: number, schrift: number) => {
  const zeichen = Math.max(2, Math.floor(breite / (schrift * 0.55)));
  return text.length <= zeichen ? text : `${text.slice(0, zeichen - 1)}…`;
};

export function Schaltbild({
  zeichnung,
  sicht,
  netze,
  ausgaenge,
  taster,
  schrift,
  gewaehlt,
  gefangen,
  netz,
  wertMarke,
  gummi,
  teil: auswahl,
  gehoben,
  neu,
  lupe,
  gesperrt,
  hinweis,
  leiste,
  onGroesse,
  onAb,
  onZug,
  onAuf,
  onAbbruch,
  onLang,
  onBausteinMenue,
  onPin,
}: SchaltbildProps) {
  const { t } = useLingui();
  const id = useId();
  const flaeche = useRef<HTMLDivElement>(null);
  const melde = useRef(onGroesse);
  melde.current = onGroesse;

  useEffect(() => {
    const element = flaeche.current;
    if (!element) return;
    const miss = () =>
      melde.current?.(element.clientWidth, element.clientHeight);
    miss();
    if (!window.ResizeObserver) return;
    const beobachter = new ResizeObserver(miss);
    beobachter.observe(element);
    return () => beobachter.disconnect();
  }, []);

  // Sonst wählt iOS beim Halten und Ziehen Text aus oder zeigt seine Lupe. Nur
  // nativ und nicht passiv geht das; die Taster brauchen ihre Klicks.
  useEffect(() => {
    const element = flaeche.current;
    if (!element) return;
    const halte = (e: TouchEvent) => {
      if (e.target instanceof Element && e.target.closest("[data-eigen]")) {
        return;
      }
      e.preventDefault();
    };
    element.addEventListener("touchstart", halte, { passive: false });
    return () => element.removeEventListener("touchstart", halte);
  }, []);

  const langer = useGeste(
    (ziel) => ziel.closest("[data-teil]") !== null,
    (ausgang, ziel) => {
      const teil = ziel.closest<SVGElement>("[data-teil]")?.dataset.teil;
      if (ausgang.art === "langerDruck" && teil) onLang?.(teil);
    },
  );

  const punkt = (e: PointerEvent): Punkt => {
    const rand = flaeche.current?.getBoundingClientRect();
    return {
      x: e.clientX - (rand?.left ?? 0),
      y: e.clientY - (rand?.top ?? 0),
    };
  };
  // Die Taster bedienen sich selbst.
  const eigen = (e: PointerEvent) =>
    e.target instanceof Element && e.target.closest("[data-eigen]") !== null;

  const delay = (n: number): CSSProperties => ({
    transitionDelay: `calc(min(${netze[n]?.tiefe ?? 0} * var(--dauer-signal-step), var(--dauer-signal-max)))`,
  });
  const art = (n: number | null) => {
    const bild = n === null ? undefined : netze[n];
    return {
      "data-wert": bild && !bild.bus ? (bild.wert ?? undefined) : undefined,
      "data-farbe": n === null ? undefined : (zeichnung.farben[n] ?? undefined),
      "data-bus": bild?.bus || undefined,
      "data-hervor": (n !== null && n === netz) || undefined,
    };
  };
  const linie = (n: number | null, von: Punkt, bis: Punkt, key: string) => (
    <line
      key={key}
      className={stil.draht}
      {...art(n)}
      style={n === null ? undefined : delay(n)}
      x1={von.x}
      y1={von.y}
      x2={bis.x}
      y2={bis.y}
    />
  );
  const text = (
    x: number,
    y: number,
    inhalt: string,
    anker: "start" | "middle" | "end",
    klasse = stil.text,
    groesse = schrift,
  ) => (
    <text
      className={klasse}
      x={x}
      y={y}
      textAnchor={anker}
      dominantBaseline="central"
      fontSize={groesse}
      aria-hidden="true"
    >
      {inhalt}
    </text>
  );
  const pin = (teil: string | null, p: Anschlusspunkt, name: string) => {
    const schluessel = pinSchluessel(teil, p.name);
    const aktiv = schluessel === gewaehlt || schluessel === gefangen;
    return (
      <g key={schluessel + p.y}>
        <circle
          className={stil.pin}
          data-belegt={p.netz !== null || undefined}
          data-aktiv={aktiv || undefined}
          cx={p.x}
          cy={p.y}
          r={(aktiv ? touch["pin-dot-active"] : touch["pin-dot"]) / 2}
        />
        <circle
          className={stil.treffer}
          role="button"
          tabIndex={0}
          aria-label={name}
          aria-pressed={schluessel === gewaehlt}
          cx={p.x}
          cy={p.y}
          r={touch["pin-hit"] / 2 / sicht.zoom}
          // Finger und Maus laufen über die Fläche; das hier ist VoiceOver.
          onClick={(e) => e.detail === 0 && onPin?.(schluessel)}
        />
      </g>
    );
  };

  const schild = (s: Schild, klasse: string, key: string) => (
    <g key={key} data-netz={s.netz}>
      <rect
        className={klasse}
        {...art(s.netz)}
        x={s.kasten.x}
        y={s.kasten.y}
        width={s.kasten.breite}
        height={s.kasten.hoehe}
        rx={4}
      />
      {text(
        s.kasten.x + s.kasten.breite / 2,
        s.kasten.y + s.kasten.hoehe / 2,
        kuerze(s.text, s.kasten.breite, schrift),
        "middle",
      )}
    </g>
  );

  const bausteine = zeichnung.bausteine;
  const io = touch["io-size"] / 2;
  const mitte = (a: Zeichnung["anschluesse"][number]) =>
    a.pin.x + (a.art === "eingang" ? -1 : 1) * touch["io-stub"];
  const raster = 16 * sicht.zoom;

  return (
    <div className={stil.schaltplan}>
      {hinweis && <div className={stil.hinweis}>{hinweis}</div>}
      <div
        ref={flaeche}
        className={stil.flaeche}
        data-testid="schaltplan"
        data-zoom={Math.round(sicht.zoom * 100)}
        data-sicht={`${Math.round(sicht.x)},${Math.round(sicht.y)},${sicht.zoom}`}
        data-gesperrt={gesperrt || undefined}
        {...langer}
        onPointerDown={(e) => {
          if (eigen(e) || e.button !== 0) return;
          langer.onPointerDown(e);
          // Das Ziehen darf die Fläche verlassen.
          e.currentTarget.setPointerCapture?.(e.pointerId);
          onAb?.(e.pointerId, punkt(e));
        }}
        onPointerMove={(e) => {
          if (eigen(e)) return;
          langer.onPointerMove(e);
          onZug?.(e.pointerId, punkt(e));
        }}
        onPointerUp={(e) => {
          if (eigen(e)) return;
          langer.onPointerUp(e);
          onAuf?.(e.pointerId, punkt(e), e.timeStamp);
        }}
        onPointerCancel={(e) => {
          if (eigen(e)) return;
          langer.onPointerCancel();
          onAbbruch?.(e.pointerId);
        }}
      >
        <svg className={stil.bild} role="group" aria-label={t`Schematic`}>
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
              id={`${id}-raster`}
              patternUnits="userSpaceOnUse"
              x={sicht.x}
              y={sicht.y}
              width={raster}
              height={raster}
            >
              <circle className={stil.raster} cx={1} cy={1} r={1} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${id}-raster)`} />
          <g
            id={`${id}-bild`}
            transform={`translate(${sicht.x} ${sicht.y}) scale(${sicht.zoom})`}
          >
            {zeichnung.segmente.map((s, i) =>
              linie(s.netz, s.von, s.bis, `s${i}`),
            )}
            {zeichnung.anschluesse.map((a) =>
              linie(
                a.pin.netz,
                a.pin,
                { x: mitte(a), y: a.pin.y },
                `stummel-${a.art}-${a.pin.name}`,
              ),
            )}
            {zeichnung.punkte.map((p) => (
              <circle
                key={`p${p.x},${p.y}`}
                className={stil.abzweig}
                {...art(p.netz)}
                cx={p.x}
                cy={p.y}
                r={3}
              />
            ))}
            {bausteine.map((b) => (
              <g
                key={b.id}
                className={stil.baustein}
                data-gehoben={b.id === gehoben || undefined}
                data-neu={b.id === neu || undefined}
                filter={b.id === gehoben ? `url(#${id}-schatten)` : undefined}
              >
                <rect
                  className={stil.teil}
                  data-teil={b.id}
                  data-gewaehlt={b.id === auswahl || undefined}
                  aria-pressed={b.id === auswahl}
                  role="button"
                  tabIndex={0}
                  aria-label={t`Part ${bausteinName(bausteine, b.id)}`}
                  x={b.x}
                  y={b.y}
                  width={b.breite}
                  height={b.hoehe}
                  rx={6}
                  onClick={(e) => e.detail === 0 && onBausteinMenue?.(b.id)}
                />
                {text(
                  b.x + b.breite / 2,
                  b.y + schrift * 0.9,
                  kuerze(b.name, b.breite - 8, schrift * 1.25),
                  "middle",
                  stil.name,
                  schrift * 1.25,
                )}
                {b.pins.map((p) => (
                  <g key={`${p.seite}${p.y}`}>
                    {text(
                      p.seite === "links" ? p.x + 8 : p.x - 8,
                      p.y,
                      kuerze(p.name, b.breite / 2 - 8, schrift),
                      p.seite === "links" ? "start" : "end",
                    )}
                  </g>
                ))}
              </g>
            ))}
            {zeichnung.anschluesse
              .filter((a) => a.art === "ausgang")
              .map((a) => {
                const wert = ausgaenge.get(a.pin.name);
                const x = mitte(a);
                return (
                  <g
                    key={a.pin.name}
                    role="img"
                    aria-label={
                      wert === undefined
                        ? t`Output ${a.pin.name}`
                        : t`Output ${a.pin.name}, value ${wert}`
                    }
                  >
                    <circle
                      className={stil.ausgang}
                      data-wert={a.pin.breite > 1 ? undefined : wert}
                      cx={x}
                      cy={a.pin.y}
                      r={io}
                    />
                    {text(
                      x,
                      a.pin.y - schrift / 2,
                      kuerze(a.pin.name, 2 * io, schrift),
                      "middle",
                    )}
                    {text(
                      x,
                      a.pin.y + schrift / 2,
                      kuerze(String(wert ?? "–"), 2 * io, schrift),
                      "middle",
                      stil.name,
                    )}
                  </g>
                );
              })}
            {zeichnung.marken.map((m) => (
              <g key={`m${m.kasten.x},${m.kasten.y}`}>
                {text(
                  m.kasten.x + m.kasten.breite / 2,
                  m.kasten.y + m.kasten.hoehe / 2,
                  m.text,
                  "middle",
                )}
              </g>
            ))}
            {zeichnung.schilder.map((s, i) => schild(s, stil.schild, `n${i}`))}
            {zeichnung.fahnen.map((s, i) => schild(s, stil.fahne, `f${i}`))}
            {zeichnung.konstanten.map((s, i) =>
              schild(s, stil.schild, `k${i}`),
            )}
            {zeichnung.anschluesse.map((a) =>
              pin(
                null,
                a.pin,
                a.art === "eingang"
                  ? t`Input ${a.pin.name}, connection`
                  : t`Output ${a.pin.name}, connection`,
              ),
            )}
            {bausteine.flatMap((b) =>
              b.pins.map((p) =>
                pin(b.id, p, `${bausteinName(bausteine, b.id)}.${p.name}`),
              ),
            )}
            {gummi && (
              <line
                className={stil.gummi}
                x1={gummi.von.x}
                y1={gummi.von.y}
                x2={gummi.nach.x}
                y2={gummi.nach.y}
              />
            )}
            {wertMarke && (
              <g role="status">
                <rect
                  className={stil.schild}
                  x={wertMarke.x - 12}
                  y={wertMarke.y - 28}
                  width={24}
                  height={20}
                  rx={4}
                />
                <text
                  className={stil.name}
                  x={wertMarke.x}
                  y={wertMarke.y - 18}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={schrift}
                >
                  {wertMarke.text}
                </text>
              </g>
            )}
          </g>
          {lupe && (
            <g aria-hidden="true">
              <clipPath id={`${id}-lupe`}>
                <circle
                  cx={lupe.ort.x}
                  cy={lupe.ort.y}
                  r={touch["loupe-size"] / 2}
                />
              </clipPath>
              <g clipPath={`url(#${id}-lupe)`}>
                <rect className={stil.glas} width="100%" height="100%" />
                <use
                  href={`#${id}-bild`}
                  transform={`translate(${lupe.ort.x} ${lupe.ort.y}) scale(${touch["loupe-zoom"]}) translate(${-lupe.finger.x} ${-lupe.finger.y})`}
                />
              </g>
              <circle
                className={stil.ring}
                cx={lupe.ort.x}
                cy={lupe.ort.y}
                r={touch["loupe-size"] / 2}
              />
            </g>
          )}
        </svg>
        {zeichnung.anschluesse
          .filter((a) => a.art === "eingang")
          .map((a) => {
            const taste = taster.find((e) => e.name === a.pin.name);
            if (!taste) return null;
            // Bei jedem Zoom mindestens 44 pt.
            const groesse = Math.max(
              touch["target-min"],
              touch["io-size"] * sicht.zoom,
            );
            return (
              <div
                key={a.pin.name}
                className={stil.taster}
                data-eigen=""
                style={{
                  left: mitte(a) * sicht.zoom + sicht.x - groesse / 2,
                  top: a.pin.y * sicht.zoom + sicht.y - groesse / 2,
                  width: groesse,
                  height: groesse,
                }}
              >
                {taste.breite > 1 ? (
                  <button
                    type="button"
                    className={stil.bus}
                    aria-label={t`Set bus ${taste.name} in Pins`}
                    onClick={taste.onBus}
                  >
                    <span>{taste.name}</span>
                    <span>{taste.wert}</span>
                  </button>
                ) : (
                  <EingangsTaste
                    name={taste.name}
                    wert={taste.wert}
                    fest={taste.fest}
                    onDruecke={taste.onDruecke}
                    onLasseLos={taste.onLasseLos}
                    onAbbruch={taste.onAbbruch}
                    onKippe={taste.onKippe}
                    rund
                  />
                )}
              </div>
            );
          })}
      </div>
      {leiste && <div className={stil.leiste}>{leiste}</div>}
    </div>
  );
}
