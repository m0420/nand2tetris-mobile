export function Schlecht({ text }: { text: string }) {
  return (
    <div title={text}> {/* FUND */}
      <span data-tooltip={text} /> {/* FUND */}
      <span data-tooltip-id="x" /> {/* FUND */}
    </div>
  );
}

export function haenge(element: HTMLElement, text: string) {
  element.setAttribute("title", text); // FUND
  return { "data-tooltip": text }; // FUND
}
