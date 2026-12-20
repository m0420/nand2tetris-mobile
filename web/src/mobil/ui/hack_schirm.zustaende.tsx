import { HackSchirm, HackSchirmGross } from "./hack_schirm";

// Ein Muster aus schwarzen und weißen Feldern.
const male = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#000";
  for (let i = 0; i < 16; i++) ctx.fillRect(i * 32, i * 16, 32, 16);
};

export const zustaende = [
  {
    id: "klein",
    darstellung: (
      <HackSchirm male={male} label="Screen" onDruck={() => undefined} />
    ),
  },
  {
    id: "gross",
    darstellung: (
      <HackSchirmGross
        male={male}
        label="Screen"
        zoom={2}
        onZoom={() => undefined}
      />
    ),
  },
];
