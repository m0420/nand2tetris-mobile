/**
 * Die URL spiegelt die Navigation, damit Neuladen und Deep Links funktionieren.
 * Sie ist nie die Quelle: Sie wird beim Start einmal gelesen und danach nur
 * ersetzt, sodass kein Browser-Verlauf entsteht.
 *
 * `<basis><tab>/<art>/<parameter>/…`, die Stapel der anderen Tabs als Query:
 * `/bauen/platine/01/werkbank/Not?lernen=einheit%2F3`.
 */
import {
  type Bildschirm,
  bildschirm,
  legeAuf,
  type NavZustand,
  startZustand,
  TABS,
  type Tab,
  UNTER_ARTEN,
  type UnterArt,
} from "./modell";

const BASIS = import.meta.env.BASE_URL;

// Kein Punkt im Pfad: Capacitor hielte `einheit/1.4` beim Neuladen für eine
// Datei, und `.` oder `..` kürzt der Browser weg.
const kodiere = (text: string) =>
  encodeURIComponent(text).replaceAll("~", "%7E").replaceAll(".", "~");

/** Leer, wenn der Abschnitt nicht zu lesen ist. */
function dekodiere(abschnitt: string): string {
  try {
    return decodeURIComponent(abschnitt.replaceAll("~", "."));
  } catch {
    return "";
  }
}

const abschnitte = (stapel: readonly Bildschirm[]) =>
  stapel.flatMap((b) =>
    b.parameter === undefined ? [] : [b.art, kodiere(b.parameter)],
  );

const istTab = (text: string): text is Tab =>
  (TABS as readonly string[]).includes(text);

const istUnterArt = (text: string): text is UnterArt =>
  (UNTER_ARTEN as readonly string[]).includes(text);

/** Liest Paare `art/parameter`, bis eines ungültig ist. */
function liesStapel(
  wurzel: readonly Bildschirm[],
  teile: string[],
): readonly Bildschirm[] {
  let stapel = wurzel;
  for (let i = 0; i + 1 < teile.length; i += 2) {
    const art = teile[i];
    const parameter = dekodiere(teile[i + 1]);
    if (!istUnterArt(art) || !parameter) break;
    stapel = legeAuf(stapel, bildschirm(art, parameter));
  }
  return stapel;
}

export function urlAus(zustand: NavZustand, basis = BASIS): string {
  const pfad = [zustand.tab, ...abschnitte(zustand.stapel[zustand.tab])];
  const andere = new URLSearchParams(
    TABS.filter(
      (tab) => tab !== zustand.tab && zustand.stapel[tab].length > 1,
    ).map((tab) => [tab, abschnitte(zustand.stapel[tab]).join("/")]),
  ).toString();
  return `${basis}${pfad.join("/")}${andere && `?${andere}`}`;
}

/** `null`, wenn die URL keine Navigation enthält, etwa beim nackten Start. */
export function zustandAus(url: string, basis = BASIS): NavZustand | null {
  const { pathname, searchParams } = new URL(url, "http://localhost");
  if (!pathname.startsWith(basis)) return null;
  const [aktiv, ...teile] = pathname.slice(basis.length).split("/");
  if (!istTab(aktiv)) return null;

  const zustand = startZustand();
  zustand.tab = aktiv;
  for (const tab of TABS) {
    zustand.stapel[tab] = liesStapel(
      zustand.stapel[tab],
      tab === aktiv ? teile : (searchParams.get(tab)?.split("/") ?? []),
    );
  }
  return zustand;
}

export function spiegle(zustand: NavZustand, basis = BASIS): void {
  history.replaceState(history.state, "", urlAus(zustand, basis));
}
