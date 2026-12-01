import { trackWorker } from "../../../../models/runtimeDiagnostics";
import type { SvgPainterWorkerRequest, SvgPainterWorkerResponse } from "./svgPainterWorkerModel";

export function startSvgPainterWorker(request:SvgPainterWorkerRequest){
  const worker=trackWorker(new Worker(new URL("./svgPainter.worker.ts",import.meta.url), {type:"module"}), "SVG Painter");
  let settled=false,rejectJob:(reason?:unknown)=>void=()=>{};
  const promise=new Promise<{svg:string;pathCount:number}>((resolve,reject)=>{
    rejectJob=reject;
    worker.onmessage=(event:MessageEvent<SvgPainterWorkerResponse>)=>{settled=true;worker.terminate();event.data.type==="result"?resolve(event.data):reject(new Error(event.data.message))};
    worker.onerror=event=>{settled=true;worker.terminate();reject(new Error(event.message||"SVG Painter worker error"))};
    worker.postMessage(request,[request.rgba.buffer]);
  });
  return{promise,cancel:()=>{if(!settled){settled=true;worker.terminate();rejectJob(new DOMException("Annullato","AbortError"))}}};
}
