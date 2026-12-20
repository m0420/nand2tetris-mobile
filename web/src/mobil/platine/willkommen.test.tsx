import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import {
  emptyProgress,
  type ProgressData,
} from "@nand2tetris/components/stores/progress.store.js";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { willkommen } from "./modell";
import { PlatineAnsicht } from "./platine";

const HEUTE = "2026-03-20";
const mit = (...tage: string[]): ProgressData => ({
  ...emptyProgress(),
  days: Object.fromEntries(tage.map((tag) => [tag, 1])),
});
const nichts = () => undefined;

function zeige(fortschritt: ProgressData) {
  return render(
    <I18nProvider i18n={i18n}>
      <PlatineAnsicht
        kapitel="01"
        fortschritt={fortschritt}
        heute={HEUTE}
        begruesst
        onBegruesst={nichts}
        onChip={nichts}
        onVorschau={nichts}
        onGrundstein={nichts}
        onNaechstes={nichts}
        onWerkzeug={nichts}
        onZurueck={nichts}
      />
    </I18nProvider>,
  );
}

const FAELLE: [string, ProgressData, boolean][] = [
  ["noch nie geübt", emptyProgress(), false],
  ["heute geübt", mit(HEUTE), false],
  ["gestern geübt, die Serie läuft noch", mit("2026-03-19"), false],
  ["lange nicht geübt", mit("2026-03-01", "2026-03-02"), true],
];

describe("Willkommen zurück", () => {
  it.each(FAELLE)("%s", (_name, fortschritt, erwartet) => {
    expect(willkommen(fortschritt, HEUTE)).toBe(erwartet);
    zeige(fortschritt);
    expect(screen.queryByText(/Welcome back/) !== null).toBe(erwartet);
  });

  it("nennt die beste Serie und keine verlorenen Tage", () => {
    zeige(mit("2026-03-01", "2026-03-02"));
    const karte = screen.getByText(/Welcome back/);
    expect(karte.textContent).toBe("Welcome back. Your best streak: 2 days.");
  });
});
