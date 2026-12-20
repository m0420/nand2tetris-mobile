export function Gut({ leer }: { leer: boolean }) {
  return leer ? null : (
    <div style={{ contentVisibility: "auto", visibility: "visible" }} />
  );
}

export const istVersteckt = () => document.visibilityState === "hidden";
export const liesVersteckt = (element: Element) =>
  getComputedStyle(element).visibility !== "hidden";
export const UEBERSPRUNGEN = "content-visibility:hidden";
