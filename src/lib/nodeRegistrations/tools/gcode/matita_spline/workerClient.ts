import { trackWorker } from "../../../../../models/runtimeDiagnostics";
import type { MatitaRequest, MatitaResponse, MatitaResult } from "../matita/model";
import type { MatitaSplineOptions } from "./model";
export function startMatitaSplineWorker(request: MatitaRequest<MatitaSplineOptions>, onProgress: (strokes: number, mse: number, stage: number, preview: ImageBitmap) => void, onConvergence?: (strokes:number,mse:number,stage:number)=>void) {
  const worker = trackWorker(new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }), "Gcode Matita Spline");
  let settled = false;
  let rejectJob: (reason?: unknown) => void = () => {};
  const promise = new Promise<MatitaResult>((resolve, reject) => {
    rejectJob = reject;
    worker.onmessage = (event: MessageEvent<MatitaResponse>) => {
      if (event.data.type === "progress") { onProgress(event.data.strokes, event.data.mse, event.data.stage, event.data.preview); return; }
      if (event.data.type === "convergence") { onConvergence?.(event.data.strokes,event.data.mse,event.data.stage); return; }
      settled = true; worker.terminate();
      if (event.data.type === "result") resolve(event.data.result);
      else reject(Error(event.data.message));
    };
    worker.onerror = event => { settled = true; worker.terminate(); reject(Error(event.message || "Errore worker Matita Spline")); };
    worker.postMessage(request, [request.pixels.buffer]);
  });
  return { promise, cancel: () => { if (settled) return; settled = true; worker.terminate(); rejectJob(new DOMException("Annullato", "AbortError")); } };
}
