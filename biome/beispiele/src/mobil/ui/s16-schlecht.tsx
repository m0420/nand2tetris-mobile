export function Schlecht({ leer }: { leer: boolean }) {
  return (
    <svg visibility="hidden"> {/* FUND */}
      <rect style={{ visibility: "hidden" }} /> {/* FUND */}
      <rect style={{ visibility: leer ? "hidden" : "visible" }} /> {/* FUND */}
    </svg>
  );
}

export function verstecke(element: HTMLElement) {
  element.style.visibility = "hidden"; // FUND
  element.style.setProperty("visibility", "hidden"); // FUND
  element.style.cssText = "position:absolute;visibility:hidden"; // FUND
  element.setAttribute("style", `visibility: hidden`); // FUND
  return { "visibility": "hidden" }; // FUND
}
