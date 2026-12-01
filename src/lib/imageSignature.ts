import type { GraphImage } from "../models/graphImage";

const SAMPLE_SIZE = 8;
let sampleCanvas: HTMLCanvasElement | null = null;
let sampleContext: CanvasRenderingContext2D | null = null;

function getSampleContext() {
  if (!sampleCanvas) {
    sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = SAMPLE_SIZE;
    sampleCanvas.height = SAMPLE_SIZE;
    sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });
  }
  return sampleContext;
}

export function graphImageSignature(image: GraphImage | null) {
  if (!image) return "none";
  if (image.width <= 0 || image.height <= 0) return `${image.width}x${image.height}:empty`;

  const sourceContext = image.getContext("2d", { willReadFrequently: true });
  const sample = getSampleContext();
  if (!sourceContext || !sample || !sampleCanvas) return `${image.width}x${image.height}:nocontent`;

  sample.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  sample.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  const pixels = sample.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
  let hash = 2166136261;
  for (let index = 0; index < pixels.length; index += 1) {
    hash ^= pixels[index];
    hash = Math.imul(hash, 16777619);
  }
  return `canvas:${image.width}x${image.height}:${(hash >>> 0).toString(36)}`;
}
