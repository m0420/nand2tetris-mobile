import { describe, expect, it } from "vitest";
import { pinsOfSignature } from "./part_picker";
import {
  lageVon,
  signaturVorlage,
  vorschlaegeFuer,
} from "./vervollstaendigung";

const MUX = { projekt: "01", chip: "Mux" };

/** Der Text mit `|` an der Cursorstelle. */
const bei = async (
  text: string,
  herkunft = MUX,
  ausdruecklich = false,
): Promise<string[] | undefined> => {
  const position = text.indexOf("|");
  const vorschlaege = await vorschlaegeFuer(
    text.replace("|", ""),
    position,
    herkunft,
    ausdruecklich,
  );
  return vorschlaege?.optionen.map((o) => o.label);
};

const KOPF = `/** Multiplexor */
CHIP Mux {
    IN a, b, sel;
    OUT out;

    PARTS:
`;

describe("Vervollständigung: Chips im PARTS:-Block", () => {
  it("bietet nach N die erlaubten Chips an, nie einen aus einem späteren Kapitel", async () => {
    const namen = await bei(`${KOPF}    N|\n}`);
    expect(namen).toContain("Nand");
    expect(namen).toContain("Not");
    // Add16 gehört zu Kapitel 2.
    expect(namen).not.toContain("Add16");
    expect(namen?.every((name) => name.toLowerCase().startsWith("n"))).toBe(
      true,
    );
  });

  it("bietet den Chip, den man gerade schreibt, nicht an", async () => {
    expect(await bei(`${KOPF}    Mu|\n}`)).not.toContain("Mux");
    expect(await bei(`${KOPF}    DM|\n}`)).toContain("DMux");
  });

  it("schreibt die Signatur mit Sprungmarken auf die Pins", async () => {
    const text = `${KOPF}    Na`;
    const vorschlaege = await vorschlaegeFuer(text, text.length, MUX);
    const nand = vorschlaege?.optionen.find((o) => o.label === "Nand");
    expect(nand?.detail).toBe("a, b, out");
    expect(typeof nand?.apply).toBe("function");
    expect(signaturVorlage("Nand(a= , b= , out= );")).toBe(
      "Nand(a= ${}, b= ${}, out= ${});",
    );
  });

  it("schweigt vor dem PARTS:-Block, im Kommentar und hinter einem fertigen Chip", async () => {
    expect(await bei("CHIP Mux {\n    IN a, N|")).toBeUndefined();
    expect(await bei(`${KOPF}    // N|\n}`)).toBeUndefined();
    expect(await bei(`${KOPF}    /* N|`)).toBeUndefined();
    expect(await bei(`${KOPF}    Not(in=a, out=b) N|`)).toBeUndefined();
  });

  it("zeigt ohne Wort nur auf Wunsch alle erlaubten Chips", async () => {
    expect(await bei(`${KOPF}    |`)).toBeUndefined();
    const alle = await bei(`${KOPF}    |`, MUX, true);
    expect(alle).toContain("Nand");
    expect(alle).not.toContain("Mux");
    expect(alle).not.toContain("Add16");
  });

  it("lässt in einem Kapitel mit eigenen Chips alle zu", async () => {
    const namen = await bei(`${KOPF}    Add|`, {
      projekt: "eigene",
      chip: "X",
    });
    expect(namen).toContain("Add16");
  });
});

describe("Vervollständigung: Pins links vom =", () => {
  it("nennt nach And( die Pins a, b und out", async () => {
    expect(await bei(`${KOPF}    And(|`)).toEqual(["a", "b", "out"]);
  });

  it("nennt auch nach einem Komma und mit angefangenem Wort die Pins", async () => {
    expect(await bei(`${KOPF}    And(a=x, |`)).toEqual(["a", "b", "out"]);
    expect(await bei(`${KOPF}    And(a=x, o|`)).toEqual(["out"]);
    expect(await bei(`${KOPF}    Mux(a=a, b=b, s|`)).toEqual(["sel"]);
  });

  it("nennt die Pins in der Reihenfolge des Chips", async () => {
    expect(await bei(`${KOPF}    Not(|`)).toEqual(["in", "out"]);
    expect(await bei(`${KOPF}    DMux(|`)).toEqual(["in", "sel", "a", "b"]);
  });

  it("kennt keinen Chip, den es nicht gibt", async () => {
    expect(await bei(`${KOPF}    Nto(|`)).toBeUndefined();
  });

  it("schweigt in einem Index", async () => {
    expect(await bei(`${KOPF}    Not(in=a[0..|`)).toBeUndefined();
  });
});

describe("Vervollständigung: Namen rechts vom =", () => {
  it("nennt in einem leeren PARTS:-Block nur die eigenen Pins und die Konstanten", async () => {
    expect(await bei(`${KOPF}    And(a=|`)).toEqual([
      "a",
      "b",
      "sel",
      "out",
      "true",
      "false",
    ]);
  });

  it("nennt dazu die Drähte, die schon im Text stehen", async () => {
    const namen = await bei(`${KOPF}    Not(in=sel, out=nsel);\n    And(a=|`);
    expect(namen).toEqual(["a", "b", "sel", "out", "nsel", "true", "false"]);
  });

  it("zählt das Wort, das gerade entsteht, nicht als geschrieben", async () => {
    expect(await bei(`${KOPF}    And(a=zz|`)).toBeUndefined();
    expect(await bei(`${KOPF}    And(a=s|`)).toEqual(["sel"]);
    // Der erste Buchstabe bleibt: `o` ist weder Pin noch Draht außer `out`.
    expect(await bei(`${KOPF}    And(a=o|`)).toEqual(["out"]);
  });

  it("erfindet nie einen Namen und schlägt nie eine Verbindung vor", async () => {
    const namen =
      (await bei(`${KOPF}    Not(in=sel, out=nsel);\n    Or(a=|`)) ?? [];
    for (const name of namen) {
      expect(`${KOPF}nsel true false`).toContain(name);
    }
    expect(namen.some((name) => /^[A-Z]/.test(name))).toBe(false);
  });

  it("nimmt keinen Chip der nächsten Zeile als Namen", async () => {
    const namen = await bei(`${KOPF}    And(a=|\n    Not(in=a, out=b);`);
    expect(namen).not.toContain("Not");
  });
});

describe("Hilfen", () => {
  it("liest die Pins aus einer Signatur", () => {
    expect(pinsOfSignature("ALU(x= , y= , zx= , out= );")).toEqual([
      "x",
      "y",
      "zx",
      "out",
    ]);
    expect(pinsOfSignature(undefined)).toEqual([]);
  });

  it("erkennt die Lage", () => {
    const text = `${KOPF}    Nand(a=`;
    expect(lageVon(text, text.length)).toEqual({ art: "name", wort: "" });
    expect(lageVon(text, 3)).toBeUndefined();
  });
});
