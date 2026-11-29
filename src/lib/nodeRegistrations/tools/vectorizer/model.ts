export type VectorizerId="imagetracer"|"quadtree"|"quadtree-1"|"crosshatcher"|"single-line"|"single-line-optimized"|"svg-painter"|"painter-1"|"painter-2"|"painter-5"|"painter-6"|"painter-best"|"scribbler"|"scribbler-v0"|"scribbler-v1"|"scribbler-v4";
export interface VectorizerOptions{colors:number;threshold:number;minSize:number;lineWidth:number;levels:number;simplify:number;maxPaths:number;lighten:number;scale:number;jitter:number;opacity:number;strokeLength:number}
export interface VectorizerSpec{id:VectorizerId;type:string;label:string;source:string}
export const vectorizerDefaults:VectorizerOptions={colors:16,threshold:80,minSize:8,lineWidth:1,levels:8,simplify:1.2,maxPaths:2000,lighten:10,scale:2,jitter:2,opacity:.1,strokeLength:80};
export const vectorizerSpecs:VectorizerSpec[]=[
 {id:"imagetracer",type:"tools/vectorizer/imagetracer",label:"ImageTracer",source:"toport2/image to svg 1.html"},
 {id:"quadtree",type:"tools/vectorizer/quadtree",label:"Quadtree",source:"toport2/quadtree to svg.html"},
 {id:"quadtree-1",type:"tools/vectorizer/quadtree-1",label:"Quadtree 1",source:"toport2/quadtree 1.html"},
 {id:"crosshatcher",type:"tools/vectorizer/crosshatcher",label:"Crosshatcher",source:"toport2/crosshatcher to svg 1.html"},
 {id:"single-line",type:"tools/vectorizer/single-line",label:"Single Line",source:"toport2/single line painter SVG 1.html"},
 {id:"single-line-optimized",type:"tools/vectorizer/single-line-optimized",label:"Single Line Fast",source:"toport2/single line painter SVG 2 optimized.html"},
 {id:"svg-painter",type:"tools/vectorizer/svg-painter",label:"SVG Painter",source:"toport2/svg painter optimized.html"},
 {id:"painter-1",type:"tools/vectorizer/painters/painter-1",label:"Painter 1",source:"toport2/painter 1.html"},
 {id:"painter-2",type:"tools/vectorizer/painters/painter-2",label:"Painter 2",source:"toport2/painter 2.html"},
 {id:"painter-5",type:"tools/vectorizer/painters/painter-5",label:"Painter 5",source:"toport2/painter 5.html"},
 {id:"painter-6",type:"tools/vectorizer/painters/painter-6",label:"Painter 6",source:"toport2/painter 6.html"},
 {id:"painter-best",type:"tools/vectorizer/painters/optimized-best",label:"Painter Optimized Best",source:"toport2/painter ottimizzato best.html"},
 {id:"scribbler",type:"tools/vectorizer/scribblers/scribbler",label:"Scribbler",source:"toport2/scribbler.html"},
 {id:"scribbler-v0",type:"tools/vectorizer/scribblers/v0",label:"Scribbler v0",source:"toport2/scribbler v0.html"},
 {id:"scribbler-v1",type:"tools/vectorizer/scribblers/v1",label:"Scribbler v1",source:"toport2/scribbler v1.html"},
 {id:"scribbler-v4",type:"tools/vectorizer/scribblers/v4",label:"Scribbler v4",source:"toport2/scribbler v4.html"},
];
