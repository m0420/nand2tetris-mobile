import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { BADGES } from "@nand2tetris/components/stores/progress.badges.js";
import { emptyProgress } from "@nand2tetris/components/stores/progress.store.js";
import { CHIP_PROJECTS } from "@nand2tetris/projects/base.js";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { PlatineAnsicht } from "../platine/platine";
import { BauplanAnsicht } from "./bauplan";

const nichts = () => undefined;

/** Die Namen der Knöpfe von oben nach unten, je bis zum ersten Komma. */
function namen(ansicht: ReactNode): string[] {
  render(<I18nProvider i18n={i18n}>{ansicht}</I18nProvider>);
  return screen
    .getAllByRole("button")
    .flatMap((knopf) => knopf.getAttribute("aria-label")?.split(",") ?? [])
    .map((teil) => teil.trim());
}

describe("Reihenfolge", () => {
  afterEach(cleanup);

  it("der Bauplan listet 00 mit Nand und dann die Kapitel 1 bis 12", () => {
    const schichten = namen(
      <BauplanAnsicht
        fortschritt={emptyProgress()}
        onKapitel={nichts}
        onWeiter={nichts}
        onGrundstein={nichts}
        onWerkzeug={nichts}
      />,
    ).filter((name) => /^(Nand|Chapter \d+)$/.test(name));

    expect(schichten).toEqual([
      "Nand",
      ...Array.from({ length: 12 }, (_, i) => `Chapter ${i + 1}`),
    ]);
  });

  it("die Platine zeigt Nand vor den Chips in der Reihenfolge des Kurses", () => {
    const reihen = ["Nand", ...CHIP_PROJECTS["01"]];
    const bausteine = namen(
      <PlatineAnsicht
        kapitel="01"
        fortschritt={emptyProgress()}
        heute="2026-03-20"
        begruesst
        onBegruesst={nichts}
        onChip={nichts}
        onVorschau={nichts}
        onGrundstein={nichts}
        onNaechstes={nichts}
        onWerkzeug={nichts}
        onZurueck={nichts}
      />,
    ).filter((name) => reihen.includes(name));

    expect(bausteine).toEqual(reihen);
  });

  it("die Abzeichen folgen den Kapiteln", () => {
    expect(BADGES.map((b) => b.id)).toEqual([
      "first-green",
      "gates",
      "alu",
      "ram16k",
      "hack-program",
      "cpu",
      "computer",
      "assembler",
      "vm-1",
      "vm-2",
      "compiler-1",
      "compiler-2",
      "os",
      "streak-7",
    ]);
  });
});
