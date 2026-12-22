import { expect, it, vi } from "vitest";
import { hinterlasseAbbild } from "./abbild";

it("das Abbild zeigt die gewählte Zeile und verschwindet danach", async () => {
  const schicht = document.createElement("div");
  schicht.innerHTML =
    "<div data-ebene='x'><select><option>a</option><option>b</option></select></div>";
  document.body.append(schicht);
  const ebene = schicht.firstElementChild as HTMLElement;
  (ebene.querySelector("select") as HTMLSelectElement).value = "b";

  const bewege = vi.fn();
  hinterlasseAbbild(ebene, bewege);
  ebene.remove();
  await Promise.resolve();

  expect(schicht.querySelector("select")?.value).toBe("b");
  expect(schicht.querySelector("[data-ebene]")).toBeNull();
  bewege.mock.calls[0][1]();
  expect(schicht.childElementCount).toBe(0);
  schicht.remove();
});
