/**
 * Beim Schließen hängt React die Ebene sofort aus; Seite und Fokus sind frei und
 * derselbe Knopf kann sie gleich wieder öffnen. Hinaus gleitet nur ihr Abbild.
 * So gilt es für jeden Besitzer, auch für einen, der mit verschwindet.
 */

/**
 * Nimmt ein Abbild von `ebene`, solange sie noch steht, und zeigt es an ihrer
 * Stelle, sobald sie ausgehängt ist. `bewege` lässt es verschwinden und ruft
 * danach `fertig`.
 */
export function hinterlasseAbbild(
  ebene: HTMLElement,
  bewege: (abbild: HTMLElement, fertig: () => void) => void,
) {
  const abbild = ebene.cloneNode(true) as HTMLElement;
  // Es ist nur noch ein Bild: nicht zu bedienen, nicht vorzulesen.
  abbild.setAttribute("inert", "");
  abbild.removeAttribute("data-ebene");
  const dialog = abbild.querySelector("[role=dialog]");
  for (const name of ["role", "aria-modal", "aria-labelledby"]) {
    dialog?.removeAttribute(name);
  }
  const alte = [...ebene.querySelectorAll("*")];
  const neue = [...abbild.querySelectorAll("*")];
  const schicht = ebene.parentElement;
  const davor = ebene.previousElementSibling;
  // `cloneNode` nimmt Rollstellungen, gemalte Flächen und die Wahl in
  // Auswahlfeldern nicht mit.
  const stellungen = alte.flatMap((alt, i) =>
    alt.scrollTop || alt.scrollLeft
      ? [{ neu: neue[i], oben: alt.scrollTop, links: alt.scrollLeft }]
      : [],
  );
  alte.forEach((alt, i) => {
    if (alt instanceof HTMLCanvasElement && alt.width && alt.height) {
      (neue[i] as HTMLCanvasElement).getContext("2d")?.drawImage(alt, 0, 0);
    }
    if (alt instanceof HTMLSelectElement) {
      (neue[i] as HTMLSelectElement).selectedIndex = alt.selectedIndex;
    }
  });
  // Nach dem Commit und noch vor dem nächsten Bild.
  queueMicrotask(() => {
    // Nur die Probe von StrictMode: Die Ebene steht noch.
    if (ebene.isConnected || !schicht?.isConnected) return;
    // An ihrer Stelle, also unter einer Ebene, die sie gerade ersetzt.
    if (davor?.parentElement === schicht) davor.after(abbild);
    else schicht.prepend(abbild);
    bewege(abbild, () => abbild.remove());
    for (const { neu, oben, links } of stellungen) {
      neu.scrollTop = oben;
      neu.scrollLeft = links;
    }
  });
}
