import {
  FileSystem,
  ObjectFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { fuehre, raste } from "./fuehrung";
import {
  aendereLayout,
  entfernt,
  haltFest,
  lagenVon,
  liesPlaetze,
  merke,
  naechsteNr,
  neuerVerlauf,
  nummern,
  ordne,
  type Platz,
  schreibePlaetze,
  sieh,
  trage,
} from "./layout";
import {
  entferneDraht,
  entferneTeil,
  freierName,
  fuegeEin,
  type Hdl,
  ladeSignaturen,
  leererBaustein,
  lies,
  netzliste,
  type Stelle,
  verbinde,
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

async function ziehe(text: string, von: string, nach: string, name?: string) {
  const { hdl, sigs, env } = await gelesen(text);
  return verbinde(hdl, sigs, stelle(von), stelle(nach), env, name);
}

async function verbunden(
  text: string,
  von: string,
  nach: string,
  name?: string,
) {
  const ergebnis = await ziehe(text, von, nach, name);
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
    expect(await ziehe(LEERE_SIGNATUR, "Nand#0.out", "Nand#0.a", "")).toEqual({
      art: "nein",
      grund: "schleife",
    });
  });

  it("Schleife über DFF wird angenommen", async () => {
    const text = chip("    Not(in= , out=d);\n    DFF(in=d, out= );");
    const neu = await verbunden(text, "DFF#0.out", "Not#0.in", "q");
    expect(neu).toContain("Not(in=q, out=d);\n    DFF(in=d, out=q);");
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

  it("fragt nur für einen neuen Draht zwischen Bauteilen nach dem Namen", async () => {
    const text = chip("    Not(in=a, out= );\n    Not(in= , out= );");
    expect(await ziehe(text, "Not#0.out", "Not#1.in")).toEqual({ art: "name" });
    expect(await verbunden(text, "Not#1.in", "Not#0.out", "")).toContain(
      "Not(in=a, out=w1);\n    Not(in=w1, out= );",
    );
    expect(await ziehe(text, "Not#0.out", "Not#1.in", "a")).toEqual({
      art: "nein",
      grund: "name",
    });
    expect(await ziehe(text, "Not#0.out", "Not#1.in", "n_a")).toEqual({
      art: "nein",
      grund: "name",
    });
    // Der Draht hat schon einen Namen: Ein zweites Ziel fragt nicht.
    const benannt = chip("    Not(in=a, out=na);\n    Not(in= , out= );");
    expect(await verbunden(benannt, "Not#0.out", "Not#1.in")).toContain(
      "Not(in=na, out= );",
    );
    expect(freierName((await gelesen(DREI)).hdl)).toBe("w3");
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
    ).toEqual({ art: "nein", grund: "breite", breiten: [1, 16] });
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

  it("Lernschutz: Verschieben und Einpassen ändern den Text nicht", async () => {
    const { hdl, sigs } = await gelesen(DREI);
    const netze = netzliste(hdl, sigs);
    if (!("netzliste" in netze)) throw new Error("unbekannt");
    const bild = fuehre(netze.netzliste);
    const platz = raste(netze.netzliste, bild?.lagen ?? {}, "Nand#0", {
      x: 400,
      y: 400,
    });
    fuehre(netze.netzliste, { ...bild?.lagen, "Nand#0": platz });
    expect(hdl.text).toBe(DREI);
  });

  it("entfernt Drähte und Bausteine, ohne neue zu legen", async () => {
    const { hdl, sigs } = await gelesen(DREI);
    expect(entferneDraht(hdl, sigs, stelle("Nand#2.b"))).toContain(
      "Nand(a=w2,\n         b= , out=out);",
    );
    expect(entferneDraht(hdl, sigs, stelle("out"))).toContain("b=a, out= );");
    const ohne = entferneTeil(hdl, sigs, "Nand#1");
    expect(ohne).toContain("/* dazwischen */\n\n    Nand(a= ,\n         b=a");
    expect(ohne).not.toContain("true");
  });

  it("zeigt doppelte und halbe Treiber als Fahnen statt zu scheitern", async () => {
    const text = chip(
      "    Not(in=a, out=w);\n    Not(in=b, out=w);\n    Not(in=w, out=out);\n    Not(in=x, out=out);",
    );
    const { hdl, sigs } = await gelesen(text);
    const netze = netzliste(hdl, sigs);
    if (!("netzliste" in netze)) throw new Error("unbekannt");
    expect(fuehre(netze.netzliste)).not.toBeNull();
    const fremd = netzliste(
      (lies(chip("    Nto(in=a, out=out);")) as { hdl: Hdl }).hdl,
      sigs,
    );
    expect(fremd).toEqual({ unbekannt: "Nto" });
    const falsch = netzliste(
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
      aendereLayout(fs, pfad, (alt) => schreibePlaetze(alt, [platz])),
    ]);
    const text = await fs.readFile(pfad);
    expect(JSON.parse(text).fest).toEqual({ a: 1 });
    expect(liesPlaetze(text)).toEqual([platz]);
    expect(liesPlaetze("kaputt")).toEqual([]);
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
