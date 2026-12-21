import {
  FileSystem,
  ObjectFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { Err, isErr } from "@davidsouther/jiffies/result.ts";
import { i18n } from "@lingui/core";
import { parse } from "@nand2tetris/simulator/chip/builder.js";
import { fehlertext, kern, stelle, zeileAus } from "./fehlertexte";

const hdl = (parts: string) => `CHIP Xor {
    IN a, b;
    OUT out;
    PARTS:
    ${parts}
}`;

/** Ein Beispiel je Meldung, die Kapitel 1 erreichen kann: HDL → Randnotiz. */
const faelle: [string, string][] = [
  [hdl("Not(in=a, out=out)"), "A `;` is missing here."],
  [
    hdl("Nto(in=a, out=out);"),
    "There is no part called `Nto`. Part + lists them all.",
  ],
  [hdl("Not(x=a, out=out);"), "`x` is not a *pin* of this part."],
  [
    hdl("Not16(in=a, out=out);"),
    "Widths differ: `in` is 16 bits, `a` is 1 bit.",
  ],
  [
    hdl("Not(in=a, out=out); Not(in=b, out=out);"),
    "`out` is written in two places.",
  ],
  [hdl("Not(in=b, out=a);"), "`a` is an input and cannot be written."],
  [
    hdl("Not(in=a, out=w1); Not(in=b, out=w1);"),
    "Wire `w1` is already written elsewhere.",
  ],
  [hdl("Not(in=w2, out=out);"), "Wire `w2` is never written."],
  [hdl("Not(in=w, out=w);"), "This wire loops back on itself."],
  [
    hdl("Not(in=x, out=y); Not(in=y, out=x);"),
    "This wire loops back on itself.",
  ],
  [hdl("Xor(a=a, b=b, out=out);"), "`Xor` cannot contain itself."],
  [
    "CHIP Xr { IN a; OUT out; PARTS: }",
    "The name after `CHIP` must be `Xor`, like the file.",
  ],
  [
    hdl("Not(in=a[1..0], out=out);"),
    "In a *bus* range the first index cannot be larger than the last.",
  ],
  [
    hdl("Not(in=a[3], out=out);"),
    "The index is past the end: `a` is 1 bit wide.",
  ],
  [
    hdl("Not(in=a, out=w); Not(in=w[0], out=out);"),
    "Wire `w` is internal and cannot take an index.",
  ],
  [
    hdl("Not(in=a, out=true);"),
    "`true` and `false` are constants and cannot be written.",
  ],
  [
    hdl("Not(in=true[0], out=out);"),
    "The constants `true` and `false` cannot take an index.",
  ],
  [hdl("Not(in=True, out=out);"), "`true` must be written in lower case."],
  [
    hdl("Not(in=out, out=w);"),
    "An output of this *chip* cannot be used as an input.",
  ],
];

const notiz = (meldung: string) => {
  const text = fehlertext(meldung, "Xor");
  return typeof text === "string" ? text : i18n._(text);
};

describe("fehlertexte", () => {
  it.each(faelle)("übersetzt die Meldung zu %j", async (code, erwartet) => {
    const fs = new FileSystem(new ObjectFileSystemAdapter({}));
    const chip = await parse(code, "/", "Xor", fs);
    if (!isErr(chip)) throw new Error("kein Fehler");
    expect(notiz(Err(chip).message)).toBe(erwartet);
  });

  it("fällt bei unbekanntem Text auf das Original zurück", () => {
    expect(notiz("Line 3: something new")).toBe("something new");
  });

  it("liest die Zeile aus der Meldung", () => {
    expect(zeileAus("Line 14: Wrong chip name")).toBe(14);
    expect(zeileAus("Wrong chip name")).toBeUndefined();
    expect(kern("Line 14: Wrong chip name")).toBe("Wrong chip name");
  });
});

describe("stelle", () => {
  const fehler = async (text: string) => {
    const fs = new FileSystem(new ObjectFileSystemAdapter({}));
    const geparst = await parse(text, undefined, "Xor", fs);
    if (!isErr(geparst)) throw new Error("kein Fehler");
    return Err(geparst);
  };

  it("legt ein fehlendes Semikolon an das Ende der Anweisung", async () => {
    const text = hdl("Not(in=a, out=out) // fertig\n    /* und */");
    const meldung = await fehler(text);

    expect(meldung.span?.line).toBeGreaterThan(5);
    expect(stelle(meldung, text)).toEqual({
      start: text.indexOf(")"),
      end: text.indexOf(")") + 1,
      line: 5,
    });
  });

  it("legt jedes fehlende Token an das Ende der vorigen Zeile", async () => {
    // Der Kern meldet die `}` in Zeile 6; es fehlt `)` und `;` in Zeile 5.
    const offen = hdl("Not(in=a, out=out");
    const meldung = await fehler(offen);
    expect(meldung.span?.line).toBe(6);
    expect(stelle(meldung, offen)).toEqual({
      start: offen.indexOf("out=out") + 6,
      end: offen.indexOf("out=out") + 7,
      line: 5,
    });

    // Auch eine offene Zeile im Kopf der Anweisung, mit Kommentar dazwischen.
    const halb = hdl("Not(in=a, // hier\n    ");
    const halbMeldung = await fehler(halb);
    expect(stelle(halbMeldung, halb)?.line).toBe(5);
  });

  it("markiert in derselben Zeile das Token, das nicht passt", async () => {
    const text = hdl("Not(in=a out=out);");
    const meldung = await fehler(text);
    const stelleDesTokens = stelle(meldung, text);
    expect(stelleDesTokens?.line).toBe(5);
    expect(text.slice(stelleDesTokens?.start, stelleDesTokens?.end)).toBe(
      "out",
    );
  });

  it("lässt andere Stellen, wo der Kern sie meldet", async () => {
    const text = hdl("Nto(in=a, out=out);");
    const meldung = await fehler(text);

    expect(stelle(meldung, text)).toEqual(meldung.span);
  });
});
