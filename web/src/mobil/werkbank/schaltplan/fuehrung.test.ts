import { afterEach, describe, expect, it } from "vitest";
import {
  fuehre,
  KENNFARBEN,
  rahmenSchluessel,
  raste,
  rasteRahmen,
  weiche,
} from "./fuehrung";
import {
  type Bild,
  type BildAnschluss,
  pruefeGeometrie,
  RASTER,
  type Regel,
  type Schild,
  type Segment,
} from "./geometrie";
import { dsatur } from "./kennfarben";
import type { Lagen, Netzliste } from "./netzliste";
import { wuerfel, zufallsNetzliste } from "./zufall";

const SEEDS = Array.from({ length: 500 }, (_, i) => i + 1);
const LANGSAM = { timeout: 180_000 };

function zeichne(netzliste: Netzliste, lagen?: Lagen): Bild {
  const bild = fuehre(netzliste, lagen);
  if (!bild) throw new Error("kombinatorische Schleife");
  return bild;
}

let zufallsbilder: { netzliste: Netzliste; bild: Bild }[] | undefined;
const bilder = () => {
  zufallsbilder ??= SEEDS.map((seed) => {
    const netzliste = zufallsNetzliste(seed);
    return { netzliste, bild: zeichne(netzliste) };
  });
  return zufallsbilder;
};

const fahnenNetze = (bild: Bild) => new Set(bild.fahnen.map((f) => f.netz));

describe("Führung mit Zufallsnetzlisten", () => {
  it("Zufall: 500 Netzlisten ohne Verstoß gegen die Regeln", LANGSAM, () => {
    const funde = bilder().flatMap(({ bild }, i) => {
      const v = pruefeGeometrie(bild);
      return v.length > 0 ? [{ seed: SEEDS[i], v: v.slice(0, 3) }] : [];
    });
    expect(funde).toEqual([]);
  });

  it("Zufall: der Generator deckt Busse, Konstanten, Fan-out und Rückkopplungen ab", () => {
    const listen = bilder().map((b) => b.netzliste);
    const groessen = listen.map((n) => n.bausteine.length);
    expect([Math.min(...groessen), Math.max(...groessen)]).toEqual([1, 64]);
    const netze = listen.flatMap((n) => n.netze);
    const fanout = netze.filter((n) => n.treiber).map((n) => n.senken.length);
    expect(Math.max(...fanout)).toBe(8);
    expect(netze.some((n) => n.konstante === 1)).toBe(true);
    const teile = listen.flatMap((n) => n.bausteine);
    expect(teile.some((b) => b.eingaenge.some((p) => p.teil))).toBe(true);
    // Rückkopplung: ein Netz führt zu einem früher erzeugten Baustein.
    const nummer = (id: string) => Number(id.slice(1));
    expect(
      netze.some((n) =>
        n.senken.some(
          (s) =>
            n.treiber?.baustein &&
            s.baustein &&
            nummer(s.baustein) <= nummer(n.treiber.baustein),
        ),
      ),
    ).toBe(true);
  });

  it(
    "Zufall: auch gezogene Bausteine geben ein Bild ohne Verstoß",
    LANGSAM,
    () => {
      const funde: unknown[] = [];
      for (const seed of SEEDS.slice(0, 150)) {
        const rnd = wuerfel(seed + 1000);
        const netzliste = zufallsNetzliste(seed, {
          bausteine: 1 + Math.floor(rnd() * 24),
        });
        const { lagen } = zeichne(netzliste);
        // Alle wild verstreut, teils eng nebeneinander.
        const flaeche = 200 * Math.sqrt(netzliste.bausteine.length);
        for (const b of netzliste.bausteine) {
          if (rnd() < 0.5) continue;
          lagen[b.id] = raste(netzliste, lagen, b.id, {
            x: rnd() * flaeche * 1.5,
            y: rnd() * flaeche,
          });
        }
        const bild = zeichne(netzliste, lagen);
        expect(bild.lagen).toEqual(lagen);
        const v = pruefeGeometrie(bild);
        if (v.length > 0) funde.push({ seed, v: v.slice(0, 3) });
      }
      expect(funde).toEqual([]);
    },
  );

  it("Zufall: veraltete, übereinanderliegende Lagen werden auseinandergerückt", () => {
    const netzliste = zufallsNetzliste(7, { bausteine: 6 });
    const lagen = Object.fromEntries(
      netzliste.bausteine.map((b) => [b.id, { x: 3, y: 5 }]),
    );
    expect(pruefeGeometrie(zeichne(netzliste, lagen))).toEqual([]);
  });
});

