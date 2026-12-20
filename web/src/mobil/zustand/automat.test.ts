import { act, renderHook } from "@testing-library/react";
import { type Automat, useAutomat } from "./automat";

type Stufe = "klein" | "gross";

const umschalten: Automat<Stufe, "um"> = (stufe) =>
  stufe === "klein" ? "gross" : "klein";

describe("useAutomat", () => {
  it("hält, was der Automat liefert", () => {
    const { result } = renderHook(() =>
      useAutomat<Stufe, "um">(umschalten, "klein"),
    );

    act(() => result.current[1]("um"));

    expect(result.current[0]).toBe("gross");
  });
});
