"use strict";
const TAU=Math.PI*2;
const COLORS=["#8bd9ff","#bca6ff","#67e5c5","#ffc27d","#ed9ecb","#90a9ff","#d0e891","#ff9a83"];
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function color(group){return COLORS[hash(group)%COLORS.length];}
function selectGraph(graph,query,group,cap,edgeCap,selected=null){
 const q=query.trim().toLowerCase();
 const hits=graph.nodes.filter(n=>(!group||n.folder===group)&&(!q||(n.label+" "+n.id+" "+n.folder).toLowerCase().includes(q)));
 const sorted=hits.slice().sort((a,b)=>(b.id===selected)-(a.id===selected)||b.degree-a.degree||a.id.localeCompare(b.id));
 const nodes=sorted.slice(0,cap),ids=new Set(nodes.map(n=>n.id));
 const allEdges=graph.edges.filter(e=>ids.has(e.source)&&ids.has(e.target));
 const edges=allEdges.slice(0,edgeCap);
 return {nodes,edges,matched:hits.length,matchedEdges:allEdges.length,total:graph.nodes.length};
}
function createScene(nodes,mode){
 const groups=[...new Set(nodes.map(n=>n.folder))].sort(),index=new Map(groups.map((g,i)=>[g,i]));
 const order=new Map();
 return nodes.map((n,i)=>{
  const g=index.get(n.folder)||0, j=order.get(g)||0;order.set(g,j+1);
  const seed=hash(n.id),rand=(seed%10007)/10007,theta=i*2.399963229728653;
  const fraction=Math.sqrt((i+1)/Math.max(1,nodes.length));
  let r=.44+.59*fraction,y=(rand-.5)*.22,a=theta, x,z;
  if(mode==="singularity"){r=.66+.51*fraction;y=0;}
  if(mode==="galaxy"){a=(i%5)*TAU/5+fraction*4.6+(rand-.5)*.5;r=.16+.93*fraction;y=(rand-.5)*.18;}
  if(mode==="solar"){a=g*TAU/Math.max(1,groups.length)+j*2.4*.08;r=.35+.64*(g+1)/Math.max(1,groups.length)+.06*(rand-.5);y=(rand-.5)*.13;}
  if(mode==="constellation"){a=g*TAU/Math.max(1,groups.length);const cr=.45+.28*(g%3)/2;x=Math.cos(a)*cr+Math.cos(j*2.4)*(.08+.14*rand);z=Math.sin(a)*cr+Math.sin(j*2.4)*(.08+.14*rand);y=(rand-.5)*.7;}
  if(mode==="neural"){const v=1-2*(i+.5)/Math.max(1,nodes.length);r=Math.sqrt(1-v*v)*.9;y=v*.9;}
  if(mode==="cyberspace"){x=((i%Math.max(1,Math.ceil(Math.sqrt(nodes.length))))/Math.max(1,Math.ceil(Math.sqrt(nodes.length))-1)-.5)*1.7;z=(Math.floor(i/Math.max(1,Math.ceil(Math.sqrt(nodes.length))))/Math.max(1,Math.ceil(Math.sqrt(nodes.length))-1)-.5)*1.7;y=(rand-.5)*.12;}
  return {...n,x:x??Math.cos(a)*r,y,z:z??Math.sin(a)*r,color:color(n.folder),seed};
 });
}
function diskOrientation(camera,time=0){
 // All Singularity notes, disk and orbit guides share the world XZ plane.
 return {angle:0,aspect:Math.sin(camera.pitch),phase:camera.yaw+time*.11};
}
function orbitEllipse(camera,w,h,r){
 const s=Math.min(w,h)*.44*camera.zoom,k=r*Math.cos(camera.pitch)/3.4;
 const denom=1-k*k;
 return {x:w/2+camera.x,y:h/2+camera.y+s*r*Math.sin(camera.pitch)*k/denom,rx:s*r/Math.sqrt(denom),ry:s*r*Math.sin(camera.pitch)/denom};
}
function project(scene,camera,width,height,time,mode){
 const scale=Math.min(width,height)*.44*camera.zoom;
 const yaw=camera.yaw+time*(mode==="singularity"?.11:mode==="cyberspace"?0:.07),pitch=camera.pitch;
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const centerX=width/2+camera.x,centerY=height/2+camera.y;
 return scene.map(n=>{
  const x=n.x*cy-n.z*sy,z=n.x*sy+n.z*cy;
  const yy=n.y*cp-z*sp,zz=n.y*sp+z*cp;
  const perspective=3.4/(3.4+zz);
  return {...n,sx:centerX+x*scale*perspective,sy:centerY+yy*scale*perspective,depth:zz,size:Math.min(9,2.3+Math.log2(n.degree+1))*perspective};
 });
}
function nearest(points,x,y,max=15){
 let hit=null,d=max;
 for(const p of points){const dist=Math.hypot(p.sx-x,p.sy-y);if(dist<=Math.max(d,p.size)&&(!hit||dist<d)){hit=p;d=dist;}}
 return hit;
}
function camera(){return {yaw:0,pitch:.63,zoom:1,x:0,y:0};}
module.exports={color,selectGraph,createScene,project,nearest,camera,diskOrientation,orbitEllipse};
