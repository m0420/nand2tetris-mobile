import { type Messages, setupI18n } from "@lingui/core";
import { compileMessage } from "@lingui/message-utils/compileMessage";
import { messages } from "../../locales";
import { aktiviereLang, LANGWORT } from "./lang_locale";

// Gemessen wird, was Lingui wirklich ausgibt, nicht die Katalogstruktur.
function beide(englisch: Messages) {
  const en = setupI18n({ locale: "en", messages: { en: englisch } });
  const lang = setupI18n();
  aktiviereLang(lang, englisch);
  return { en, lang };
}

function pruefe(englisch: Messages, werte: Record<string, unknown> = {}) {
  const { en, lang } = beide(englisch);
  const zuKurz = Object.keys(englisch).filter((id) => {
    const quelle = en._(id, werte);
    const lange = lang._(id, werte);
    return lange.length < 1.4 * quelle.length || !/\S{24,}/.test(lange);
  });
  expect(zuKurz).toEqual([]);
}

const kompiliert = (texte: Record<string, string>): Messages =>
  Object.fromEntries(
    Object.entries(texte).map(([id, text]) => [id, compileMessage(text)]),
  );

const woerter = (text: string) => text.split(LANGWORT).length - 1;

describe("lang_locale", () => {
  it("verlängert jeden Text des englischen Katalogs", () => {
    expect(Object.keys(messages.en).length).toBeGreaterThan(50);
    pruefe(messages.en);
  });

  it("verlängert Plural, Platzhalter und Tags in jedem Zweig", () => {
    const englisch = kompiliert({
      plural:
        "{count, plural, one {# chip is still missing in this project} other {# chips}}",
      name: "Open {name}",
      tags: "Read <0>the book</0> before you start.",
      lang: "a".repeat(200),
    });
    for (const count of [1, 5]) pruefe(englisch, { count, name: "Xor" });
    expect(beide(englisch).lang._("name", { name: "Xor" })).toMatch(
      /^Open Xor /,
    );
  });

  it("setzt je Satz ein langes Wort ein", () => {
    const { lang } = beide(
      kompiliert({ eins: "Run", drei: "Done. Try again! Really?" }),
    );
    expect(woerter(lang._("eins"))).toBe(1);
    expect(woerter(lang._("drei"))).toBe(3);
  });

  it("hat ein Merkwort und ein Wort von 24 Zeichen", () => {
    expect(LANGWORT).toContain("LANGLANGLANG");
    expect(LANGWORT).toHaveLength(24);
  });
});