// ------------------------------------------------- absichtlich kaputte Bilder

const bild = (teile: Partial<Bild>): Bild => ({
  bausteine: [],
  anschluesse: [],
  segmente: [],
  punkte: [],
  kreuzungen: [],
  farben: [],
  schilder: [],
  fahnen: [],
  konstanten: [],
  marken: [],
  lagen: {},
  rahmen: {},
  ...teile,
});
const anschluss = (
  art: BildAnschluss["art"],
  netz: number,
  x: number,
  y: number,
): BildAnschluss => ({
  art,
  x: art === "eingang" ? x - 80 : x,
  y: y - 24,
  breite: 80,
  hoehe: 48,
  pin: {
    x,
    y,
    netz,
    seite: art === "eingang" ? "rechts" : "links",
    name: "n",
    breite: 1,
  },
});
const quelle = (netz: number, x: number, y: number) =>
  anschluss("eingang", netz, x, y);
const senke = (netz: number, x: number, y: number) =>
  anschluss("ausgang", netz, x, y);
/** Linienzug durch die Punkte. */
const zug = (netz: number, ...punkte: [number, number][]): Segment[] =>
  punkte.slice(1).map(([x, y], i) => ({
    netz,
    von: { x: punkte[i][0], y: punkte[i][1] },
    bis: { x, y },
  }));
const schild = (netz: number, x: number, y: number, links: number): Schild => ({
  netz,
  pin: { x, y },
  text: "n",
  kasten: { x: links, y: y - 15, breite: 11, hoehe: 14 },
});
const kasten = (x: number, y: number, breite: number, hoehe: number) => ({
  id: `${x}`,
  name: "K",
  x,
  y,
  breite,
  hoehe,
  pins: [],
});
const regeln = (b: Bild): Regel[] => [
  ...new Set(pruefeGeometrie(b).map((v) => v.regel)),
];

const gerade = {
  anschluesse: [quelle(0, 0, 0), senke(0, 320, 0)],
  segmente: zug(0, [0, 0], [320, 0]),
};

/** Netz 0 waagrecht, Netz 1 kreuzt es bei x = `x`. */
const kreuz = (x = 160): Bild =>
  bild({
    anschluesse: [
      quelle(0, 0, 0),
      senke(0, 320, 0),
      quelle(1, 0, -128),
      senke(1, 320, 128),
    ],
    segmente: [
      ...gerade.segmente,
      ...zug(1, [0, -128], [x, -128], [x, 128], [320, 128]),
    ],
    farben: [1, 2],
    schilder: [
      schild(0, 0, 0, 24),
      schild(0, 320, 0, 285),
      schild(1, 0, -128, 24),
      schild(1, 320, 128, 285),
    ],
  });

