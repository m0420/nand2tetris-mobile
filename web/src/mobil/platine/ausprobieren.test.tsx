import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Ausprobieren } from "./ausprobieren";

afterEach(cleanup);

async function zeige(chip: string) {
  render(
    <I18nProvider i18n={i18n}>
      <Ausprobieren chip={chip} />
    </I18nProvider>,
  );
  await waitFor(() => expect(screen.queryByRole("table")).not.toBeNull(), {
    timeout: 5000,
  });
}

const taster = (name: string) => screen.getByRole("button", { name });
const aktuell = () => document.querySelector("tr[aria-current]")?.textContent;
const ausgang = () =>
  screen.getByRole("img", { name: /^Output out/ }).getAttribute("aria-label");
const druecke = (name: string) => {
  fireEvent.pointerDown(taster(name), { button: 0 });
  fireEvent.pointerUp(taster(name), { button: 0 });
};

describe("Spickzettel von Nand", () => {
  it("setzt die Eingänge mit einer Zeile und zeigt den Ausgang im Symbol", async () => {
    await zeige("Nand");
    expect(aktuell()).toBe("001");
    expect(ausgang()).toBe("Output out, value 1");

    fireEvent.click(taster("Set a=1, b=1"));
    expect(aktuell()).toBe("110");
    expect(taster("a").getAttribute("aria-pressed")).toBe("true");
    expect(taster("b").getAttribute("aria-pressed")).toBe("true");
    expect(ausgang()).toBe("Output out, value 0");
  });

  it("markiert mit einem Taster die passende Zeile", async () => {
    await zeige("Nand");
    fireEvent.click(taster("Set a=1, b=1"));
    druecke("a");
    // a=0, b=1
    expect(aktuell()).toBe("011");
    expect(taster("a").getAttribute("aria-pressed")).toBe("false");
    expect(ausgang()).toBe("Output out, value 1");
  });
});

describe("Spickzettel von DFF", () => {
  it("hat keine Tabelle; der Ausgang folgt dem Eingang erst nach einem Takt", async () => {
    render(
      <I18nProvider i18n={i18n}>
        <Ausprobieren chip="DFF" />
      </I18nProvider>,
    );
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "in" })).not.toBeNull(),
    );
    expect(screen.queryByRole("table")).toBeNull();
    druecke("in");
    expect(ausgang()).toBe("Output out, value 0");
    fireEvent.click(screen.getByRole("button", { name: "Next clock cycle" }));
    expect(ausgang()).toBe("Output out, value 1");
  });
});
