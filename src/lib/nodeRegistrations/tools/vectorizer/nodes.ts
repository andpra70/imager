import { drawImagePreview, rasterizeGraphSvg } from "../../../imageUtils";
import type { GraphImage } from "../../../../models/graphImage";
import type { GraphSvg } from "../../../../models/graphSvg";
import type { NodeCtor, PreviewAwareNode } from "../../shared";
import { createToolTitle, formatExecutionInfo, getGraphImageSignature, notifyGraphStateChange, refreshNode } from "../shared";
import { vectorizerDefaults, vectorizerSpecs, type VectorizerOptions, type VectorizerSpec } from "./model";
import { executeVectorizer } from "./runtime";
import { startSvgPainterWorker } from "./svgPainterWorkerClient";

type SvgPainterJob = ReturnType<typeof startSvgPainterWorker>;

function onWhiteBackground(image: GraphImage) {
  const canvas=document.createElement("canvas");canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext("2d");if(!context)throw new Error("Canvas 2D non disponibile");
  context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0);return canvas;
}

function svgPainterPixels(image:GraphImage){
  const scale=Math.min(1,500/image.width),width=Math.max(1,Math.round(image.width*scale)),height=Math.max(1,Math.round(image.height*scale));
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
  const context=canvas.getContext("2d",{willReadFrequently:true});if(!context)throw new Error("Canvas 2D non disponibile");
  context.drawImage(image,0,0,width,height);return context.getImageData(0,0,width,height);
}

function num(node:PreviewAwareNode,label:string,key:keyof VectorizerOptions,min:number,max:number,step=1,initial=vectorizerDefaults[key]){
  node.properties[key]=initial;
  node.addWidget("slider",label,initial,value=>{node.properties[key]=key==="colors"?Math.max(2,Math.min(64,Math.round(Number(value)))):Number(value);notifyGraphStateChange(node)},{min,max,step,precision:step<1?2:0});
}

function addControls(node:PreviewAwareNode,spec:VectorizerSpec){
  if(spec.id==="imagetracer"){num(node,"Colors","colors",2,64);num(node,"Line error","simplify",0,10,.1);num(node,"Path omit","minSize",0,50)}
  else if(spec.id==="quadtree"||spec.id==="quadtree-1"){if(spec.id==="quadtree-1")num(node,"Palette colors","colors",2,64,1,12);num(node,"Variance","threshold",spec.id==="quadtree-1"?100:10,5000,spec.id==="quadtree-1"?50:10,spec.id==="quadtree-1"?1000:vectorizerDefaults.threshold);num(node,"Min size","minSize",2,spec.id==="quadtree-1"?32:64,1,spec.id==="quadtree-1"?8:vectorizerDefaults.minSize)}
  else if(spec.id==="crosshatcher"){num(node,"Darkness","threshold",0,255);num(node,"Spacing","minSize",2,32);num(node,"Max paths","maxPaths",100,10000,100);num(node,"Line width","lineWidth",.1,10,.1)}
  else if(spec.id.startsWith("painter-")){num(node,"Colors","colors",2,64,1,spec.id==="painter-1"?64:32);num(node,"Scale","scale",1,5,.5);num(node,"Brush size","minSize",1,20,1,spec.id==="painter-1"?3:4);if(spec.id==="painter-6"||spec.id==="painter-best")num(node,"Jitter","jitter",0,15);num(node,"Max strokes","maxPaths",100,20000,100)}
  else if(spec.id.startsWith("scribbler")){num(node,"Light threshold","threshold",150,254,1,spec.id==="scribbler"?235:250);num(node,"Color","lighten",0,100,1,20);num(node,"Opacity","opacity",.05,1,.01,.1);num(node,"Stroke max","strokeLength",20,300,1,80);num(node,"Spacing","minSize",2,20);num(node,"Max paths","maxPaths",100,10000,100)}
  else if(spec.id==="svg-painter"){num(node,"Levels","levels",1,20);num(node,"Simplify","simplify",0,5,.1);num(node,"Line width","lineWidth",.1,20,.1)}
  else{num(node,"Levels","levels",1,20);num(node,"Simplify","simplify",0,5,.1);num(node,"Line width","lineWidth",.1,10,.1);num(node,"Max paths","maxPaths",100,10000,100)}
}

