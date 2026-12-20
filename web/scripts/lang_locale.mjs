// Gibt die Test-Locale „lang“ als JSON aus (Nachrichten-ID → Text), abgeleitet
// aus dem englischen Katalog. Aufruf: npm run lang -w web. Geschrieben wird
// nichts in die App; Tests nutzen aktiviereLang() aus derselben Quelle.
import { getCatalogs } from "@lingui/cli/api";
import { getConfig } from "@lingui/conf";
import { setupI18n } from "@lingui/core";
import { compileMessage } from "@lingui/message-utils/compileMessage";
import { aktiviereLang } from "../src/mobil/katalog/lang_locale.ts";

const config = getConfig();
const englisch = {};
for (const catalog of await getCatalogs(config)) {
  await catalog.make({ orderBy: config.orderBy, clean: true });
  for (const [id, eintrag] of Object.entries(await catalog.read("en"))) {
    englisch[id] = compileMessage(eintrag.translation || eintrag.message || id);
  }
}

const i18n = setupI18n();
aktiviereLang(i18n, englisch);
// Ohne Werte bleiben Platzhalter leer und Plurale zeigen den Zweig "other".
const texte = Object.fromEntries(
  Object.keys(englisch).map((id) => [id, i18n._(id)]),
);
process.stdout.write(`${JSON.stringify(texte, null, 2)}\n`);
