declare function dauer(art: string): number;

export function beende(element: HTMLElement) {
  const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: dauer("ui"),
    fill: "forwards",
  });
  animation.onfinish = () => {
    animation.commitStyles();
    animation.finish();
  };
  return animation;
}
