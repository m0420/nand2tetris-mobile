import {
  FileSystem,
  RecordFileSystemAdapter,
} from "@davidsouther/jiffies/fs.ts";
import { describe, expect, it } from "vitest";
import { eigeneChips, legeAn, pruefeName, rumpf } from "./chip_anlegen";

const neuesDateisystem = (dateien: Record<string, string> = {}) =>
  new FileSystem(new RecordFileSystemAdapter(dateien));

describe("legeAn", () => {
  it("legt den Rumpf von Mehrheit an, genau so", async () => {
    const fs = neuesDateisystem();
    expect(await legeAn(fs, "Mehrheit")).toEqual({
      pfad: "/projects/eigene/Mehrheit.hdl",
    });
    expect(await fs.readFile("/projects/eigene/Mehrheit.hdl")).toBe(
      "CHIP Mehrheit {\n    IN ;\n    OUT ;\n\n    PARTS:\n}\n",
    );
    expect(await eigeneChips(fs)).toEqual(["Mehrheit"]);
  });

  it("lehnt einen schon vorhandenen Namen ab und lässt die Datei in Ruhe", async () => {
    const fs = neuesDateisystem({
      "/projects/eigene/Mehrheit.hdl": "CHIP Mehrheit { PARTS: }",
    });
    expect(await legeAn(fs, "Mehrheit")).toEqual({ fehler: "vergeben" });
    expect(await legeAn(fs, "mehrheit")).toEqual({ fehler: "vergeben" });
    expect(await fs.readFile("/projects/eigene/Mehrheit.hdl")).toBe(
      "CHIP Mehrheit { PARTS: }",
    );
  });

  it("legt nichts an, wenn der Name ungültig ist", async () => {
    const fs = neuesDateisystem();
    expect(await legeAn(fs, "1Mehrheit")).toEqual({ fehler: "ungueltig" });
    expect(await eigeneChips(fs)).toEqual([]);
  });
});

describe("pruefeName", () => {
  it("nennt den Grund", () => {
    expect(pruefeName("", [])).toBe("leer");
    expect(pruefeName("Mehr heit", [])).toBe("ungueltig");
    expect(pruefeName("Mehr-heit", [])).toBe("ungueltig");
    expect(pruefeName("Größe", [])).toBe("ungueltig");
    expect(pruefeName("CHIP", [])).toBe("ungueltig");
    expect(pruefeName("Mehrheit2", [])).toBeUndefined();
  });

  it("kennt die Chips des Kurses und die eingebauten", async () => {
    // Ein eigener Chip dieses Namens würde den Kurs-Chip verdecken.
    const fs = neuesDateisystem();
    for (const name of ["Not", "HalfAdder", "ALU", "CPU", "Mux16"]) {
      expect(await legeAn(fs, name)).toEqual({ fehler: "vergeben" });
    }
  });
});

describe("rumpf", () => {
  it("hat keine Pins und keine Bauteile", () => {
    expect(rumpf("X")).not.toMatch(/\w+\(/);
  });
});
