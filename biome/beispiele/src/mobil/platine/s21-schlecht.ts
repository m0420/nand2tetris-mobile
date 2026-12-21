declare function dauer(art: string): number;

export function beende(element: HTMLElement) {
  const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], dauer("ui"));
  animation.onfinish = () => animation.cancel(); // FUND
  return animation;
}
