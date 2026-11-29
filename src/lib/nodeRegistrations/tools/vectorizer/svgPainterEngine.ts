import type { SvgPainterWorkerRequest } from "./svgPainterWorkerModel";

type Point = { x: number; y: number };

function distanceFromLine(point: Point, start: Point, end: Point) {
  const dx=end.x-start.x,dy=end.y-start.y;
  if(!dx&&!dy)return Math.hypot(point.x-start.x,point.y-start.y);
  return Math.abs(dy*point.x-dx*point.y+end.x*start.y-end.y*start.x)/Math.hypot(dx,dy);
}

function rdp(points:Point[],epsilon:number):Point[]{
  if(points.length<3)return points;
  let maximum=0,index=0;
  for(let i=1;i<points.length-1;i++){const value=distanceFromLine(points[i],points[0],points[points.length-1]);if(value>maximum){maximum=value;index=i}}
  if(maximum<=epsilon)return[points[0],points[points.length-1]];
  return[...rdp(points.slice(0,index+1),epsilon).slice(0,-1),...rdp(points.slice(index),epsilon)];
}

export function generateSvgPainter(request:SvgPainterWorkerRequest){
  const{width,height,rgba}=request,levels=Math.max(1,Math.round(request.levels));
  const map=new Uint8Array(width*height);
  for(let i=0;i<map.length;i++)map[i]=Math.round(levels*(1-(rgba[i*4]+rgba[i*4+1]+rgba[i*4+2])/3/255));
  const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]],groups:string[]=[];
  let pathCount=0;
  for(let level=1;level<=levels;level++){
    const points:Point[]=[],pointMap=new Map<number,number>();
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){const id=y*width+x;if(map[id]>=level){pointMap.set(id,points.length);points.push({x,y})}}
    if(!points.length)continue;
    const used=new Uint8Array(points.length),paths:Point[][]=[];
    let usedCount=0,currentIndex=0;
    while(usedCount<points.length){
      if(used[currentIndex]){currentIndex=used.indexOf(0);if(currentIndex<0)break}
      const path:Point[]=[];let{x,y}=points[currentIndex];
      while(true){
        path.push({x,y});used[currentIndex]=1;usedCount++;
        let next=-1;
        for(const[dx,dy]of directions){const nx=x+dx,ny=y+dy,index=pointMap.get(ny*width+nx);if(index!==undefined&&!used[index]){x=nx;y=ny;next=index;break}}
        if(next<0){
          paths.push(path);let nearest=-1,minimum=Infinity;
          for(let i=0;i<points.length;i++)if(!used[i]){const dx=points[i].x-x,dy=points[i].y-y,squared=dx*dx+dy*dy;if(squared<minimum){minimum=squared;nearest=i}}
          currentIndex=nearest;break;
        }
        currentIndex=next;
      }
    }
    const content=paths.map(path=>request.simplification>0?rdp(path,request.simplification):path).filter(path=>path.length>1).map(path=>{pathCount++;return`<path d="M${path[0].x},${path[0].y} ${path.slice(1).map(point=>`L${point.x},${point.y}`).join("")}"/>`}).join("");
    if(content)groups.push(`<g stroke="#000000" stroke-width="${request.lineWidth}" stroke-opacity="${(1/levels).toFixed(4)}" fill="none" stroke-linecap="round" stroke-linejoin="round">${content}</g>`);
  }
  return{svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${groups.join("")}</svg>`,pathCount};
}

