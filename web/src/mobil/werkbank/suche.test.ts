import { naechster, treffer } from "./suche";

describe("Suchen", () => {
  it("findet wörtlich und ohne Überschneidung", () => {
    expect(treffer("Not(in=a); not(in=A);", "in=a")).toEqual([4]);
    expect(treffer("aaaa", "aa")).toEqual([0, 2]);
    expect(treffer("a.b", ".")).toEqual([1]);
    expect(treffer("abc", "")).toEqual([]);
  });

  it("beginnt am Ende wieder von vorn", () => {
    expect(naechster([2, 9], 3)).toBe(9);
    expect(naechster([2, 9], 10)).toBe(2);
    expect(naechster([], 0)).toBeUndefined();
  });
});
