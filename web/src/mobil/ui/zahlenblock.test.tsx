import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EbenenWurzel } from "../ebenen/ebenen_wurzel";
import { lies } from "../werkbank/zahlen";
import { type Format, Zahlenblock } from "./zahlenblock";

const fertig = vi.fn();

function zeige(format: Format, breite = 16) {
  render(
    <I18nProvider i18n={i18n}>
      <EbenenWurzel>
        <Zahlenblock
          offen
          titel="a"
          format={format}
          alt="0"
          lies={(text) => lies(text, breite, format)}
          onFertig={fertig}
          onSchliessen={() => undefined}
        />
      </EbenenWurzel>
    </I18nProvider>,
  );
}

const taste = (name: string) => screen.queryByRole("button", { name });
const tippe = (...namen: string[]) => {
  for (const name of namen) {
    fireEvent.click(screen.getByRole("button", { name }));
  }
};
const done = () =>
  screen.getByRole<HTMLButtonElement>("button", { name: "Done" });

describe("zahlenblock", () => {
  afterEach(() => {
    cleanup();
    fertig.mockClear();
  });

  it.each(["dez", "hex", "bin"] as const)("%s: nur die Tasten dazu", (f) => {
    zeige(f);
    for (const ziffer of ["A", "B", "C", "D", "E", "F"]) {
      expect(taste(ziffer) !== null, ziffer).toBe(f === "hex");
    }
    expect(taste("Toggle sign") !== null).toBe(f === "dez");
    expect(taste("7") !== null).toBe(f !== "bin");
    expect(taste("Delete")).not.toBeNull();
  });

  it("sperrt „Done“ ohne Zahl und bei zu großer, mit der Grenze", () => {
    zeige("dez");
    expect(done().disabled).toBe(true);
    tippe("3", "2", "7", "6", "8");
    expect(done().disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toContain("at most 32767");
    tippe("Delete");
    expect(done().disabled).toBe(false);
  });

  it("gibt das Bitmuster der Eingabe zurück", () => {
    zeige("dez");
    tippe("1", "Toggle sign", "Done");
    expect(fertig).toHaveBeenCalledWith(0xffff);
  });

  it("nimmt Hex-Ziffern", () => {
    zeige("hex");
    tippe("F", "F", "F", "F", "Done");
    expect(fertig).toHaveBeenCalledWith(0xffff);
  });
});
