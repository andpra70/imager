export interface SvgPainterWorkerRequest {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  levels: number;
  simplification: number;
  lineWidth: number;
}

export type SvgPainterWorkerResponse =
  | { type: "result"; svg: string; pathCount: number }
  | { type: "error"; message: string };

