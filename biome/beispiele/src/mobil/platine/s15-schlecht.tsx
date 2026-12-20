const WARTEN = 500;

export function Schlecht({ melde }: { melde: () => void }) {
  let uhr = 0;
  const beginne = () => {
    uhr = window.setTimeout(melde, WARTEN); // FUND
  };
  const ende = () => clearTimeout(uhr);
  return <div onPointerDown={beginne} onPointerUp={ende} />;
}

export const menue = (melde: () => void) => (
  <div onContextMenu={melde} /> // FUND
);

export function haenge(element: HTMLElement, melde: () => void) {
  element.oncontextmenu = melde; // FUND
  element.addEventListener("contextmenu", melde); // FUND
  return { onContextMenu: melde }; // FUND
}

export const beruehrt = (melde: () => void) => ({
  onTouchStart: () => setInterval(melde, WARTEN), // FUND
});