describe("pruefeGeometrie", () => {
  // Jeder Fall steht namentlich im Protokoll, auch wenn Vitest Erfolge kürzt.
  afterEach(({ task }) => {
    console.info(`geprüft: ${task.name}`);
  });

  it("Grundbilder: gerade Leitung und saubere Kreuzung sind gültig", () => {
    expect(regeln(bild(gerade))).toEqual([]);
    expect(regeln(kreuz())).toEqual([]);
  });

  it("Verstoß: Segment im Baustein", () => {
    const b = bild({ ...gerade, bausteine: [kasten(96, -32, 112, 64)] });
    expect(regeln(b)).toEqual(["im-baustein"]);
  });

  it("Verstoß: Segment durch eine Beschriftung", () => {
    const marken = [
      { text: "[3]", kasten: { x: 96, y: -7, breite: 25, hoehe: 14 } },
    ];
    expect(regeln(bild({ ...gerade, marken }))).toEqual(["durch-beschriftung"]);
  });

  it("Verstoß: Pin schräg oder von innen angefahren", () => {
    const senkrecht = bild({
      anschluesse: [quelle(0, 0, 0), senke(0, 160, 64)],
      segmente: zug(0, [0, 0], [160, 0], [160, 64]),
    });
    // Die senkrechte Leitung läuft dabei auch an der Blase entlang.
    expect(regeln(senkrecht)).toEqual(["im-baustein", "pin-anfahrt"]);
    const schraeg = bild({
      anschluesse: [quelle(0, 0, 0), senke(0, 160, 64)],
      segmente: zug(0, [0, 0], [160, 64]),
    });
    expect(regeln(schraeg)).toContain("schraeg");
    const vonInnen = bild({
      anschluesse: [quelle(0, 0, 0), senke(0, 160, 0)],
      segmente: zug(0, [0, 0], [0, 64], [200, 64], [200, 0], [160, 0]),
    });
    expect(regeln(vonInnen)).toContain("pin-anfahrt");
  });

  it("Verstoß: Überschießen über den Pin", () => {
    const b = bild({ ...gerade, segmente: zug(0, [0, 0], [336, 0]) });
    expect(regeln(b)).toContain("ueberschiessen");
    const freiesEnde = bild({
      ...gerade,
      segmente: [...gerade.segmente, ...zug(0, [160, 0], [160, 48])],
      punkte: [{ x: 160, y: 0, netz: 0 }],
    });
    expect(regeln(freiesEnde)).toEqual(["ueberschiessen"]);
  });

  it("Verstoß: Überlappung auf einer Linie", () => {
    const b = bild({
      anschluesse: [...gerade.anschluesse, quelle(1, 0, 64), senke(1, 320, 64)],
      segmente: [
        ...gerade.segmente,
        ...zug(1, [0, 64], [64, 64], [64, 0], [256, 0], [256, 64], [320, 64]),
      ],
    });
    expect(regeln(b)).toContain("ueberlappung");
  });

  it("Verstoß: Berührung", () => {
    // Eine Ecke von Netz 1 liegt auf Netz 0.
    const b = bild({
      anschluesse: [
        ...gerade.anschluesse,
        quelle(1, 0, -64),
        senke(1, 320, -64),
      ],
      segmente: [
        ...gerade.segmente,
        ...zug(1, [0, -64], [160, -64], [160, 0]),
        ...zug(1, [160, -64], [320, -64]),
      ],
      punkte: [{ x: 160, y: -64, netz: 1 }],
    });
    expect(regeln(b)).toContain("beruehrung");
  });

  it("Verstoß: Kreuzung zu nah am Knick oder Pin", () => {
    expect(regeln(kreuz(8))).toEqual(["kreuzung-zu-nah"]);
  });

  it("Verstoß: Kreuzung gleicher Kennfarbe", () => {
    expect(regeln({ ...kreuz(), farben: [2, 2] })).toEqual(["gleiche-farbe"]);
    expect(regeln({ ...kreuz(), farben: [1, null] })).toEqual([
      "gleiche-farbe",
    ]);
  });

  it("Verstoß: Kreuzung ohne Namensschild", () => {
    const b = kreuz();
    expect(regeln({ ...b, schilder: b.schilder.slice(1) })).toEqual([
      "kreuzung-ohne-schild",
    ]);
  });

  it("Verstoß: zu enge Parallele", () => {
    const b = bild({
      anschluesse: [...gerade.anschluesse, quelle(1, 0, 64), senke(1, 320, 64)],
      segmente: [
        ...gerade.segmente,
        ...zug(1, [0, 64], [64, 64], [64, 8], [256, 8], [256, 64], [320, 64]),
      ],
    });
    expect(regeln(b)).toEqual(["zu-eng"]);
  });

  it("Verstoß: Vierer-Knoten", () => {
    const b = bild({
      anschluesse: [
        ...gerade.anschluesse,
        senke(0, 320, -64),
        senke(0, 320, 64),
      ],
      segmente: [
        ...gerade.segmente,
        ...zug(0, [320, -64], [160, -64], [160, 64], [320, 64]),
      ],
    });
    expect(regeln(b)).toEqual(["vierer-knoten"]);
  });

  it("Verstoß: Abzweig ohne Punkt und Punkt auf einer Kreuzung", () => {
    const abzweig = bild({
      anschluesse: [...gerade.anschluesse, senke(0, 320, 64)],
      segmente: [...gerade.segmente, ...zug(0, [160, 0], [160, 64], [320, 64])],
    });
    expect(regeln(abzweig)).toEqual(["abzweig-ohne-punkt"]);
    const punkt = { ...kreuz(), punkte: [{ x: 160, y: 0, netz: 0 }] };
    expect(regeln(punkt)).toEqual(["punkt-auf-kreuzung", "punkt-ohne-abzweig"]);
  });

  it("Verstoß: Überlappung von Bausteinen", () => {
    const b = bild({
      bausteine: [kasten(0, 0, 112, 64), kasten(120, 0, 112, 64)],
    });
    expect(regeln(b)).toEqual(["bausteine-ueberlappen"]);
  });

  it("Verstoß: offener belegter Pin", () => {
    const b = bild({ anschluesse: gerade.anschluesse });
    expect(regeln(b)).toEqual(["offener-pin"]);
  });

  it("Verstoß: Leitung an der Kante eines Bausteins", () => {
    const b = bild({
      ...gerade,
      bausteine: [kasten(96, 0, 112, 64)],
    });
    expect(regeln(b)).toEqual(["im-baustein"]);
  });

  it("Verstoß: Netz in zwei unverbundenen Stücken", () => {
    const b = bild({
      anschluesse: [
        ...gerade.anschluesse,
        quelle(0, 0, 128),
        senke(0, 320, 128),
      ],
      segmente: [...gerade.segmente, ...zug(0, [0, 128], [320, 128])],
    });
    expect(regeln(b)).toEqual(["getrennt"]);
  });

  it("Verstoß: am Pin nur die Fahne eines fremden Netzes", () => {
    const b = bild({
      anschluesse: gerade.anschluesse,
      fahnen: [schild(7, 0, 0, 24), schild(7, 320, 0, 285)],
    });
    expect(regeln(b)).toEqual(["offener-pin"]);
  });

  it("Verstoß: Punkt auf gerader Leitung", () => {
    const b = bild({ ...gerade, punkte: [{ x: 160, y: 0, netz: 0 }] });
    expect(regeln(b)).toEqual(["punkt-ohne-abzweig"]);
  });

  it("Verstoß: Beschriftungen übereinander", () => {
    const marke = {
      text: "[3]",
      kasten: { x: 96, y: 8, breite: 25, hoehe: 14 },
    };
    expect(regeln(bild({ ...gerade, marken: [marke, marke] }))).toEqual([
      "beschriftung-ueberlappt",
    ]);
  });
});

