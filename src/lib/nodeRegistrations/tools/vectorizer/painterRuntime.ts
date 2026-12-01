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

type Rgb = [number, number, number];

function buildPalette(data: ImageData, requestedColors: number): Rgb[] {
  const count = Math.max(2, Math.min(64, Math.round(requestedColors)));
  const pixelCount = data.width * data.height;
  const stride = Math.max(1, Math.floor(pixelCount / 12000));
  const samples: Rgb[] = [];
  for (let pixel = 0; pixel < pixelCount; pixel += stride) {
    const index = pixel * 4;
    samples.push([data.data[index], data.data[index + 1], data.data[index + 2]]);
  }
  const k = Math.min(count, samples.length);
  const palette = Array.from({ length: k }, (_, i) => [...samples[Math.floor((i + .5) * samples.length / k)]] as Rgb);
  for (let iteration = 0; iteration < 6; iteration++) {
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0]);
    for (const sample of samples) {
      let nearest = 0, nearestDistance = Infinity;
      for (let j = 0; j < k; j++) {
        const color = palette[j], distance = (sample[0] - color[0]) ** 2 + (sample[1] - color[1]) ** 2 + (sample[2] - color[2]) ** 2;
        if (distance < nearestDistance) { nearestDistance = distance; nearest = j; }
      }
      for (let channel = 0; channel < 3; channel++) sums[nearest][channel] += sample[channel];
      sums[nearest][3]++;
    }
    for (let j = 0; j < k; j++) if (sums[j][3]) for (let channel = 0; channel < 3; channel++) palette[j][channel] = Math.round(sums[j][channel] / sums[j][3]);
  }
  return [...new Map(palette.map(color => [color.join(","), color])).values()];
}

function quantizeColor(color: Rgb, palette: Rgb[]): Rgb {
  let nearest = palette[0], nearestDistance = Infinity;
  for (const candidate of palette) {
    const distance = (color[0] - candidate[0]) ** 2 + (color[1] - candidate[1]) ** 2 + (color[2] - candidate[2]) ** 2;
    if (distance < nearestDistance) { nearestDistance = distance; nearest = candidate; }
  }
  return nearest;
}

export function executePainter(image: GraphImage, id: VectorizerId, options: VectorizerOptions): VectorizerResult {
  const data = pixelsOf(image);
  const palette = buildPalette(data, options.colors);
  const scale = Math.max(1, options.scale);
  const brush = Math.max(1, options.minSize);
  const step = Math.max(1, Math.round(brush));
  const jitter = id === "painter-6" ? options.jitter : id === "painter-best" ? options.jitter * .5 : 0;
  const strokes: string[] = [];
  for (let y = Math.floor(step / 2); y < data.height; y += step) {
    for (let x = Math.floor(step / 2); x < data.width; x += step) {
      const index = (y * data.width + x) * 4;
      const [r, g, b] = quantizeColor([data.data[index], data.data[index + 1], data.data[index + 2]], palette);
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
