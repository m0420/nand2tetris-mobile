import {
  brichAb,
  druecke,
  type Eingaenge,
  eingaenge,
  lasseLos,
  liesFest,
  liesFormat,
  loeseAlle,
  naechsterAblauf,
  schreibeFest,
  schreibeFormat,
  stelleZeileFest,
  vorgabeFormat,
  wert,
} from "./eingaenge";
import {
  BEREIT,
  bewerte,
  type TestlaufEreignis,
  testlaufReducer,
} from "./testlauf";

const tippe = (z: Eingaenge, pin: string, t: number, dauer = 80) =>
  lasseLos(druecke(z, pin, t), pin, t + dauer);

describe("Eingänge", () => {
  it("ist beim Halten 1 und danach wieder 0", () => {
    const gehalten = druecke(eingaenge(), "a", 0);
    expect(wert(gehalten, "a", 5000)).toBe(1);
    const los = lasseLos(gehalten, "a", 5000);
    expect(wert(los, "a", 5000)).toBe(0);
    expect(los.fest).toEqual({});
  });

  it("gibt beim Loslassen unter 300 ms einen Puls von 600 ms", () => {
    const z = tippe(eingaenge(), "a", 1000, 299);
    expect(wert(z, "a", 1299 + 599)).toBe(1);
    expect(wert(z, "a", 1299 + 600)).toBe(0);
    expect(naechsterAblauf(z, 1300)).toBe(1299 + 600);
    expect(wert(tippe(eingaenge(), "a", 0, 300), "a", 301)).toBe(0);
  });

  it("stellt mit zwei Tippern in 300 ms fest und löst ebenso", () => {
    const fest = tippe(tippe(eingaenge(), "a", 0), "a", 200);
    expect(fest.fest).toEqual({ a: 1 });
    expect(wert(fest, "a", 100_000)).toBe(1);
    const geloest = tippe(tippe(fest, "a", 1000), "a", 1200);
    expect(geloest.fest).toEqual({});
    expect(wert(geloest, "a", 1281)).toBe(0);
  });

  it("zählt zwei langsame Tipper einzeln", () => {
    const z = tippe(tippe(eingaenge(), "a", 0), "a", 500);
    expect(z.fest).toEqual({});
  });

  it("macht aus einem abgebrochenen Druck keinen Tipper", () => {
    const z = brichAb(druecke(eingaenge(), "a", 0), "a");
    expect(wert(z, "a", 1)).toBe(0);
  });

  it("hält zwei Eingänge mit zwei Daumen", () => {
    const z = druecke(druecke(eingaenge(), "a", 0), "b", 10);
    expect([wert(z, "a", 20), wert(z, "b", 20)]).toEqual([1, 1]);
  });

  it("löst alle, auch Busse", () => {
    expect(loeseAlle().fest).toEqual({});
  });

  it("stellt mit der Testzeile genau deren 1-Eingänge fest", () => {
    expect(stelleZeileFest({ a: 0, b: 1, sel: 2 }).fest).toEqual({
      b: 1,
      sel: 2,
    });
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

  it("bleibt von einem Testlauf unberührt", () => {
    const vorher = eingaenge({ a: 1 });
    const kopie = structuredClone(vorher);
    const ergebnis = bewerte("|a|\n|0|", "|a|\n|0|");
    if (!ergebnis) throw new Error("Ausgabe nicht lesbar");
    const lauf: TestlaufEreignis[] = [
      { art: "start", generation: 1 },
      {
        art: "gerechnet",
        generation: 1,
        ergebnis,
        spur: [{ line: 1, rows: 1, echo: "", count: 1 }],
        fertig: true,
      },
      { art: "weiter", generation: 1 },
    ];
    lauf.reduce(testlaufReducer, BEREIT);
    expect(vorher).toEqual(kopie);
    expect(wert(vorher, "a", 0)).toBe(1);
  });
});
