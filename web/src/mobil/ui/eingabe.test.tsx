/// <reference types="node" />

import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Eingabe } from "./eingabe";

describe("Eingabe", () => {
  it("schaltet Korrektur, Großschreibung und Prüfung ab", () => {
    render(
      <Eingabe
        label="Name"
        wert=""
        enterkeyhint="done"
        onAenderung={() => undefined}
      />,
    );
    const feld = screen.getByRole("textbox", { name: "Name" });

    expect(feld).toHaveAttribute("enterkeyhint", "done");
    expect(feld).toHaveAttribute("autocorrect", "off");
    expect(feld).toHaveAttribute("autocapitalize", "off");
    expect(feld).toHaveAttribute("autocomplete", "off");
    expect(feld).toHaveAttribute("spellcheck", "false");
  });

  // jsdom wendet CSS Modules nicht an, deshalb prüft der Test die Regel selbst.
  it("hat mindestens 16 px Schrift, damit iOS nicht zoomt", () => {
    const css = readFileSync("src/mobil/ui/eingabe.module.css", "utf8");

    expect(css).toContain(
      "--schrift-eingabe-groesse: max(var(--schrift-body-groesse), var(--abstand-4));",
    );
    expect(css).toContain("font-size: var(--schrift-eingabe-groesse);");
    expect(readFileSync("src/mobil/theme/tokens.gen.css", "utf8")).toContain(
      "--abstand-4: 16px;",
    );
  });

  it("meldet Änderungen und die Return-Taste, ohne die Seite zu laden", () => {
    const onAenderung = vi.fn();
    const onAbsenden = vi.fn();
    render(
      <Eingabe
        label="Name"
        wert=""
        enterkeyhint="done"
        onAenderung={onAenderung}
        onAbsenden={onAbsenden}
      />,
    );
    const feld = screen.getByRole("textbox");
    feld.focus();

    fireEvent.change(feld, { target: { value: "w1" } });
    const geladen = fireEvent.submit(feld);

    expect(onAenderung).toHaveBeenCalledWith("w1");
    expect(onAbsenden).toHaveBeenCalledTimes(1);
    expect(geladen).toBe(false);
    expect(feld).not.toHaveFocus();
  });
});
