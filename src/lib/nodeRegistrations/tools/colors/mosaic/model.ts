export type MosaicVariant = "basic" | "svg-quad" | "adaptive" | "adaptive-finish" | "svg-adaptive" | "svg-optimized" | "stamp";
export interface MosaicOptions { colors:number; tileSize:number; tolerance:number; details:boolean; detailThreshold:number; strokeSize:number; highlights:boolean; highlightThreshold:number; highlightSize:number; alpha:number; seed:number }
export interface MosaicSpec { id:MosaicVariant; type:string; label:string; source:string; svg:boolean; stamp?:boolean }
export const mosaicDefaults:MosaicOptions={colors:12,tileSize:10,tolerance:25,details:true,detailThreshold:40,strokeSize:1.5,highlights:true,highlightThreshold:235,highlightSize:2,alpha:.8,seed:1};
export const mosaicSpecs:MosaicSpec[]=[
 {id:"basic",type:"tools/colors/mosaic/basic",label:"Mosaic",source:"toport2/mosaico 1.html",svg:false},
 {id:"svg-quad",type:"tools/colors/mosaic/svg-quad",label:"Mosaic SVG Quad",source:"toport2/mosaico a svg quad.html",svg:true},
 {id:"adaptive",type:"tools/colors/mosaic/adaptive",label:"Mosaic Adaptive",source:"toport2/mosaico adattativo 2.html",svg:true},
 {id:"adaptive-finish",type:"tools/colors/mosaic/adaptive-finish",label:"Mosaic Finish",source:"toport2/mosaico adattativo con finitura 1.html",svg:true},
 {id:"svg-adaptive",type:"tools/colors/mosaic/svg-adaptive",label:"Mosaic SVG Adaptive",source:"toport2/mosaico svg adattativo 2.html",svg:true},
 {id:"svg-optimized",type:"tools/colors/mosaic/svg-optimized",label:"Mosaic SVG Optimized",source:"toport2/mosaico svg ottimizzato 1.html",svg:true},
 {id:"stamp",type:"tools/colors/mosaic/stamp",label:"Mosaic Stamp",source:"toport2/mosaico timbro 1.html",svg:false,stamp:true},
];
