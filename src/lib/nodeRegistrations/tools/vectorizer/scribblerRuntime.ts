import type { GraphImage } from "../../../../models/graphImage";
import type { VectorizerId, VectorizerOptions } from "./model";
import type { VectorizerResult } from "./runtime";

function pixelsOf(image: GraphImage) {
  const scale = Math.min(1, 600 / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D non disponibile");
  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}

const lum = (data: ImageData, x: number, y: number) => {
  const index = (y * data.width + x) * 4;
  return .299 * data.data[index] + .587 * data.data[index + 1] + .114 * data.data[index + 2];
};

export function executeScribbler(image: GraphImage, id: VectorizerId, options: VectorizerOptions): VectorizerResult {
  const data = pixelsOf(image);
  const paths: string[] = [];
  const spacing = Math.max(3, Math.round(options.minSize));
  const optimized = id === "scribbler-v4";
  for (let sy = spacing; sy < data.height - 1; sy += spacing) {
    for (let sx = spacing; sx < data.width - 1; sx += spacing) {
      const darkness = 255 - lum(data, sx, sy);
      if (darkness < 255 - options.threshold) continue;
      let x = sx;
      let y = sy;
      const points = [`M${x} ${y}`];
      const count = Math.max(10, Math.min(options.strokeLength, darkness / 2));
      for (let i = 0; i < count; i++) {
        const ix = Math.max(1, Math.min(data.width - 2, Math.round(x)));
        const iy = Math.max(1, Math.min(data.height - 2, Math.round(y)));
        const gx = lum(data, ix + 1, iy) - lum(data, ix - 1, iy);
        const gy = lum(data, ix, iy + 1) - lum(data, ix, iy - 1);
        const angle = Math.atan2(gy, gx) + Math.PI / 2 + Math.sin((sx * 13 + sy * 7 + i) * .19) * .35;
        x += Math.cos(angle) * 1.4;
        y += Math.sin(angle) * 1.4;
        if (x < 1 || y < 1 || x >= data.width - 1 || y >= data.height - 1) break;
        points.push(optimized ? `l${Math.round(x)-Math.round(x-Math.cos(angle)*1.4)} ${Math.round(y)-Math.round(y-Math.sin(angle)*1.4)}` : `L${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      if (points.length > 5) paths.push(`<path d="${points.join("")}"/>`);
      if (paths.length >= options.maxPaths) break;
    }
    if (paths.length >= options.maxPaths) break;
  }
  const color = Math.max(0, Math.min(100, options.lighten));
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${data.width} ${data.height}"><rect width="100%" height="100%" fill="white"/><g fill="none" stroke="rgb(${color},${color},${color})" stroke-opacity="${options.opacity}" stroke-width="${options.lineWidth}" stroke-linecap="round" stroke-linejoin="round">${paths.join("")}</g></svg>`,
    pathCount: paths.length,
  };
}
