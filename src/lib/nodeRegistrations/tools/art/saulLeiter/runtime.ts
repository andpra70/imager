import type { GraphImage } from "../../../../../models/graphImage";
import type { SaulLeiterRainOptions } from "./model";

interface RainDrop { x: number; y: number; radius: number; stretch: number; }

export function saulLeiterRainImage(source: GraphImage, options: SaulLeiterRainOptions): GraphImage {
  const { width, height } = source;
  const output = document.createElement("canvas"); output.width = width; output.height = height;
  const sourceContext = source.getContext("2d", { willReadFrequently: true });
  const context = output.getContext("2d", { willReadFrequently: true });
  if (!sourceContext || !context) return source;

  context.filter = options.backgroundBlur > 0 ? `blur(${options.backgroundBlur}px)` : "none";
  context.drawImage(source, 0, 0); context.filter = "none";
  const base = sourceContext.getImageData(0, 0, width, height).data;
  const image = context.getImageData(0, 0, width, height), pixels = image.data;
  const random = ((seed: number) => { let value = seed | 0; return () => { value = (Math.imul(value, 1664525) + 1013904223) | 0; return (value >>> 0) / 4294967296; }; })(width * 73856093 ^ height * 19349663);
  const count = Math.max(0, Math.round(options.density));
  const drops: RainDrop[] = Array.from({ length: count }, () => ({
    x: random() * width,
    y: random() * height,
    radius: Math.max(1.5, options.dropletSize * (0.35 + random() * 0.9)),
    stretch: 1 + random() * 1.8,
  }));
  const distortion = Math.max(0, options.distortion);

  for (const drop of drops) {
    const rx = drop.radius, ry = drop.radius * drop.stretch;
    const left = Math.max(0, Math.floor(drop.x - rx - 1)), right = Math.min(width - 1, Math.ceil(drop.x + rx + 1));
    const top = Math.max(0, Math.floor(drop.y - ry - 1)), bottom = Math.min(height - 1, Math.ceil(drop.y + ry + 1));
    for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
      const dx = (x - drop.x) / rx, dy = (y - drop.y) / ry, r2 = dx * dx + dy * dy;
      if (r2 >= 1) continue;
      const lens = Math.sqrt(1 - r2), sx = Math.max(0, Math.min(width - 1, Math.round(x - dx * lens * distortion)));
      const sy = Math.max(0, Math.min(height - 1, Math.round(y - dy * lens * distortion)));
      const si = (sy * width + sx) * 4, di = (y * width + x) * 4;
      const rim = Math.max(0, 1 - Math.abs(r2 - 0.82) / 0.16);
      const shade = Math.max(0.82, 1 - Math.max(0, r2 - 0.55) * 0.24);
      for (let channel = 0; channel < 3; channel++) pixels[di + channel] = Math.min(255, base[si + channel] * shade + rim * (channel === 2 ? 48 : 30));
    }
  }
  context.putImageData(image, 0, 0);

  context.lineCap = "round";
  for (const drop of drops) {
    if (random() > 0.42) continue;
    const length = options.streakLength * (0.25 + random() * 0.75);
    const x = drop.x + (random() - 0.5) * drop.radius;
    context.strokeStyle = "rgba(255,248,232,0.28)"; context.lineWidth = Math.max(0.7, drop.radius * 0.11);
    context.beginPath(); context.moveTo(x, drop.y + drop.radius * drop.stretch * 0.5); context.quadraticCurveTo(x + 2, drop.y + length * 0.55, x - 1, drop.y + length); context.stroke();
    context.strokeStyle = "rgba(20,25,32,0.16)"; context.lineWidth = Math.max(0.8, drop.radius * 0.16);
    context.beginPath(); context.moveTo(x + 1, drop.y + drop.radius * drop.stretch * 0.5); context.quadraticCurveTo(x + 3, drop.y + length * 0.55, x, drop.y + length); context.stroke();
  }
  return output;
}
