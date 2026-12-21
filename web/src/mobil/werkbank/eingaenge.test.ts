import {
  ausZeile,
  liesFest,
  liesFormat,
  schreibeFest,
  schreibeFormat,
  setze,
  vorgabeFormat,
} from "./eingaenge";

describe("Eingänge", () => {
  it("steht auf 1, bis ihn jemand auf 0 stellt", () => {
    const an = setze(setze({}, "a", 1), "sel", 5);
    expect(an).toEqual({ a: 1, sel: 5 });
    expect(setze(an, "a", 0)).toEqual({ sel: 5 });
  });

  it("übernimmt eine Testzeile ganz, auch ihre Nullen", () => {
    expect(ausZeile({ a: 0, b: 1, sel: 2 })).toEqual({ b: 1, sel: 2 });
  });

  it("überlebt Sichern und Laden und lässt andere Felder stehen", () => {
    const text = schreibeFest('{"teile":[1]}', { a: 1, sel: 5 });
    expect(liesFest(text)).toEqual({ a: 1, sel: 5 });
    expect(JSON.parse(text).teile).toEqual([1]);
    expect(liesFest("kaputt")).toEqual({});
    expect(liesFest('{"fest":{"a":"1","b":0,"c":1}}')).toEqual({ c: 1 });
  });

  it("sichert das Zahlenformat neben `fest`; ohne Wahl bleibt es offen", () => {
    const text = schreibeFormat('{"fest":{"a":1}}', "hex");
    expect(liesFormat(text)).toBe("hex");
    expect(liesFest(text)).toEqual({ a: 1 });
    expect(liesFormat("{}")).toBeUndefined();
    expect(liesFormat('{"format":"okt"}')).toBeUndefined();
  });

  describe("vorgabeFormat", () => {
    const not16 =
      "load Not16.hdl,\noutput-file Not16.out,\ncompare-to Not16.cmp,\n" +
      "output-list in%B1.16.1 out%B1.16.1;\n\nset in %B0000000000000000,\neval,\noutput;";
    const breiten = { in: 16, out: 16 };

    it("folgt der Schreibweise der Testdatei: Not16 zeigt binär", () => {
      expect(vorgabeFormat(not16, breiten)).toBe("bin");
      expect(
        vorgabeFormat("output-list a%X1.4.1 b%D1.4.1;", { a: 16, b: 16 }),
      ).toBe("hex");
    });

    it("zählt nur Busse: ein Bit und die Zeit entscheiden nichts", () => {
      const skript =
        "output-list time%S1.3.1 load%B2.1.2 in%D1.6.1 out%B1.16.1;";
      expect(vorgabeFormat(skript, { load: 1, in: 16, out: 16 })).toBe("dez");
    });

    it("ohne Bus, ohne Liste oder ohne Angabe ist es dezimal", () => {
      expect(vorgabeFormat("output-list a%B3.1.3;", { a: 1 })).toBe("dez");
      expect(vorgabeFormat("", breiten)).toBe("dez");
      expect(vorgabeFormat("output-list in out;", breiten)).toBe("dez");
    });

    it("eine eigene Wahl geht vor: Das Format der Layout-Datei bleibt", () => {
      const gewaehlt = liesFormat(schreibeFormat("{}", "hex"));
      expect(gewaehlt ?? vorgabeFormat(not16, breiten)).toBe("hex");
    });
  });
});
