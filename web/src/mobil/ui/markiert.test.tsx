import { render } from "@testing-library/react";
import { markiert, zerlege } from "./markiert";

describe("zerlege", () => {
  it("erkennt die Arten und entfernt die Marken", () => {
    expect(
      zerlege("`CHIP` `Xor`: `out` is `1` on a *pin*, `a[0..7]` too."),
    ).toEqual([
      { text: "CHIP", art: "keyword" },
      { text: " " },
      { text: "Xor", art: "chip" },
      { text: ": " },
      { text: "out", art: "pin" },
      { text: " is " },
      { text: "1", art: "wert" },
      { text: " on a " },
      { text: "pin", art: "begriff" },
      { text: ", " },
      { text: "a[0..7]", art: "pin" },
      { text: " too." },
    ]);
  });

  it("zählt auch negative und hexadezimale Zahlen als Wert", () => {
    expect(zerlege("`-32768` `0xFFFF`").filter((s) => s.art)).toEqual([
      { text: "-32768", art: "wert" },
      { text: "0xFFFF", art: "wert" },
    ]);
  });

  it("kennt Begriffe aus zwei Wörtern und in Zusammensetzungen", () => {
    expect(zerlege("*compare file*")).toEqual([
      { text: "compare file", art: "begriff" },
    ]);
    expect(zerlege("Der *Chip*-Name")).toEqual([
      { text: "Der " },
      { text: "Chip", art: "begriff" },
      { text: "-Name" },
    ]);
  });

  it.each([
    "a single ` backtick",
    "M * D * 2",
    'expected "*" or "/*"',
    "/* and */",
  ])("lässt %j als Text", (text) => {
    expect(zerlege(text)).toEqual([{ text }]);
  });

  it("nimmt ein Sternchen in Backticks als Code", () => {
    expect(zerlege("`a*b*c`")).toEqual([{ text: "a*b*c", art: "pin" }]);
  });
});

describe("markiert", () => {
  it("zeigt Code als <code>, Begriffe als <b> und keine Marken", () => {
    const { container } = render(<p>{markiert("`Nand` is a *gate*.")}</p>);

    expect(container.querySelector("code")?.textContent).toBe("Nand");
    expect(container.querySelector("b")?.textContent).toBe("gate");
    expect(container.textContent).toBe("Nand is a gate.");
  });

  it("bleibt in einem Flex-Elternteil ein Element", () => {
    const { container } = render(<p>{markiert("No part `Nto` here.")}</p>);

    expect(container.querySelector("p")?.childNodes).toHaveLength(1);
  });
});
