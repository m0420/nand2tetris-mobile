import { EditorState } from "@codemirror/state";
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { hdl as xor } from "@nand2tetris/projects/project_01/04_xor.js";
import { fireEvent, render, screen } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { allowedParts } from "../../shell/part_picker";
import { EbenenWurzel } from "../ebenen/ebenen_wurzel";
import { ebenen } from "../ebenen/speicher";
import { BauteilBlatt } from "./bauteil_blatt";
import {
  bauteilEinsetzen,
  namen,
  WerkbankTastaturzeile,
} from "./tastaturzeile";

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    I18nProvider,
    { i18n },
    createElement(EbenenWurzel, null, children),
  );

const zeile = (quelltext: string, ausfuehren = vi.fn()) =>
  createElement(WerkbankTastaturzeile, {
    namen: namen(quelltext),
    ausfuehren,
    onBauteil: vi.fn(),
  });

const beschriftungen = () =>
  screen.getAllByRole("button").map((k) => k.getAttribute("aria-label"));

const HDL = `// IN x; a=y
CHIP Xor {
    IN a, b;
    OUT out;

    PARTS:
    Not(in=b, out=notb);
    And(a=a, b=notb, out=w1);
    And(a=w2, b=true, out=out);
    Not(in=a[0..3], out=w2);
}`;

afterEach(() => ebenen.sende({ art: "alleSchliessen" }));

describe("Namensliste", () => {
  const erwartet = ["a", "b", "out", "notb", "w1", "w2", "true", "false"];

  it("nennt eigene Pins in Dateireihenfolge, dann Drähte, dann Konstanten", () => {
    expect(namen(HDL)).toEqual(erwartet);
  });

  it("ist an drei Cursorstellen dieselbe", () => {
    const listen = [0, HDL.indexOf("And("), HDL.length].map((anchor) =>
      namen(
        EditorState.create({ doc: HDL, selection: { anchor } }).doc.toString(),
      ),
    );

    expect(listen).toEqual([erwartet, erwartet, erwartet]);
  });

  it("hält halb getippten Text aus", () => {
    expect(namen("CHIP X { IN a, b\n OUT out; PARTS: Not(in=")).toEqual([
      "a",
      "b",
      "out",
      "true",
      "false",
    ]);
  });
});

describe("Tasten der Tastaturzeile", () => {
  it("zeigt Bauteil + links, die Namen und ⌄ rechts", () => {
    render(zeile(HDL), { wrapper });

    const tasten = beschriftungen();

    expect(tasten[0]).toBe("Part +");
    expect(tasten.at(-1)).toBe("Hide keyboard");
    expect(tasten.slice(8, 16)).toEqual([
      "a",
      "b",
      "out",
      "notb",
      "w1",
      "w2",
      "true",
      "false",
    ]);
  });

  it("gibt jeden Druck als Befehl an den Editor", () => {
    const ausfuehren = vi.fn();
    render(zeile(HDL, ausfuehren), { wrapper });

    fireEvent.click(screen.getByRole("button", { name: "a" }));

    expect(ausfuehren).toHaveBeenCalledOnce();
  });
});

const PLATZHALTER = "//// Replace this comment with your code.";

const einsetzen = (doc: string, signatur: string, anchor = 0) => {
  const state = EditorState.create({ doc, selection: { anchor } });
  return state.update(bauteilEinsetzen(state, signatur)).state;
};

describe("Bauteil einsetzen", () => {
  const NAND = "Nand(a= , b= , out= );";

  it("Bauteil: das erste ersetzt genau die Platzhalterzeile", () => {
    const nachher = einsetzen(xor, NAND);

    expect(nachher.doc.toString()).toBe(
      xor.replace(`    ${PLATZHALTER}`, `    ${NAND}`),
    );
    expect(
      nachher.sliceDoc(0, nachher.selection.main.head).endsWith("Nand(a= "),
    ).toBe(true);
  });

  it("Bauteil: das zweite landet unter der Cursorzeile", () => {
    const erstes = einsetzen(xor, NAND);
    const zweites = einsetzen(
      erstes.doc.toString(),
      "Not(in= , out= );",
      erstes.selection.main.head,
    );

    const zeilen = zweites.doc.toString().split("\n");
    const stelle = zeilen.indexOf(`    ${NAND}`);
    expect(zeilen[stelle + 1]).toBe("    Not(in= , out= );");
    expect(zeilen[stelle + 2]).toBe("}");
    // Kein Anschluss ist ausgefüllt.
    for (const rechts of zweites.doc.toString().matchAll(/\w= ([^,)]*)/g)) {
      expect(rechts[1]).toBe("");
    }
  });
});

describe("Bauteil-Blatt", () => {
  const blatt = (teile: string[], onWahl = vi.fn()) =>
    createElement(BauteilBlatt, {
      offen: true,
      teile,
      onWahl,
      onSchliessen: vi.fn(),
    });
  // Der Titel einer Zeile ist der erste Text neben dem Pfeil, nicht ihre Pins.
  const titelVon = (zeile: Element) =>
    zeile.querySelector('[class*="mitte"] > :first-child')?.textContent;
  const liste = () => screen.getAllByRole("listitem").map(titelVon);

  it("Reihenfolge: die Liste ist die von allowedParts", async () => {
    const teile = allowedParts("01", "Xor");
    render(blatt(teile), { wrapper });

    await screen.findAllByText("a, b → out");

    expect(liste()).toEqual(teile);
    expect(liste()).not.toEqual([...teile].sort());
  });

  it("Reihenfolge: die Suche filtert, ohne umzusortieren", async () => {
    const teile = allowedParts("01", "Xor");
    render(blatt(teile), { wrapper });
    await screen.findAllByText("a, b → out");

    fireEvent.change(screen.getByRole("textbox", { name: "Search parts" }), {
      target: { value: "mux" },
    });

    expect(liste()).toEqual(
      teile.filter((name) => name.toLowerCase().includes("mux")),
    );
  });

  it("Reihenfolge: Überschriften nennen die Herkunft, ohne umzusortieren", async () => {
    render(blatt([...allowedParts("01", "Xor"), "Mine"]), { wrapper });
    await screen.findAllByText("a, b → out");

    expect(
      screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
    ).toEqual(["Built in", "Chapter 1", "Your own"]);
  });

  it("zeigt je Chip die Eingänge links und die Ausgänge rechts", async () => {
    render(blatt(["Nand", "ALU"]), { wrapper });

    await screen.findAllByText("a, b → out");
    expect(
      screen.getByText("x, y, zx, nx, zy, ny, f, no → out, zr, ng"),
    ).toBeTruthy();
    expect(screen.getAllByText("a, b → out")).toHaveLength(1);
  });

  it("setzt die Signatur mit leeren Anschlüssen ein", async () => {
    const onWahl = vi.fn();
    render(blatt(allowedParts("01", "Xor"), onWahl), { wrapper });

    await screen.findAllByText("in → out");
    const not = screen
      .getAllByRole("listitem")
      .find((zeile) => titelVon(zeile) === "Not");
    fireEvent.click(not?.querySelector("button") as HTMLElement);

    expect(onWahl).toHaveBeenCalledWith("Not(in= , out= );");
  });
});
