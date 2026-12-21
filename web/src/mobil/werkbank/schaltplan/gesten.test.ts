import { touch } from "../../theme/touch";
import {
  beiTipp,
  type Ereignis,
  einpassen,
  fang,
  type Geste,
  geste,
  lupenOrt,
  RUHE,
  rollen,
  rollSchritt,
  trefferPin,
  type Wirkung,
  type Ziel,
  zoomAn,
  zuBild,
  zurStrecke,
  zuWelt,
  zweiFinger,
} from "./gesten";

const zooms = [0.5, 0.75, 1, 1.5, 2];
const pin = (x: number, y = 0, name = "p") => ({ x, y, name });

// Die Abnahme zählt Testnamen im Log; grüne Tests nennt Vitest sonst nicht.
beforeEach(({ task }) => console.log(task.name));

describe("schaltplan gesten", () => {
  it("Griff: der Trefferradius ist bei jedem Zoom mindestens 22 pt", () => {
    for (const zoom of zooms) {
      // 22 pt auf dem Bildschirm, in Weltkoordinaten umgerechnet.
      expect(trefferPin([pin(22 / zoom)], pin(0), zoom)).toBeDefined();
      expect(trefferPin([pin(23 / zoom)], pin(0), zoom)).toBeUndefined();
    }
  });

  it("Griff: von zwei Pins im Radius gewinnt der nähere Mittelpunkt", () => {
    const pins = [pin(0, 0, "a"), pin(0, 48, "b")];
    for (const zoom of [0.5, 0.75]) {
      expect(trefferPin(pins, pin(0, 20), zoom)?.name).toBe("a");
      expect(trefferPin(pins, pin(0, 28), zoom)?.name).toBe("b");
    }
  });

  it("Griff: unter zoom-edit-min holt ein Tipp 100 % und wählt nichts", () => {
    expect(beiTipp(0.5)).toBe("Zoom auf 100 %");
    expect(beiTipp(touch["zoom-edit-min"] - 0.01)).toBe("Zoom auf 100 %");
    expect(beiTipp(touch["zoom-edit-min"])).toBe("waehlen");
    expect(beiTipp(2)).toBe("waehlen");
  });

  it("Griff: der Fang greift innerhalb 32 pt und nicht darüber", () => {
    for (const zoom of zooms) {
      expect(fang([pin(32 / zoom)], pin(0), zoom)).toBeDefined();
      expect(fang([pin(32.5 / zoom)], pin(0), zoom)).toBeUndefined();
    }
  });

  const lauf = (ereignisse: Ereignis[], zoom = 1) => {
    let zustand: Geste = RUHE;
    const wirkungen: Wirkung[] = [];
    for (const e of ereignisse) {
      const [neu, wirkung] = geste(zustand, e, zoom);
      zustand = neu;
      if (wirkung) wirkungen.push(wirkung);
    }
    return wirkungen;
  };
  const p = (x: number, y = 0) => ({ x, y });
  const ab = (ziel: Ziel, finger = 1, x = 0): Ereignis => ({
    art: "ab",
    finger,
    bild: p(x),
    ziel,
  });
  const zug = (x: number, finger = 1): Ereignis => ({
    art: "zug",
    finger,
    bild: p(x),
  });
  const auf = (x: number, zeit = 0, finger = 1): Ereignis => ({
    art: "auf",
    finger,
    bild: p(x),
    zeit,
  });
  const aPin: Ziel = { art: "pin", schluessel: "a" };
  const leer: Ziel = { art: "leer" };

  it("unterscheidet Tipp und Ziehen am Zitterweg", () => {
    expect(lauf([ab(aPin), zug(8), auf(8)])).toEqual([
      { art: "tipp", ziel: aPin, bild: p(8) },
    ]);
    expect(lauf([ab(aPin), zug(9), auf(90)])).toEqual([
      { art: "draht-los", von: "a", bild: p(90) },
    ]);
  });

  it("Griff: unter zoom-edit-min zieht ein Pin keinen Draht", () => {
    expect(lauf([ab(aPin), zug(40), auf(40)], 0.5).map((w) => w.art)).toEqual([
      "schwenk",
    ]);
  });

  it("legt einen gezogenen Baustein in Weltkoordinaten ab", () => {
    const teil: Ziel = { art: "teil", id: "Not#0", ecke: p(16, 32) };
    expect(lauf([ab(teil), zug(20), auf(50)], 0.5)).toEqual([
      { art: "teil-los", id: "Not#0", ecke: p(116, 32) },
    ]);
  });

  it("zieht einen Rahmenpin nur entlang des Rands und legt ihn ab", () => {
    const rahmen: Ziel = { art: "rahmen", schluessel: "ein:a", lage: p(0, 48) };
    const runter = (y: number, art: "zug" | "auf"): Ereignis =>
      art === "zug"
        ? { art, finger: 1, bild: p(30, y) }
        : { art, finger: 1, bild: p(30, y), zeit: 0 };
    expect(
      lauf([ab(rahmen), runter(40, "zug"), runter(40, "auf")], 0.5),
    ).toEqual([{ art: "rahmen-los", schluessel: "ein:a", y: 128 }]);
    // Ein Tipp bleibt ein Tipp: Er schaltet den Eingang.
    expect(lauf([ab(rahmen), auf(0)]).map((w) => w.art)).toEqual(["tipp"]);
  });

  it("ein zweiter Finger zoomt und verbindet nichts", () => {
    const wirkungen = lauf([
      ab(aPin),
      ab(leer, 2, 100),
      zug(-10),
      auf(-10),
      auf(100, 0, 2),
    ]);
    expect(wirkungen.map((w) => w.art)).toEqual(["zwei"]);
  });

  it("erkennt das Doppeltippen auf leerer Fläche", () => {
    expect(
      lauf([ab(leer), auf(0, 100), ab(leer), auf(0, 350)]).map((w) => w.art),
    ).toEqual(["tipp", "doppeltipp"]);
    expect(
      lauf([ab(leer), auf(0, 100), ab(leer), auf(0, 500)]).map((w) => w.art),
    ).toEqual(["tipp", "tipp"]);
  });

  it("nach einem langen Druck passiert beim Loslassen nichts", () => {
    expect(lauf([ab(aPin), { art: "lang" }, zug(40), auf(40)])).toEqual([]);
  });

  it("nach langem Druck auf einen Baustein: Ziehen zieht, Loslassen öffnet das Menü", () => {
    const teil: Ziel = { art: "teil", id: "Not#0", ecke: p(16, 32) };
    expect(lauf([ab(teil), { art: "lang" }, zug(40), auf(40)])).toEqual([
      { art: "teil-los", id: "Not#0", ecke: p(56, 32) },
    ]);
    expect(lauf([ab(teil), { art: "lang" }, auf(0)])).toEqual([
      { art: "menue", id: "Not#0" },
    ]);
  });

  it("abgebrochen heißt: nichts", () => {
    expect(
      lauf([ab(aPin), zug(40), { art: "abbruch", finger: 1 }, auf(40)]),
    ).toEqual([]);
  });

  it("zoomt um den Punkt unter den Fingern und hält die Grenzen", () => {
    const sicht = { zoom: 1, x: 10, y: 20 };
    const an = { x: 100, y: 100 };
    const welt = zuWelt(sicht, an);
    expect(zuBild(zoomAn(sicht, an, 2, 2), welt)).toEqual(an);
    expect(zoomAn(sicht, an, 9, 2).zoom).toBe(2);
    expect(zoomAn(sicht, an, 9, 3).zoom).toBe(3);
    expect(zoomAn(sicht, an, 0.1, 2).zoom).toBe(0.5);
    expect(zweiFinger(sicht, [p(0), p(100)], [p(0), p(200)], 2).zoom).toBe(2);
  });

  it("passt ein, höchstens in 100 %", () => {
    const klein = [{ x: 0, y: 0, breite: 100, hoehe: 100 }];
    expect(einpassen(klein, { breite: 400, hoehe: 400 })).toEqual({
      zoom: 1,
      x: 150,
      y: 150,
    });
    const gross = [{ x: 0, y: 0, breite: 4000, hoehe: 100 }];
    expect(einpassen(gross, { breite: 400, hoehe: 400 })).toMatchObject({
      zoom: 0.5,
      // Links weiter eingerückt: Die Taster ragen über ihren Kasten hinaus.
      x: 16 + (touch["target-min"] - touch["io-size"] / 2) / 2,
    });
  });

  it("rollt am Rand, höchstens mit 600 pt je Sekunde", () => {
    const flaeche = { breite: 400, hoehe: 400 };
    expect(rollen(p(200, 200), flaeche)).toEqual(p(0, 0));
    expect(rollen(p(20, 390), flaeche)).toEqual(p(300, -450));
    expect(rollen(p(-50, 200), flaeche)).toEqual(p(600, 0));
    expect(rollSchritt(p(600, -300), 100)).toEqual(p(60, -30));
  });

  it("setzt die Lupe über den Finger, am oberen Rand daneben", () => {
    const flaeche = { breite: 400, hoehe: 400 };
    expect(lupenOrt(p(200, 300), flaeche)).toEqual(p(200, 228));
    expect(lupenOrt(p(100, 40), flaeche)).toEqual(p(172, 48));
    expect(lupenOrt(p(300, 40), flaeche)).toEqual(p(228, 48));
  });

  it("misst den Abstand zum Draht", () => {
    expect(zurStrecke(p(5, 5), p(0), p(10))).toBe(5);
    expect(zurStrecke(p(20, 0), p(0), p(10))).toBe(10);
  });
});