// ------------------------------------------------------------ erfundene Chips

const einBit = (name: string) => ({ name, breite: 1 });
const teil = (id: string, ein: string[], getaktet = false) => ({
  id,
  name: id,
  eingaenge: ein.map(einBit),
  ausgaenge: [einBit("out")],
  getaktet,
});
const ein = (pin: number) => ({ baustein: null, pin });
const an = (baustein: string, pin = 0) => ({ baustein, pin });

/** Mehrheit aus drei Eingängen; kein Kurs-Chip. */
const mehrheit: Netzliste = {
  eingaenge: ["a", "b", "c"].map(einBit),
  ausgaenge: [einBit("out")],
  bausteine: [
    teil("Und1", ["x", "y"]),
    teil("Und2", ["x", "y"]),
    teil("Und3", ["x", "y"]),
    teil("Oder", ["x", "y", "z"]),
  ],
  netze: [
    { name: "a", treiber: ein(0), senken: [an("Und1"), an("Und3")] },
    { name: "b", treiber: ein(1), senken: [an("Und1", 1), an("Und2")] },
    { name: "c", treiber: ein(2), senken: [an("Und2", 1), an("Und3", 1)] },
    { name: "ab", treiber: an("Und1"), senken: [an("Oder")] },
    { name: "bc", treiber: an("Und2"), senken: [an("Oder", 1)] },
    { name: "ac", treiber: an("Und3"), senken: [an("Oder", 2)] },
    { name: "out", treiber: an("Oder"), senken: [ein(0)] },
  ],
};

