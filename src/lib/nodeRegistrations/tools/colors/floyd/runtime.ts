import type { GraphImage } from "../../../../../models/graphImage";
import type { GraphSvg } from "../../../../../models/graphSvg";
import type { FloydOptions, FloydVariant } from "./model";

interface Cmyk { c: number; m: number; y: number; k: number; a: number }
interface Channel { key: keyof Pick<Cmyk, "c" | "m" | "y" | "k">; color: string; dx: number; dy: number }

export interface FloydResult { preview: GraphImage; svg: GraphSvg | null; pointCount: number }

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const esc = (value: number) => Number(value.toFixed(2));

function imageDataFrom(source: GraphImage, factor: number) {
  const width = Math.max(1, Math.floor(source.width / factor));
  const height = Math.max(1, Math.floor(source.height / factor));
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D non disponibile");
  context.drawImage(source, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}

function rgbToCmyk(r8: number, g8: number, b8: number, a: number): Cmyk {
  const r = r8 / 255, g = g8 / 255, b = b8 / 255;
  const k = 1 - Math.max(r, g, b);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 1, a };
  return { c: (1 - r - k) / (1 - k), m: (1 - g - k) / (1 - k), y: (1 - b - k) / (1 - k), k, a };
}

function quantize(value: number, levels: number) {
  const count = clamp(Math.round(levels), 2, 255);
  return Math.round(value * (count - 1)) / (count - 1);
}

function diffuse(values: Float32Array, width: number, height: number, threshold = 0.5) {
  const data = new Float32Array(values);
  const output = new Uint8Array(values.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const index = y * width + x;
    const next = data[index] < threshold ? 0 : 1;
    output[index] = next;
    const error = data[index] - next;
    if (x + 1 < width) data[index + 1] += error * 7 / 16;
    if (y + 1 < height) {
      if (x > 0) data[index + width - 1] += error * 3 / 16;
      data[index + width] += error * 5 / 16;
      if (x + 1 < width) data[index + width + 1] += error / 16;
    }
  }
  return output;
}

function executeMonochrome(source: GraphImage, options: FloydOptions): FloydResult {
  const image = imageDataFrom(source, 1);
  const gray = new Float32Array(image.width * image.height);
  const levels = clamp(Math.round(options.grayLevels), 2, 256);
  const step = 255 / (levels - 1);
  for (let i = 0; i < gray.length; i++) {
    const offset = i * 4;
    const luminance = image.data[offset] * .299 + image.data[offset + 1] * .587 + image.data[offset + 2] * .114;
    gray[i] = Math.round(luminance / step) * step / 255;
  }
  const bits = diffuse(gray, image.width, image.height, clamp(options.threshold, 0, 255) / 255);
  const canvas = document.createElement("canvas"); canvas.width = image.width; canvas.height = image.height;
  const context = canvas.getContext("2d"); if (!context) throw new Error("Canvas 2D non disponibile");
  const result = context.createImageData(image.width, image.height); let points = 0;
  for (let i = 0; i < bits.length; i++) {
    const value = bits[i] ? 255 : 0; if (!bits[i]) points++;
    result.data.set([value, value, value, image.data[i * 4 + 3]], i * 4);
  }
  context.putImageData(result, 0, 0);
  return { preview: canvas, svg: null, pointCount: points };
}

function executeCmyk(source: GraphImage, variant: FloydVariant, options: FloydOptions): FloydResult {
  const factor = variant === "stippling" ? clamp(Math.round(options.downsampling), 1, 20) : 1;
  const image = imageDataFrom(source, factor);
  const pixels: Cmyk[] = [];
  for (let i = 0; i < image.data.length; i += 4) pixels.push(rgbToCmyk(image.data[i], image.data[i + 1], image.data[i + 2], image.data[i + 3] / 255));
  const scale = clamp(Math.round(options.upsampling), 1, 10);
  const delta = clamp(options.delta, 1, 10);
  const channels: Channel[] = [
    { key: "c", color: "cyan", dx: delta * .2 * (scale / 3), dy: delta * .1 * (scale / 3) },
    { key: "m", color: "magenta", dx: -delta * .1 * (scale / 3), dy: delta * .25 * (scale / 3) },
    { key: "y", color: "yellow", dx: delta * .15 * (scale / 3), dy: -delta * .1 * (scale / 3) },
    { key: "k", color: "black", dx: -delta * .2 * (scale / 3), dy: -delta * .15 * (scale / 3) },
  ];
  const levels = { c: options.levelsC, m: options.levelsM, y: options.levelsY, k: options.levelsK };
  const width = image.width * scale, height = image.height * scale;
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d"); if (!context) throw new Error("Canvas 2D non disponibile");
  context.fillStyle = "white"; context.fillRect(0, 0, width, height);
  const parts = [`<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" style="background-color:white">`];
  let pointCount = 0;
  for (const channel of channels) {
    const values = Float32Array.from(pixels, pixel => quantize(pixel[channel.key], levels[channel.key]));
    const dots = diffuse(values, image.width, image.height);
    const circles: string[] = [];
    context.fillStyle = channel.color;
    context.globalAlpha = channel.key === "k" ? 1 : clamp(options.alpha * (variant === "cmyk" ? .65 : 1), 0, 1);
    for (let i = 0; i < dots.length; i++) if (dots[i]) {
      const x = i % image.width, y = Math.floor(i / image.width), pixel = pixels[i];
      const variable = variant !== "cmyk" && options.mode === "stippling";
      const radius = variable ? scale * (.1 + pixel[channel.key] * (.49 - .1)) : scale / 2.2;
      const cx = (x + .5) * scale + channel.dx, cy = (y + .5) * scale + channel.dy;
      const opacity = clamp(pixel.a * options.alpha * (variant === "cmyk" && channel.key !== "k" ? .65 : 1), 0, 1);
      context.globalAlpha = opacity; context.beginPath(); context.arc(cx, cy, radius, 0, Math.PI * 2); context.fill();
      circles.push(`<circle cx="${esc(cx)}" cy="${esc(cy)}" r="${esc(radius)}" fill-opacity="${esc(opacity)}"/>`);
      pointCount++;
    }
    parts.push(`<g fill="${channel.color}">${circles.join("")}</g>`);
  }
  context.globalAlpha = 1; parts.push("</svg>");
  return { preview: canvas, svg: parts.join(""), pointCount };
}

export function executeFloyd(source: GraphImage, variant: FloydVariant, options: FloydOptions) {
  return variant === "floyd" ? executeMonochrome(source, options) : executeCmyk(source, variant, options);
}
