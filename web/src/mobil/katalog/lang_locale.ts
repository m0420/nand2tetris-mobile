// Test-Locale „lang“ (framework.md 9.2): aus dem englischen Katalog abgeleitete
// Texte, mindestens 40 % länger und mit einem Wort von 24 Zeichen je Satz. Nur
// Tests und der Katalog laden sie, nie die App. scripts/lang_locale.mjs lädt
// diese Datei direkt in Node, deshalb nur Typ-Importe und löschbare Syntax.
import type { I18n, Messages } from "@lingui/core";

/** Enthält das Merkwort LANGLANGLANG, das im iOS-Build nicht vorkommen darf. */
export const LANGWORT = "LANGLANGLANGlanglanglang";
const FUELLWORT = " länger";
const FAKTOR = 1.4;

type Nachricht = Messages[string];

// Der feste Text ohne Platzhalter; bei Plural und Auswahl der längste Zweig.
function festerText(nachricht: Nachricht): string {
  if (typeof nachricht === "string") return nachricht;
  return nachricht
    .map((teil) => {
      if (typeof teil === "string") return teil;
      const zweige = teil[2];
      if (typeof zweige !== "object" || zweige === null) return "";
      return Object.values(zweige)
        .filter((zweig): zweig is Nachricht => typeof zweig === "object")
        .map(festerText)
        .reduce((a, b) => (b.length > a.length ? b : a), "");
    })
    .join("");
}

// Der Zusatz steht am Ende, also außerhalb aller Platzhalter und Tags.
function verlaengere(nachricht: Nachricht): Nachricht {
  const text = festerText(nachricht);
  const saetze = text.split(/[.!?…]+(?=\s|<|$)/).filter((s) => s.trim()).length;
  let zusatz = ` ${LANGWORT}`.repeat(Math.max(saetze, 1));
  const fehlt = Math.ceil(text.length * FAKTOR) - text.length - zusatz.length;
  if (fehlt > 0) {
    zusatz += FUELLWORT.repeat(Math.ceil(fehlt / FUELLWORT.length));
  }
  return typeof nachricht === "string"
    ? nachricht + zusatz
    : [...nachricht, zusatz];
}

export function langKatalog(englisch: Messages): Messages {
  return Object.fromEntries(
    Object.entries(englisch).map(([id, nachricht]) => [
      id,
      verlaengere(nachricht),
    ]),
  );
}

/** Lädt und aktiviert die Test-Locale. `i18n.activate("en")` schaltet zurück. */
export function aktiviereLang(i18n: I18n, englisch: Messages) {
  i18n.load("lang", langKatalog(englisch));
  // "lang" ist kein BCP-47-Tag; Intl (Plural, Zahlen) bekommt "en".
  i18n.activate("lang", ["en"]);
}