/** Zwei Teile im Kreis, eines davon getaktet. */
/** Ring über drei Teile, der Ausgang zweigt vor dem Speicher ab. */
const kreis = (getaktet: boolean): Netzliste => ({
  eingaenge: ["a", "b"].map(einBit),
  ausgaenge: [einBit("out")],
  bausteine: [
    teil("Misch", ["x", "y"]),
    teil("Tor", ["x", "y"]),
    teil("Halt", ["x"], getaktet),
  ],
  netze: [
    { name: "a", treiber: ein(0), senken: [an("Misch")] },
    { name: "b", treiber: ein(1), senken: [an("Tor", 1)] },
    { name: "m", treiber: an("Misch"), senken: [an("Tor"), ein(0)] },
    { name: "t", treiber: an("Tor"), senken: [an("Halt")] },
    { name: "echo", treiber: an("Halt"), senken: [an("Misch", 1)] },
  ],
});

describe("Führung mit erfundenen Chips", () => {
  it("Mehrheit: kreuzende Netze sind gefärbt und an jedem Ende benannt", () => {
    const b = zeichne(mehrheit);
    expect(pruefeGeometrie(b)).toEqual([]);
    expect(b.kreuzungen.length).toBeGreaterThan(0);
    for (const { netze } of b.kreuzungen) {
      const [x, y] = netze.map((n) => b.farben[n]);
      expect(x).not.toBe(y);
      for (const n of netze) {
        const texte = b.schilder.filter((s) => s.netz === n).map((s) => s.text);
        const { name, senken } = mehrheit.netze[n];
        expect(texte).toEqual(Array(senken.length + 1).fill(name));
      }
    }
    expect(b.fahnen).toEqual([]);
  });

  it("Rückkopplung über ein getaktetes Teil wird gezeichnet", () => {
    const b = zeichne(kreis(true));
    expect(pruefeGeometrie(b)).toEqual([]);
    expect(b.fahnen).toEqual([]);
    const [misch, tor, halt] = b.bausteine;
    expect(tor.x).toBeGreaterThan(misch.x);
    expect(halt.x).toBeGreaterThan(tor.x);
  });

  it("Rein kombinatorische Schleife wird abgelehnt", () => {
    expect(fuehre(kreis(false))).toBeNull();
  });

  it("Konstanten, Busteile und unbenutzte Ausgänge bekommen ihre Marken", () => {
    const b = zeichne({
      eingaenge: [{ name: "a", breite: 16 }],
      ausgaenge: [einBit("out")],
      bausteine: [
        {
          ...teil("T", []),
          eingaenge: [{ name: "x", breite: 1, teil: "[3]" }, einBit("y")],
        },
      ],
      netze: [
        { name: "a", treiber: ein(0), senken: [an("T")] },
        { name: "true", treiber: null, senken: [an("T", 1)], konstante: 1 },
        { name: "rest", treiber: an("T"), senken: [] },
      ],
    });
    expect(pruefeGeometrie(b)).toEqual([]);
    expect(b.konstanten.map((k) => k.text)).toEqual(["1"]);
    expect(b.marken.map((m) => m.text)).toEqual(["[3]"]);
    expect(b.fahnen.map((f) => f.text)).toEqual(["rest"]);
  });
});

describe("Kennfarben", () => {
  it("DSATUR: Nachbarn verschieden, Gleichstand nach Reihenfolge, keine Farbe ohne Kreuzung", () => {
    expect(dsatur(4, [[1, 2]], 5)).toEqual([null, 1, 2, null]);
    const alle: [number, number][] = [];
    for (let i = 0; i < 6; i++) {
      for (let j = i + 1; j < 6; j++) alle.push([i, j]);
    }
    expect(dsatur(6, alle, 5)).toEqual([1, 2, 3, 4, 5, null]);
  });
});

// ------------------------------------------------------- Kriterien 3, 4 und 5

const lagenOhne = (lagen: Lagen, id: string) =>
  Object.fromEntries(Object.entries(lagen).filter(([k]) => k !== id));

