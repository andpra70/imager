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

function quantize(value: number, colors: number) {
  const levels = Math.max(2, Math.ceil(Math.cbrt(colors)));
  return Math.round(Math.round(value * (levels - 1) / 255) * 255 / (levels - 1));
}

export function executePainter(image: GraphImage, id: VectorizerId, options: VectorizerOptions): VectorizerResult {
  const data = pixelsOf(image);
  const scale = Math.max(1, options.scale);
  const brush = Math.max(1, options.minSize);
  const step = Math.max(1, Math.round(brush));
  const jitter = id === "painter-6" ? options.jitter : id === "painter-best" ? options.jitter * .5 : 0;
  const strokes: string[] = [];
  for (let y = Math.floor(step / 2); y < data.height; y += step) {
    for (let x = Math.floor(step / 2); x < data.width; x += step) {
      const index = (y * data.width + x) * 4;
      const r = quantize(data.data[index], options.colors);
      const g = quantize(data.data[index + 1], options.colors);
      const b = quantize(data.data[index + 2], options.colors);
      const luminance = (r + g + b) / 765;
      const angle = id === "painter-1" ? luminance * Math.PI : ((x * 17 + y * 31) % 100) / 100 * Math.PI;
      const length = Math.max(brush, brush * (id === "painter-best" ? 2.5 : 1.8));
      const wobble = jitter ? Math.sin((x + y) * .37) * jitter : 0;
      const cx = x * scale;
      const cy = y * scale;
      const dx = Math.cos(angle) * length * scale / 2;
      const dy = Math.sin(angle) * length * scale / 2;
      strokes.push(`<path stroke="rgb(${r},${g},${b})" d="M${(cx-dx).toFixed(1)} ${(cy-dy+wobble).toFixed(1)} Q${cx.toFixed(1)} ${(cy-wobble).toFixed(1)} ${(cx+dx).toFixed(1)} ${(cy+dy+wobble).toFixed(1)}"/>`);
      if (strokes.length >= options.maxPaths) break;
    }
    if (strokes.length >= options.maxPaths) break;
  }
  const width = data.width * scale;
  const height = data.height * scale;
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><rect width="100%" height="100%" fill="white"/><g fill="none" stroke-linecap="round" stroke-width="${brush * scale}">${strokes.join("")}</g></svg>`,
    pathCount: strokes.length,
  };
}
