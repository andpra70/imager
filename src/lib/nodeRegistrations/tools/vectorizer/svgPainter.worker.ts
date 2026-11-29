import { generateSvgPainter } from "./svgPainterEngine";
import type { SvgPainterWorkerRequest, SvgPainterWorkerResponse } from "./svgPainterWorkerModel";

const scope=self as DedicatedWorkerGlobalScope;
scope.onmessage=(event:MessageEvent<SvgPainterWorkerRequest>)=>{
  try{scope.postMessage({type:"result",...generateSvgPainter(event.data)} satisfies SvgPainterWorkerResponse)}
  catch(error){scope.postMessage({type:"error",message:error instanceof Error?error.message:"SVG Painter error"} satisfies SvgPainterWorkerResponse)}
};