describe("Stabilität", () => {
  it("Stabil: gleiche Eingabe gibt gleiches Bild", () => {
    for (const seed of [3, 11, 42]) {
      const netzliste = zufallsNetzliste(seed);
      expect(zeichne(netzliste)).toEqual(zeichne(structuredClone(netzliste)));
      const { lagen } = zeichne(netzliste);
      expect(zeichne(netzliste, lagen)).toEqual(zeichne(netzliste, lagen));
    }
  });

  it("Stabil: Verschieben eines Bausteins bewegt keinen anderen", () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const netzliste = zufallsNetzliste(seed, { bausteine: 12 });
      const vorher = zeichne(netzliste).lagen;
      const { id } = netzliste.bausteine[seed % 12];
      // Mitten auf einen anderen Baustein gezogen: er rastet daneben ein.
      const ziel = vorher[netzliste.bausteine[(seed + 1) % 12].id];
      const neu = raste(netzliste, vorher, id, ziel);
      expect(neu).not.toEqual(ziel);
      const nachher = zeichne(netzliste, { ...vorher, [id]: neu }).lagen;
      expect(nachher[id]).toEqual(neu);
      expect(lagenOhne(nachher, id)).toEqual(lagenOhne(vorher, id));
    }
  });

  it("Stabil: ein neuer Baustein bewegt keinen anderen", () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const netzliste = zufallsNetzliste(seed, { bausteine: 12 });
      const vorher = zeichne(netzliste).lagen;
      const mehr: Netzliste = {
        ...netzliste,
        bausteine: [teil("neu", ["x", "y"]), ...netzliste.bausteine],
      };
      const nachher = zeichne(mehr, vorher);
      expect(lagenOhne(nachher.lagen, "neu")).toEqual(vorher);
      expect(pruefeGeometrie(nachher)).toEqual([]);
    }
  });

  it("Stabil: ein neu verbundener Baustein bewegt keinen anderen", () => {
    for (const seed of SEEDS.slice(0, 100)) {
      const netzliste = zufallsNetzliste(seed, { bausteine: 10 });
      // Eng gezogene Bausteine: Jeder rastet beim selben Ziel daneben ein.
      let lagen: Lagen = {};
      for (const { id } of netzliste.bausteine) {
        lagen = { ...lagen, [id]: raste(netzliste, lagen, id, { x: 0, y: 0 }) };
      }
      const vorher = zeichne(netzliste, lagen).lagen;
      expect(vorher).toEqual(lagen);
      const quelle = netzliste.bausteine[seed % 10];
      const mehr: Netzliste = {
        ...netzliste,
        bausteine: [...netzliste.bausteine, teil("neu", ["x"])],
        netze: [
          ...netzliste.netze.filter(
            (n) => n.treiber?.baustein !== quelle.id || n.treiber.pin !== 0,
          ),
          {
            name: "einSehrLangerNetzname",
            treiber: { baustein: quelle.id, pin: 0 },
            senken: [{ baustein: "neu", pin: 0 }],
          },
        ],
      };
      const nachher = zeichne(mehr, vorher);
      expect(lagenOhne(nachher.lagen, "neu")).toEqual(vorher);
      expect(pruefeGeometrie(nachher)).toEqual([]);
    }
  });
});

describe("Güte", () => {
  it(
    "Sparsam: planare Netze fast ohne Kreuzung, wenige Fahnen",
    LANGSAM,
    () => {
      let ohneKreuzung = 0;
      for (const seed of SEEDS) {
        const b = zeichne(zufallsNetzliste(seed, { planar: true }));
        expect(pruefeGeometrie(b)).toEqual([]);
        if (b.kreuzungen.length === 0) ohneKreuzung++;
      }
      let netze = 0;
      let fahnen = 0;
      for (const { netzliste, bild: b } of bilder()) {
        netze += netzliste.netze.length;
        fahnen += fahnenNetze(b).size;
        // Kennfarbe genau für Netze mit Kreuzung, nur aus der festen Reihe.
        const gekreuzt = new Set(b.kreuzungen.flatMap((k) => k.netze));
        b.farben.forEach((farbe, n) => {
          expect(farbe !== null).toBe(gekreuzt.has(n));
          if (farbe !== null) {
            expect(farbe).toBeGreaterThanOrEqual(1);
            expect(farbe).toBeLessThanOrEqual(KENNFARBEN);
          }
        });
      }
      const planar = ohneKreuzung / SEEDS.length;
      console.info(
        `Sparsam: ${(100 * planar).toFixed(1)} % der planaren Netzlisten ohne Kreuzung, ` +
          `${((100 * fahnen) / netze).toFixed(3)} % Fahnen (${fahnen} von ${netze} Netzen)`,
      );
      expect(planar).toBeGreaterThanOrEqual(0.95);
      expect(fahnen / netze).toBeLessThanOrEqual(0.02);
    },
  );

  it("Zeit: 64 Bausteine in unter 50 ms", () => {
    const listen = [1, 2, 3, 4, 5].map((seed) =>
      zufallsNetzliste(seed, { bausteine: 64 }),
    );
    for (const n of listen) zeichne(n);
    const zeiten = listen.map((netzliste) => {
      const start = performance.now();
      zeichne(netzliste);
      return performance.now() - start;
    });
    console.info(
      `Zeit: 64 Bausteine in ${zeiten.map((z) => z.toFixed(1)).join(" / ")} ms (Raster ${RASTER} pt)`,
    );
    const median = [...zeiten].sort((a, b) => a - b)[2];
    expect(median).toBeLessThan(50);
  });
});

