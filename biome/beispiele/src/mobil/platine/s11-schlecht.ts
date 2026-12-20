export function zeit(el: Element, weiter: () => void) {
  setTimeout(weiter, 200); // FUND
  window.setInterval(weiter, 2 * 500); // FUND
  setTimeout(weiter, dauer("ui") + 100); // unter dauer(…) erlaubt
  el.animate([{ opacity: 0 }], 300); // FUND
  el.animate([{ opacity: 0 }], { duration: 300 }); // FUND
  el.animate([{ opacity: 0 }], { duration: dauer("ui"), delay: 50 }); // FUND
}

export function schleife(start: number, weiter: () => void) {
  const schritt = (jetzt: number) => {
    const anteil = (jetzt - start) / 600; // FUND
    if (jetzt - start < 800) requestAnimationFrame(schritt); // FUND
    if (performance.now() - start > 900) return; // FUND
    weiter.call(null, anteil);
  };
  requestAnimationFrame(schritt);
}
