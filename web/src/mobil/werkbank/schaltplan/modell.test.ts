import {
  FileSystem,
  ObjectFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import {
  aendereLayout,
  entfernt,
  haltFest,
  inReihe,
  KEINE_REIHEN,
  lagenVon,
  liesPlaetze,
  liesReihen,
  merke,
  naechsteNr,
  neuerVerlauf,
  nummern,
  ordne,
  type Platz,
  schreibeLayout,
  sieh,
  trage,
} from "./layout";
import {
  type Bits,
  benenneUm,
  entferneDraht,
  entferneTeil,
  freierName,
  fuegeEin,
  type Hdl,
  ladeSignaturen,
  leererBaustein,
  lies,
  ohneOffene,
  rechenbar,
  type Stelle,
  setzeKonstante,
  stelleVon,
  unverdrahtet,
  type Verdrahtung,
  verbinde,
  verdrahte,
  zuText,
} from "./modell";

const umgebung = () => ({
  ordner: "/projects/01",
  fs: new FileSystem(new ObjectFileSystemAdapter({})),
});

const chip = (parts: string) => `// Testchip
CHIP Test {
    IN a, b;
    OUT out;

    PARTS:
${parts}
}
`;

const VORLAGE = chip("    //// Replace this comment with your code.");
const LEERE_SIGNATUR = chip("    Nand(a= , b= , out= );");
// Drei Bausteine, die nichts Sinnvolles rechnen, mit Kommentaren dazwischen.
const DREI = chip(`    Nand(a=a, b=b, out=w1); // erster
    /* dazwischen */
    Nand( a = w1 , b = true, out=w2 );

    Nand(a=w2,
         b=a, out=out);`);

async function gelesen(text: string) {
  const ergebnis = lies(text);
  if (!ergebnis.ok) throw new Error(`Zeile ${ergebnis.zeile}`);
  const hdl = ergebnis.hdl;
  const env = umgebung();
  const namen = hdl.teile.map((t) => t.name);
  return { hdl, env, sigs: await ladeSignaturen(namen, hdl.name, env) };
}

const stelle = (text: string): Stelle => {
  const [a, b] = text.split(".");
  return b === undefined ? { teil: null, pin: a } : { teil: a, pin: b };
};

async function ziehe(text: string, von: string, nach: string, bits?: Bits) {
  const { hdl, sigs, env } = await gelesen(text);
  return verbinde(hdl, sigs, stelle(von), stelle(nach), env, bits);
}

async function verbunden(text: string, von: string, nach: string, bits?: Bits) {
  const ergebnis = await ziehe(text, von, nach, bits);
  if (ergebnis.art !== "text") throw new Error(JSON.stringify(ergebnis));
  return ergebnis.text;
}

const parts = (text: string) =>
  text.slice(text.indexOf("PARTS:"), text.lastIndexOf("}"));

// Die Abnahme zählt Testnamen im Log; grüne Tests nennt Vitest sonst nicht.
beforeEach(({ task }) => console.log(task.name));

describe("schaltplan modell", () => {
  it.each([
    ["die Vorlage", VORLAGE],
    ["eine leere Signatur", LEERE_SIGNATUR],
    ["drei Bausteine", DREI],
  ])("Rundweg: %s bleibt in den PARTS zeichengleich", async (_, text) => {
    const { hdl } = await gelesen(text);
    expect(parts(zuText(hdl))).toBe(parts(text));
  });

  it("Rundweg: das Modell kennt Bausteine, Pins und leere Seiten", async () => {
    const { hdl } = await gelesen(DREI);
    expect(hdl.teile.map((t) => t.id)).toEqual(["Nand#0", "Nand#1", "Nand#2"]);
    expect(hdl.teile[1].draehte.map((d) => d.wert)).toEqual([
      "w1",
      "true",
      "w2",
    ]);
    const leer = await gelesen(LEERE_SIGNATUR);
    expect(leer.hdl.teile[0].draehte.map((d) => d.wert)).toEqual([
      null,
      null,
      null,
    ]);
  });

  it("meldet die Zeile eines Syntaxfehlers", () => {
    expect(lies(chip("    Nand(a=a, b=b, out=out)"))).toMatchObject({
      ok: false,
      grund: "syntax",
      zeile: 8,
    });
  });

  it("Schleife: wird abgelehnt und ändert den Text nicht", async () => {
    const text = chip("    Not(in=w1, out=w2);\n    Not(in= , out=w1);");
    expect(await ziehe(text, "Not#0.out", "Not#1.in")).toEqual({
      art: "nein",
      grund: "schleife",
    });
    // Ein Baustein, dessen Ausgang an ihm selbst hängt.
    expect(await ziehe(LEERE_SIGNATUR, "Nand#0.out", "Nand#0.a")).toEqual({
      art: "nein",
      grund: "schleife",
    });
  });

  it("Schleife über DFF wird angenommen", async () => {
    const text = chip("    Not(in= , out=d);\n    DFF(in=d, out= );");
    const neu = await verbunden(text, "DFF#0.out", "Not#0.in");
    expect(neu).toContain("Not(in=w1, out=d);\n    DFF(in=d, out=w1);");
  });

  it("Ersetzen: out steht nach dem zweiten Draht genau einmal rechts", async () => {
    const text = chip(
      "    Not(in=a, out=out);\n    Not(in=b, out= );\n    Not(in=a, out=x);",
    );
    const neu = await verbunden(text, "Not#1.out", "out");
    expect(neu.match(/=out\b/g)).toHaveLength(1);
    expect(neu).toContain("Not(in=a, out= );\n    Not(in=b, out=out);");
    // Hatte der alte Treiber noch einen Draht an dem Pin, fällt nur dieser weg.
    const zwei = chip(
      "    Not(in=a, out=w, out=out);\n    Not(in=b, out=out2);",
    );
    expect(await verbunden(zwei, "Not#1.out", "out")).toContain(
      "Not(in=a, out=w);\n    Not(in=b, out=out2, out=out);",
    );
  });

  it("füllt leere Pins ohne Rest und hängt fehlende an", async () => {
    let text = await verbunden(LEERE_SIGNATUR, "a", "Nand#0.a");
    text = await verbunden(text, "Nand#0.b", "b");
    text = await verbunden(text, "Nand#0.out", "out");
    expect(text).toContain("Nand(a=a, b=b, out=out);");
    expect(
      await verbunden(chip("    Not(out=out);"), "a", "Not#0.in"),
    ).toContain("Not(out=out, in=a);");
    expect(
      await verbunden(chip("    Not(in=a, );"), "out", "Not#0.out"),
    ).toContain("Not(in=a, out=out);");
  });

  it("gibt einem Draht zwischen Bauteilen einen freien Namen", async () => {
    const text = chip("    Not(in=a, out= );\n    Not(in= , out= );");
    expect(await verbunden(text, "Not#1.in", "Not#0.out")).toContain(
      "Not(in=a, out=w1);\n    Not(in=w1, out= );",
    );
    // Der Draht hat schon einen Namen: Ein zweites Ziel bekommt denselben.
    const benannt = chip("    Not(in=a, out=na);\n    Not(in= , out= );");
    expect(await verbunden(benannt, "Not#0.out", "Not#1.in")).toContain(
      "Not(in=na, out= );",
    );
    expect(freierName((await gelesen(DREI)).hdl)).toBe("w3");
  });

  it("benennt einen Draht überall um, aber nicht auf einen vergebenen Namen", async () => {
    const { hdl } = await gelesen(DREI);
    const neu = benenneUm(hdl, "w1", "nichtBeide");
    expect(neu).toContain("out=nichtBeide); // erster");
    expect(neu).toContain("Nand( a = nichtBeide , b = true, out=w2 );");
    for (const name of ["a", "out", "w2", "true", "n_a", "", "1a"]) {
      expect(benenneUm(hdl, "w1", name), name).toBeUndefined();
    }
  });

  it("legt einen Eingang fest auf 0 oder 1 und löst ihn wieder", async () => {
    const { hdl, sigs } = await gelesen(LEERE_SIGNATUR);
    const eins = setzeKonstante(hdl, stelle("Nand#0.a"), 1);
    expect(eins).toContain("Nand(a=true, b= , out= );");
    const danach = await gelesen(eins);
    expect(setzeKonstante(danach.hdl, stelle("Nand#0.a"), 0)).toContain(
      "Nand(a=false, b= , out= );",
    );
    expect(entferneDraht(danach.hdl, sigs, "Nand#0", 0)).toBe(LEERE_SIGNATUR);
  });

  it("Lernschutz: ohne Quelle und Ziel entsteht kein Draht", async () => {
    expect(await ziehe(LEERE_SIGNATUR, "a", "b")).toMatchObject({
      grund: "zwei-quellen",
    });
    expect(await ziehe(LEERE_SIGNATUR, "out", "Nand#0.a")).toMatchObject({
      grund: "zwei-senken",
    });
    expect(await ziehe(LEERE_SIGNATUR, "a", "out")).toMatchObject({
      grund: "nur-ueber-bauteil",
    });
    expect(
      await ziehe(chip("    Not16(in= , out= );"), "a", "Not16#0.in"),
    ).toMatchObject({ art: "bits", breiten: [1, 16] });
  });

  describe("Busse", () => {
    const bus = (parts: string) =>
      `CHIP B {\n    IN x[16], a;\n    OUT y[16], z;\n    PARTS:\n    ${parts}\n}`;
    const bits = (
      [a, b]: [number, number],
      [c, d]: [number, number],
    ): Bits => ({ quelle: { von: a, bis: b }, ziel: { von: c, bis: d } });

    it("verbindet gleich breite ohne Rückfrage", async () => {
      const text = await verbunden(
        bus("Not16(in= , out= );"),
        "x",
        "Not16#0.in",
      );
      expect(await verbunden(text, "Not16#0.out", "y")).toContain(
        "Not16(in=x, out=y);",
      );
    });

    it("nimmt genau die gewählten Bits, und jedes Bit einmal", async () => {
      let text = await verbunden(
        bus("Not16(in= , out= );"),
        "x",
        "Not16#0.in",
        bits([8, 15], [0, 7]),
      );
      expect(text).toContain("Not16(in[0..7]=x[8..15], out= );");
      text = await verbunden(text, "a", "Not16#0.in", bits([0, 0], [15, 15]));
      expect(text).toContain("in[0..7]=x[8..15], out= , in[15]=a);");
      // Überdeckt beide: Sie weichen.
      expect(await verbunden(text, "x", "Not16#0.in")).toContain(
        "Not16(in=x, out= );",
      );
      expect(
        await ziehe(text, "x", "Not16#0.in", bits([0, 3], [0, 7])),
      ).toEqual({ art: "nein", grund: "breite" });
    });

    it("teilt einen Ausgang auf mehrere Ziele auf", async () => {
      let text = await verbunden(
        bus("Not16(in=x, out= );"),
        "Not16#0.out",
        "z",
        bits([3, 3], [0, 0]),
      );
      expect(text).toContain("Not16(in=x, out[3]=z);");
      text = await verbunden(text, "Not16#0.out", "y", bits([0, 7], [8, 15]));
      expect(text).toContain("out[3]=z, out[0..7]=y[8..15]);");
      const { hdl, sigs } = await gelesen(text);
      const v = verdrahte(hdl, sigs) as Verdrahtung;
      expect(v.teile[0].aus.map((z) => z.text)).toEqual([
        "out",
        "out[3]",
        "out[0..7]",
      ]);
      expect(v.verbindungen.map((k) => [k.von, k.nach, k.busteil])).toEqual([
        ["Not16#0:out[3..3]", ":z", ""],
        ["Not16#0:out[0..7]", ":y", "[8..15]"],
        [":x", "Not16#0:in", ""],
      ]);
      expect(entferneDraht(hdl, sigs, "Not16#0", 1)).toContain(
        "Not16(in=x, out[0..7]=y[8..15]);",
      );
    });

    it("zeigt an einem Eingang auch die Bits, die noch frei sind", async () => {
      const { hdl, sigs } = await gelesen(
        bus("Not16(in[4..7]=x[0..3], in[0]=true, out=y);"),
      );
      const v = verdrahte(hdl, sigs) as Verdrahtung;
      expect(v.teile[0].ein.map((z) => [z.text, z.konstante])).toEqual([
        ["in[0]", 1],
        ["in[1..3]", undefined],
        ["in[4..7]", undefined],
        ["in[8..15]", undefined],
      ]);
      expect(stelleVon(v.teile[0].ein[1].schluessel)).toEqual({
        teil: "Not16#0",
        pin: "in",
        bereich: { von: 1, bis: 3 },
      });
    });
  });

  describe("offene Pins", () => {
    const text = chip(
      "    Nand(a= , b=b, out= ); // halb\n    Not(in= , out= );\n    Not(in=b, /* noch */ out= );",
    );

    it("fehlen dem Simulator, ohne dass sich eine Stelle verschiebt", async () => {
      const neu = rechenbar(text);
      expect(neu).toHaveLength(text.length);
      expect(neu.split("\n")).toHaveLength(text.split("\n").length);
      expect(neu.indexOf("b=b")).toBe(text.indexOf("b=b"));
      expect(neu).not.toMatch(/=\s*[,)]/);
      const { hdl } = await gelesen(neu);
      expect(hdl.teile.map((t) => t.name)).toEqual(["Nand", "Not"]);
      expect(rechenbar("kein HDL")).toBe("kein HDL");
      expect(rechenbar(DREI)).toBe(DREI);
    });

    it("fallen aus der Datei, Kommentare und lose Bausteine bleiben", async () => {
      const { hdl } = await gelesen(text);
      expect(unverdrahtet(hdl).map((t) => t.id)).toEqual(["Not#0"]);
      expect(ohneOffene(hdl, "weg")).toBe(
        chip(
          "    Nand(b=b); // halb\n    Not(in= , out= );\n    Not(in=b /* noch */ );",
        ),
      );
    });
  });

  describe("Text bleibt heil", () => {
    const klein = (parts: string) =>
      `CHIP C {\n    IN a[2];\n    OUT out[2];\n    PARTS:\n    ${parts}\n}`;

    it("löst zwei Drähte desselben Bausteins in einem Zug", async () => {
      const text = klein(
        "Not16(out[0]=out[0],\n          out[1]=out[1]);\n    Not16(in[0..1]=a, out= );",
      );
      expect(
        await verbunden(text, "Not16#1.out", "out", {
          quelle: { von: 0, bis: 1 },
          ziel: { von: 0, bis: 1 },
        }),
      ).toBe(klein("Not16(out[0]= );\n    Not16(in[0..1]=a, out[0..1]=out);"));
    });

    it("lässt jeden Kommentar bei seiner Zeile", async () => {
      const text = klein(
        "Not16(in[0]=a[0], // erstes Bit\n          in[1]=a[1], // zweites Bit\n          out[0..1]=out);",
      );
      const { hdl, sigs } = await gelesen(text);
      expect(entferneDraht(hdl, sigs, "Not16#0", 1)).toBe(
        klein(
          "Not16(in[0]=a[0], // erstes Bit\n           // zweites Bit\n          out[0..1]=out);",
        ),
      );
    });

    it("bleibt nach jeder Änderung lesbar und verliert keinen Kommentar", async () => {
      // Jede Reihenfolge der Drähte, mit Kommentaren an jeder Fuge.
      const draehte = ["in[0]=a[0]", "in[1]=a[1]", "out[0]=out[0]", "out[1]= "];
      const reihen = (rest: string[]): string[][] =>
        rest.length === 0
          ? [[]]
          : rest.flatMap((d, i) =>
              reihen(rest.filter((_, k) => k !== i)).map((r) => [d, ...r]),
            );
      const fugen = [
        (n: number) => `, // k${n}\n        `,
        (n: number) => ` /* k${n} */, `,
        (n: number) => ` // k${n}\n        , `,
      ];
      const kommentare = (text: string) => text.match(/\bk\d\b/g) ?? [];
      let geprueft = 0;
      const heil = (neu: string, vorher: string) => {
        geprueft++;
        if (!lies(neu).ok) throw new Error(`unlesbar:\n${vorher}\n→\n${neu}`);
        expect(kommentare(neu), `${vorher}\n→\n${neu}`).toEqual(
          kommentare(vorher),
        );
      };
      const { sigs, env } = await gelesen(klein("Not16(in= , out= );"));
      const beide = { quelle: { von: 0, bis: 1 }, ziel: { von: 0, bis: 1 } };
      for (const reihe of reihen(draehte)) {
        for (const fuge of fugen) {
          const text = klein(
            `Not16(${reihe.reduce((t, d, i) => t + fuge(i) + d)} /* k9 */);\n    Not16(in[0..1]=a, out= );`,
          );
          const { hdl } = await gelesen(text);
          for (const i of [0, 1, 2, 3]) {
            heil(entferneDraht(hdl, sigs, "Not16#0", i), text);
          }
          heil(ohneOffene(hdl, "weg"), text);
          const ein = { teil: "Not16#0", pin: "in", bereich: beide.ziel };
          heil(setzeKonstante(hdl, ein, 1), text);
          for (const [von, nach] of [
            ["Not16#0.out", "out"],
            ["Not16#1.out", "out"],
            ["a", "Not16#0.in"],
          ]) {
            const neu = await verbinde(
              hdl,
              sigs,
              stelle(von),
              stelle(nach),
              env,
              beide,
            );
            if (neu.art !== "text") throw new Error(JSON.stringify(neu));
            heil(neu.text, text);
          }
        }
      }
      expect(geprueft).toBe(24 * 3 * 9);
    });
  });

  it("Lernschutz: ein neuer Baustein hat nur leere Pins", async () => {
    const { hdl, sigs } = await gelesen(DREI);
    const neu = fuegeEin(hdl, "Mux(a= , b= , sel= , out= );");
    expect(neu).toContain(
      "b=a, out=out);\n    Mux(a= , b= , sel= , out= );\n}",
    );
    const danach = (await gelesen(neu)).hdl;
    expect(danach.teile.at(-1)?.draehte.every((d) => d.wert === null)).toBe(
      true,
    );
    expect(sigs.get("Nand")).toBeDefined();
    const leer = fuegeEin((await gelesen(VORLAGE)).hdl, "Not(in= , out= );");
    expect(leer).toBe(chip("    Not(in= , out= );"));
  });

  it("Lernschutz: Duplizieren ergibt leere Pins", async () => {
    const { hdl, sigs } = await gelesen(DREI);
    const signatur = sigs.get("Nand");
    if (!signatur) throw new Error("Nand fehlt");
    expect(leererBaustein("Nand", signatur)).toBe("Nand(a= , b= , out= );");
    expect(fuegeEin(hdl, leererBaustein("Nand", signatur))).toContain(
      "out=out);\n    Nand(a= , b= , out= );",
    );
  });

  it("entfernt Drähte und Bausteine, ohne neue zu legen", async () => {
    const { hdl, sigs } = await gelesen(DREI);
    expect(entferneDraht(hdl, sigs, "Nand#2", 1)).toContain(
      "Nand(a=w2,\n         b= , out=out);",
    );
    expect(entferneDraht(hdl, sigs, "Nand#2", 2)).toContain("b=a, out= );");
    const ohne = entferneTeil(hdl, sigs, "Nand#1");
    expect(ohne).toContain("/* dazwischen */\n\n    Nand(a= ,\n         b=a");
    expect(ohne).not.toContain("true");
  });

  it("zeigt doppelte und fehlende Treiber, statt zu scheitern", async () => {
    const text = chip(
      "    Not(in=a, out=w);\n    Not(in=b, out=w);\n    Not(in=w, out=out);\n    Not(in=x, out=out);",
    );
    const { hdl, sigs } = await gelesen(text);
    const v = verdrahte(hdl, sigs) as Verdrahtung;
    expect(v.verbindungen.filter((k) => k.nach === ":out")).toHaveLength(2);
    expect(v.teile[3].ein[0].ohneQuelle).toBe("x");
    const fremd = verdrahte(
      (lies(chip("    Nto(in=a, out=out);")) as { hdl: Hdl }).hdl,
      sigs,
    );
    expect(fremd).toEqual({ unbekannt: "Nto" });
    const falsch = verdrahte(
      (lies(chip("    Not(x=a, out=out);")) as { hdl: Hdl }).hdl,
      (await gelesen(chip("    Not(in=a, out=out);"))).sigs,
    );
    expect(falsch).toEqual({ unbekannt: "Not", pin: "x" });
  });
});