/** `Not` aus einem `Nand`: `in` links, `out` rechts. */
const nicht: Netzliste = {
  eingaenge: [einBit("in")],
  ausgaenge: [einBit("out")],
  bausteine: [teil("Nand", ["a", "b"])],
  netze: [
    { name: "in", treiber: ein(0), senken: [an("Nand"), an("Nand", 1)] },
    { name: "out", treiber: an("Nand"), senken: [ein(0)] },
  ],
};

describe("Rahmenpins (F1)", () => {
  const rahmenpin = (b: Bild, art: "eingang" | "ausgang") => {
    const a = b.anschluesse.find((x) => x.art === art);
    if (!a) throw new Error(art);
    return a;
  };

  it("weichen einem Teil entlang ihres Rands aus; nur sie bewegen sich", () => {
    const b = zeichne(nicht);
    const out = rahmenpin(b, "ausgang");
    // Das Teil genau auf den Kasten von `out` legen.
    const lagen = { Nand: { x: out.x, y: out.y } };
    const weg = weiche(nicht, lagen, 1, b.anschluesse);
    expect(Object.keys(weg)).toEqual([rahmenSchluessel("ausgang", "out")]);
    const neu = weg["aus:out"];
    expect(neu.x).toBe(out.pin.x);
    expect(Math.abs(neu.y % 16)).toBe(0);
    // Danach liegt `out` frei.
    const fest = fuehre(nicht, lagen, 1, { rahmen: weg });
    expect(fest).not.toBeNull();
    const teilKasten = fest?.bausteine[0];
    const outKasten = fest && rahmenpin(fest, "ausgang");
    if (!teilKasten || !outKasten) throw new Error("kein Bild");
    const ueber =
      outKasten.x < teilKasten.x + teilKasten.breite &&
      teilKasten.x < outKasten.x + outKasten.breite &&
      outKasten.y < teilKasten.y + teilKasten.hoehe &&
      teilKasten.y < outKasten.y + outKasten.hoehe;
    expect(ueber).toBe(false);
  });

  it("weicht nicht, wenn nichts im Weg ist", () => {
    const b = zeichne(nicht);
    const lagen = { Nand: { x: b.bausteine[0].x, y: b.bausteine[0].y } };
    expect(weiche(nicht, lagen, 1, b.anschluesse)).toEqual({});
  });

  it("rastet einen gezogenen Pin in seiner Spalte auf das Raster", () => {
    const b = zeichne(nicht);
    const ein_ = rahmenpin(b, "eingang");
    const lagen = { Nand: { x: b.bausteine[0].x, y: b.bausteine[0].y } };
    const ziel = rasteRahmen(
      nicht,
      lagen,
      "ein:in",
      ein_.pin.y + 101,
      1,
      b.anschluesse,
    );
    expect(ziel).toEqual({ x: ein_.pin.x, y: expect.any(Number) });
    expect(Math.abs((ziel?.y ?? 1) % 16)).toBe(0);
    expect(Math.abs((ziel?.y ?? 0) - (ein_.pin.y + 101))).toBeLessThanOrEqual(
      8,
    );
    expect(
      rasteRahmen(nicht, lagen, "ein:gibtsnicht", 0, 1, b.anschluesse),
    ).toBeUndefined();
  });
});
