import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Katalog from "./seite";

const dateien = import.meta.glob<{ zustaende: { id: string }[] }>(
  "../**/*.zustaende.tsx",
  { eager: true },
);

const erwartet = Object.entries(dateien).flatMap(([pfad, modul]) => {
  const name = pfad.replace(/^\.\.\//, "").replace(/\.zustaende\.tsx$/, "");
  return modul.zustaende.map((z) => `${name}/${z.id}`);
});

describe("katalog", () => {
  afterEach(cleanup);

  it("zeigt jede *.zustaende.tsx in jedem Zustand", () => {
    render(<Katalog />);
    expect(Object.keys(dateien).length).toBeGreaterThanOrEqual(24);
    // Doppelte ids in einer Datei würden sich sonst verdecken.
    expect(new Set(erwartet).size).toBe(erwartet.length);
    expect(window.__katalog?.zustaende().sort()).toEqual(erwartet.sort());
  });

  it("rendert jeden Zustand", () => {
    render(<Katalog />);
    for (const id of erwartet) {
      act(() =>
        window.__katalog?.zeige(id, {
          theme: "light",
          schrift: 17,
          locale: "en",
        }),
      );
      expect(document.querySelector("[data-buehne]")?.childElementCount).toBe(
        1,
      );
    }
    // Wächst mit jedem Zustand; neben den anderen Tests reichen 5 s nicht.
  }, 20_000);
});