function make(spec:VectorizerSpec):NodeCtor{
  class Node{
    size:[number,number]=[320,540];preview:GraphImage|null=null;svg:GraphSvg|null=null;pathCount=0;status="waiting image";executionMs:number|null=null;last="";token=0;job:SvgPainterJob|null=null;
    constructor(){const node=this as unknown as PreviewAwareNode&Node;node.title=createToolTitle(`Vectorizer/${spec.label}`);node.properties={...vectorizerDefaults};node.addInput("image","image");node.addOutput("image","image");node.addOutput("svg","svg");addControls(node,spec);node.refreshPreviewLayout=()=>refreshNode(node,node.preview,4);node.refreshPreviewLayout()}
    private renderSvg(this:PreviewAwareNode&Node,svg:GraphSvg,token:number,started:number){
      void rasterizeGraphSvg(svg).then(image=>{if(token!==this.token)return;this.preview=onWhiteBackground(image);this.status="ready";this.executionMs=performance.now()-started;this.setOutputData(0,this.preview);this.setOutputData(1,this.svg);this.setDirtyCanvas(true,true);this.refreshPreviewLayout()}).catch(error=>{if(token!==this.token)return;this.status=error instanceof Error?error.message:"preview error";this.setDirtyCanvas(true,true)})
    }
    private runSvgPainter(this:PreviewAwareNode&Node,image:GraphImage,key:string){
      this.job?.cancel();const token=++this.token,started=performance.now(),pixels=svgPainterPixels(image),options=this.properties as unknown as VectorizerOptions;
      this.last=key;this.status="processing in worker";this.setDirtyCanvas(true,true);
      const job=startSvgPainterWorker({width:pixels.width,height:pixels.height,rgba:new Uint8ClampedArray(pixels.data),levels:options.levels,simplification:options.simplify,lineWidth:options.lineWidth});this.job=job;
      void job.promise.then(result=>{if(token!==this.token)return;this.job=null;this.svg=result.svg;this.pathCount=result.pathCount;this.status="rendering";this.setOutputData(1,this.svg);this.renderSvg(result.svg,token,started)}).catch(error=>{if(token!==this.token||error instanceof DOMException&&error.name==="AbortError")return;this.job=null;this.last="";this.status=error instanceof Error?error.message:"vectorizer error";this.setDirtyCanvas(true,true)})
    }
    onExecute(this:PreviewAwareNode&Node){
      const image=this.getInputData(0) as GraphImage|null;
      if(!image){this.job?.cancel();this.job=null;this.token++;this.last="";this.preview=null;this.svg=null;this.status="waiting image";this.setOutputData(0,null);this.setOutputData(1,null);this.refreshPreviewLayout();return}
      const key=getGraphImageSignature(image)+JSON.stringify(this.properties);
      if(key!==this.last){
        if(spec.id==="svg-painter")this.runSvgPainter(image,key);
        else{const started=performance.now();try{const result=executeVectorizer(image,spec.id,this.properties as unknown as VectorizerOptions);this.svg=result.svg;this.pathCount=result.pathCount;this.status="rendering";this.last=key;const token=++this.token;this.renderSvg(result.svg,token,started)}catch(error){this.status=error instanceof Error?error.message:"vectorizer error";this.last=""}}
      }
      this.setOutputData(0,this.preview);this.setOutputData(1,this.svg);this.refreshPreviewLayout();
    }
    onRemoved(){this.token++;this.job?.cancel();this.job=null}
    onDrawBackground(this:PreviewAwareNode&Node,context:CanvasRenderingContext2D){const layout=drawImagePreview(context,this,this.preview,{footerLines:4});context.save();context.fillStyle="rgba(255,255,255,.65)";context.font="12px sans-serif";context.fillText(`${spec.label} | ${this.status}`,10,layout.footerTop+12);context.fillText(`paths: ${this.pathCount}`,10,layout.footerTop+30);context.fillText(`source: ${spec.source}`,10,layout.footerTop+48);context.fillText(formatExecutionInfo(this.executionMs),10,layout.footerTop+66);context.restore()}
  }
  return Node as unknown as NodeCtor;
}

export function createVectorizerNodeCtors(){return Object.fromEntries(vectorizerSpecs.map(spec=>[spec.type,make(spec)])) as Record<string,NodeCtor>}
