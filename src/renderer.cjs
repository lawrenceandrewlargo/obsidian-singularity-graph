"use strict";
const {layout} = require("./graph.cjs");
function paint(canvas, graph, selected) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return [];
  const dpr = Math.min(2, canvas.ownerDocument.defaultView.devicePixelRatio || 1);
  canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle = "#070a13"; ctx.fillRect(0,0,w,h);
  const cx=w/2,cy=h/2, radius=Math.min(w,h)/2;
  const haze=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(1,radius));
  haze.addColorStop(0,"#30213c"); haze.addColorStop(1,"#070a13");
  ctx.fillStyle=haze; ctx.fillRect(0,0,w,h);
  for(let i=0;i<140;i++){
    const x=((i*83.137+19)%1)*w, y=((i*53.729+0.3)%1)*h;
    ctx.fillStyle=i%5===0?"#94a9c2":"#35435a"; ctx.fillRect(x,y,i%5===0?1.5:1,1);
  }
  ctx.strokeStyle="#293047"; ctx.lineWidth=1;
  for(const f of [.44,.63,.83,.95]){
    ctx.beginPath();ctx.arc(cx,cy,Math.max(0,(radius-25)*f),0,Math.PI*2);ctx.stroke();
  }
  const points=layout(graph.nodes,w,h), index=new Map(points.map(p=>[p.id,p]));
  for(const edge of graph.edges){
    const a=index.get(edge.source),b=index.get(edge.target);
    if(!a||!b)continue;
    ctx.strokeStyle=edge.source===selected||edge.target===selected?"#eabf85":"#41547888";
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  const hole=Math.max(3,Math.min(32,radius*.16));
  const glow=ctx.createRadialGradient(cx,cy,hole*.7,cx,cy,hole*2.5);
  glow.addColorStop(0,"#08070d");glow.addColorStop(.38,"#ffb96e");glow.addColorStop(1,"#ee663300");
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(cx,cy,hole*2.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#030308";ctx.beginPath();ctx.arc(cx,cy,hole,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#ffb779";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(cx,cy,hole*1.9,hole*.43,-.35,0,Math.PI*2);ctx.stroke();
  for(const p of points){
    const r=Math.min(7,3+Math.sqrt(p.degree));
    ctx.fillStyle=p.id===selected?"#ffd498":"#9fcbff";
    ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();
    if(p.id===selected || points.length<=24){
      ctx.font="11px sans-serif";ctx.fillStyle="#d7dfed";ctx.fillText(p.label.slice(0,40),p.x+8,p.y-8);
    }
  }
  return points;
}
module.exports = {paint};
