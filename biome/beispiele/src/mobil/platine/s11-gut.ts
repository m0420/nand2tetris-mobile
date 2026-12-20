export function zeit(el: Element, weiter: () => void, warte: number) {
  setTimeout(weiter, dauer("ui"));
  setTimeout(weiter, warte);
  setInterval(weiter, dauer("signal-step"));
  el.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: dauer("sheet"),
    iterations: 2,
  });
  el.animate([{ opacity: 0 }], dauer("ui"));
}

export function mitte(breite: number, x: number) {
  return (breite - x) / 2;
}

export function schleife(start: number, weiter: (anteil: number) => void) {
  const schritt = (jetzt: number) => {
    const anteil = (jetzt - start) / dauer("signal-max");
    weiter(Math.min(anteil, 1));
    if (anteil < 1) requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
}