describe("schaltplan layout", () => {
  it("lässt fest stehen und übersteht gleichzeitige Schreiber", async () => {
    const fs = new FileSystem(new ObjectFileSystemAdapter({}));
    const pfad = "/layouts/01/Test.json";
    const platz = { nr: 0, name: "Nand", draehte: ["a=a"], x: 16, y: 32 };
    await Promise.all([
      aendereLayout(fs, pfad, () => JSON.stringify({ fest: { a: 1 } })),
      aendereLayout(fs, pfad, (alt) =>
        schreibeLayout(alt, [platz], { ein: ["b", "a"], aus: [] }),
      ),
    ]);
    const text = await fs.readFile(pfad);
    expect(JSON.parse(text).fest).toEqual({ a: 1 });
    expect(liesPlaetze(text)).toEqual([platz]);
    expect(liesPlaetze("kaputt")).toEqual([]);
    expect(liesReihen(text)).toEqual({ ein: ["b", "a"], aus: [] });
    expect(liesReihen("kaputt")).toEqual(KEINE_REIHEN);
  });

  it("rückt Lagen aus Fassung 1 zusammen und behält ihre Ordnung", () => {
    const alt = JSON.stringify({
      rahmen: { "ein:a": { x: 0, y: 0 } },
      lagen: [
        { nr: 0, name: "Nand", draehte: [], x: 0, y: 0 },
        { nr: 1, name: "Not", draehte: [], x: 200, y: 100 },
      ],
    });
    const gelesen = liesPlaetze(alt);
    expect(gelesen.map((p) => [p.x, p.y])).toEqual([
      [0, 0],
      [136, 68],
    ]);
    const neu = schreibeLayout(alt, gelesen, KEINE_REIHEN);
    expect(liesPlaetze(neu)).toEqual(gelesen);
    expect(JSON.parse(neu).rahmen).toBeUndefined();
  });

  it("reiht Kacheln nach der gemerkten Folge, Neues dahinter", () => {
    const pins = ["a", "b", "c", "d"].map((name) => ({ name }));
    expect(inReihe(pins, ["c", "weg", "a"]).map((p) => p.name)).toEqual([
      "c",
      "a",
      "b",
      "d",
    ]);
  });

  const teile = (...zeilen: string[]) =>
    (lies(chip(zeilen.map((z) => `    ${z};`).join("\n"))) as { hdl: Hdl }).hdl
      .teile;
  const ERSTER = "Nand(a=a, b=b, out= )";
  const ZWEITER = "Nand(a= , b= , out= )";
  const vorher = () =>
    haltFest([], teile(ERSTER, ZWEITER), {
      "Nand#0": { x: 0, y: 0 },
      "Nand#1": { x: 80, y: 288 },
    });
  const lagenIn = (plaetze: Platz[], ...zeilen: string[]) =>
    Object.values(lagenVon(plaetze, teile(...zeilen)));

  it("Stabil: ein im Text davor eingefügter Baustein verschiebt keinen", () => {
    expect(
      lagenVon(
        vorher(),
        teile("Or(a= , b= , out= )", "Nand(a=b, b=a, out= )", ERSTER, ZWEITER),
      ),
    ).toEqual({ "Nand#1": { x: 0, y: 0 }, "Nand#2": { x: 80, y: 288 } });
  });

  it("Stabil: Entfernen und Rückgängig stellen die Lagen wieder her", () => {
    const [erster, zweiter] = vorher();
    // Wie über das Menü: Der entfernte Platz wird als weg gemerkt.
    const ohne = teile(ZWEITER);
    const danach = haltFest(
      [{ ...erster, weg: 1 }, zweiter],
      ohne,
      lagenVon([{ ...erster, weg: 1 }, zweiter], ohne),
    );
    expect(lagenIn(danach, ZWEITER)).toEqual([{ x: 80, y: 288 }]);
    expect(lagenIn(danach, ERSTER, ZWEITER)).toEqual([
      { x: 0, y: 0 },
      { x: 80, y: 288 },
    ]);
  });

  it("Stabil: gleiche Bausteine tauschen beim Verbinden und Trennen nicht", () => {
    const leer = "Nand(a= , b= , out= )";
    const lagen = [
      { x: 0, y: 0 },
      { x: 48, y: 272 },
    ];
    const vor = (...zeilen: string[]) =>
      haltFest([], teile(...zeilen), {
        "Nand#0": lagen[0],
        "Nand#1": lagen[1],
      });
    for (const verdrahtet of [
      "Nand(a=a, b= , out= )",
      "Nand(a=b, b=b, out= )",
    ]) {
      // Verbinden und wieder trennen, am ersten wie am zweiten.
      expect(lagenIn(vor(leer, leer), verdrahtet, leer)).toEqual(lagen);
      expect(lagenIn(vor(leer, leer), leer, verdrahtet)).toEqual(lagen);
      expect(lagenIn(vor(verdrahtet, leer), leer, leer)).toEqual(lagen);
      expect(lagenIn(vor(leer, verdrahtet), leer, leer)).toEqual(lagen);
      expect(lagenIn(vor(leer, verdrahtet), verdrahtet, verdrahtet)).toEqual(
        lagen,
      );
    }
  });

  it("Stabil: Zufallsfolgen aus Verbinden, Trennen, Hinzufügen, Entfernen, Undo und Redo", {
    timeout: 60000,
  }, () => {
    let saat = 7;
    const zufall = (n: number) => {
      saat = (saat * 48271) % 2147483647;
      return saat % n;
    };
    // Wenige Drahtnamen, damit sich Bausteine oft gleichen.
    const wert = () => ["", "", "a", "b", "w1"][zufall(5)];
    type Stand = { wer: number; a: string; b: string; out: string }[];
    const zeile = (s: Stand[number]) =>
      `Nand(a=${s.a} , b=${s.b} , out=${s.out === "a" || s.out === "b" ? "" : s.out} )`;
    const schluessel = (stand: Stand) => stand.map(zeile).join("\n");
    const lage = (wer: number) => ({ x: wer * 100, y: wer * 10 });

    for (let lauf = 0; lauf < 200; lauf++) {
      let naechster = 0;
      const neu = () => ({ wer: naechster++, a: wert(), b: wert(), out: "" });
      let stand: Stand = [neu(), neu(), neu()].slice(0, 2 + zufall(2));
      const verlauf = neuerVerlauf();
      let plaetze = haltFest(
        [],
        teile(...stand.map(zeile)),
        Object.fromEntries(stand.map((s, i) => [`Nand#${i}`, lage(s.wer)])),
      );
      trage(
        verlauf,
        schluessel(stand),
        nummern(plaetze, teile(...stand.map(zeile))),
      );
      const frueher: Stand[] = [];
      let spaeter: Stand[] = [];
      for (let schritt = 0; schritt < 14; schritt++) {
        let art = zufall(6);
        // Was gerade nicht geht, wird zu einer Änderung des Drahts.
        if (
          (art === 0 && frueher.length === 0) ||
          (art === 1 && spaeter.length === 0) ||
          (art === 2 && stand.length < 2) ||
          (art === 3 && stand.length >= 5)
        ) {
          art = 4;
        }
        const i = zufall(stand.length);
        const jetzt = teile(...stand.map(zeile));
        const nrs = nummern(plaetze, jetzt, sieh(verlauf, schluessel(stand)));
        const vorher = stand;
        if (art === 0) {
          // Undo und Redo kennen nur den Text.
          spaeter.push(stand);
          stand = frueher.pop() as Stand;
          verlauf.richtung = -1;
        } else if (art === 1) {
          frueher.push(stand);
          stand = spaeter.pop() as Stand;
          verlauf.richtung = 1;
        } else if (art === 2) {
          // Wie über das Menü: Der Platz ist als weg gemerkt.
          plaetze = entfernt(plaetze, ordne(plaetze, jetzt)[i]);
          stand = stand.filter((_, k) => k !== i);
          trage(
            verlauf,
            schluessel(stand),
            nrs?.filter((_, k) => k !== i),
          );
        } else if (art === 3) {
          const nr = naechsteNr(plaetze);
          const dazu = { wer: naechster++, a: "", b: "", out: "" };
          plaetze = [
            ...plaetze,
            { nr, name: "Nand", draehte: [], ...lage(dazu.wer) },
          ];
          stand = [...stand, dazu];
          trage(verlauf, schluessel(stand), nrs && [...nrs, nr]);
        } else {
          const feld = (["a", "b", "out"] as const)[zufall(3)];
          stand = stand.map((s, k) => (k === i ? { ...s, [feld]: wert() } : s));
          trage(verlauf, schluessel(stand), nrs);
        }
        // Ein Eingriff ohne neuen Text hinterlässt keinen Schritt im Editor.
        if (art > 1 && schluessel(vorher) !== schluessel(stand)) {
          frueher.push(vorher);
          spaeter = [];
        }
        const hdl = teile(...stand.map(zeile));
        const bekannt = sieh(verlauf, schluessel(stand));
        const lagen = lagenVon(plaetze, hdl, bekannt);
        expect(
          Object.values(lagen),
          `Lauf ${lauf}, Schritt ${schritt}, Art ${art}`,
        ).toEqual(stand.map((s) => lage(s.wer)));
        plaetze = haltFest(plaetze, hdl, lagen, bekannt);
        merke(verlauf, nummern(plaetze, hdl, bekannt));
      }
    }
  });

  it("Stabil: neue Drähte lassen den Baustein liegen", () => {
    expect(
      lagenIn(vorher(), "Nand(a=b, b=b, out=out)", "Nand(a=a, b= , out= )"),
    ).toEqual([
      { x: 0, y: 0 },
      { x: 80, y: 288 },
    ]);
  });
});
