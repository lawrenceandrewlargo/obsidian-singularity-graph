"use strict";
const {project,diskOrientation,orbitEllipse}=require("./scene.cjs");
const {createGL}=require("./gl.cjs");
const {QUALITY}=require("./settings.cjs");
function gradient(ctx,x,y,r,a,b){const g=ctx.createRadialGradient(x,y,0,x,y,Math.max(1,r));g.addColorStop(0,a);g.addColorStop(1,b);return g;}
function background(ctx,w,h,centerX,centerY,time,opts,q){
 ctx.fillStyle="#070b17";ctx.fillRect(0,0,w,h);
 ctx.fillStyle=gradient(ctx,centerX,centerY,Math.min(w,h)*.8,"#29203c","#070b17");ctx.fillRect(0,0,w,h);
 for(let i=0;i<q.stars;i++){const x=((i*.61803398875+.123)%1)*w,y=((i*.41421356237+.31)%1)*h;ctx.globalAlpha=.35+.28*Math.sin(i+time*.5);ctx.fillStyle=i%6===0?"#c3ddff":"#7185a7";ctx.fillRect(x,y,i%6===0?1.7:1,1);}
 ctx.globalAlpha=1;
}
function hole(ctx,x,y,r,t,glow,disk,camera,w,h){
 if(glow){ctx.fillStyle=gradient(ctx,x,y,r*3.1,"#c46743aa","#e8752200");ctx.beginPath();ctx.arc(x,y,r*3.1,0,Math.PI*2);ctx.fill();}
 ctx.save();
 for(let i=0;i<32;i++){const e=orbitEllipse(camera,w,h,.215+i*.012);ctx.strokeStyle=i%5===0?"#ffe4b4":i%3===0?"#ff9a45":"#c44d21";ctx.globalAlpha=(.07+.23*Math.sin(i*1.7+t+disk.phase)**2)*(1-i/40);ctx.lineWidth=1+i*.045;ctx.beginPath();ctx.ellipse(e.x,e.y,e.rx,e.ry,0,0,Math.PI*2);ctx.stroke();}
 ctx.restore();ctx.fillStyle="#03050b";ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle="#ffc888";ctx.globalAlpha=.8;ctx.lineWidth=1.5;ctx.stroke();ctx.globalAlpha=1;
 ctx.save();ctx.strokeStyle="#f8b778";ctx.globalAlpha=.55;const e=orbitEllipse(camera,w,h,.275);ctx.beginPath();ctx.ellipse(e.x,e.y,e.rx,e.ry,0,0,Math.PI);ctx.stroke();ctx.restore();
}
function createRenderer(canvas,back){
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas is unavailable");
 let gl=null,glFailed=false;
 const lost=e=>{e.preventDefault();glFailed=true;gl?.dispose();gl=null;};
 back.addEventListener("webglcontextlost",lost);
 const draw=(scene,edges,camera,time,opts,selected,hover)=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;if(w<2||h<2)return [];
  const q=QUALITY[opts.quality],dpr=Math.min(q.dpr,canvas.ownerDocument.defaultView.devicePixelRatio||1);
  const pw=Math.max(1,Math.round(w*dpr)),ph=Math.max(1,Math.round(h*dpr));
  for(const c of [canvas,back]){if(c.width!==pw)c.width=pw;if(c.height!==ph)c.height=ph;}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const cx=w/2+camera.x,cy=h/2+camera.y,radius=Math.min(w,h)*.077*camera.zoom;
  const disk=diskOrientation(camera,time);
  let gpu=false;
  if(opts.mode==="singularity"&&opts.quality!=="low"&&!glFailed){
   if(!gl){gl=createGL(back);if(!gl)glFailed=true;}
   if(gl)gpu=gl.draw(pw,ph,cx*dpr,cy*dpr,time,camera.zoom,opts.glow,disk,opts.quality==="cinematic"?3:opts.quality==="ultra"?2:1);
  }
  back.style.visibility=gpu?"visible":"hidden";
  if(!gpu)background(ctx,w,h,cx,cy,time,opts,q);
  if(["singularity","solar","galaxy"].includes(opts.mode)){
   ctx.strokeStyle="#8396cc22";ctx.lineWidth=.7;
   for(const f of (opts.mode==="singularity"?[.66,.83,1,1.17]:[.43,.64,.83,1.03])){const e=orbitEllipse(camera,w,h,f);ctx.beginPath();ctx.ellipse(e.x,e.y,e.rx,e.ry,0,0,Math.PI*2);ctx.stroke();}
  }
  if(!gpu&&opts.mode==="singularity")hole(ctx,cx,cy,radius,time,opts.glow,disk,camera,w,h);
  if(opts.mode==="solar"){ctx.fillStyle=gradient(ctx,cx,cy,radius*2,"#fff7bd","#f5a23700");ctx.beginPath();ctx.arc(cx,cy,radius*2,0,Math.PI*2);ctx.fill();}
  const points=project(scene,camera,w,h,time,opts.mode).filter(p=>opts.mode!=="singularity"||p.depth<=0||Math.hypot(p.sx-cx,p.sy-cy)>radius+p.size),index=new Map(points.map(p=>[p.id,p]));
  const visible=p=>p.sx>=-30&&p.sx<=w+30&&p.sy>=-30&&p.sy<=h+30;
  if(opts.edges&&(selected!==null||opts.allEdges)){
   ctx.save();if(opts.mode==="singularity"){ctx.beginPath();ctx.rect(0,0,w,h);ctx.moveTo(cx+radius*.92,cy);ctx.arc(cx,cy,radius*.92,0,Math.PI*2);ctx.clip("evenodd");}
   ctx.lineWidth=.7;ctx.strokeStyle="#7c9acd30";ctx.beginPath();
   if(opts.allEdges)for(const e of edges){const a=index.get(e.source),b=index.get(e.target);if(!a||!b||(!visible(a)&&!visible(b))||e.source===selected||e.target===selected)continue;ctx.moveTo(a.sx,a.sy);ctx.lineTo(b.sx,b.sy);}
   ctx.stroke();ctx.strokeStyle="#efc69bbb";ctx.lineWidth=1.4;ctx.beginPath();
   for(const e of edges){if(e.source!==selected&&e.target!==selected)continue;const a=index.get(e.source),b=index.get(e.target);if(a&&b){ctx.moveTo(a.sx,a.sy);ctx.lineTo(b.sx,b.sy);}}ctx.stroke();ctx.restore();
  }
  for(const p of points.slice().sort((a,b)=>b.depth-a.depth)){
   if(!visible(p))continue;
   const active=p.id===selected||p.id===hover;
   ctx.fillStyle=p.color;
   if(opts.glow&&(active||points.length<500)){ctx.globalAlpha=.12;ctx.beginPath();ctx.arc(p.sx,p.sy,p.size*2.5,0,Math.PI*2);ctx.fill();}
   ctx.globalAlpha=1;ctx.beginPath();ctx.arc(p.sx,p.sy,p.size,0,Math.PI*2);ctx.fill();
   if(active){ctx.strokeStyle="#ffffff";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.sx,p.sy,p.size+4,0,Math.PI*2);ctx.stroke();}
   if(active||(opts.labels&&points.length<=70)){
    ctx.font="11px system-ui,sans-serif";ctx.fillStyle="#e5edf9";ctx.strokeStyle="#080d18";ctx.lineWidth=3;const label=p.label.slice(0,45);ctx.strokeText(label,p.sx+9,p.sy-8);ctx.fillText(label,p.sx+9,p.sy-8);
   }
  }
  return points;
 };
 return {draw,dispose(){back.removeEventListener("webglcontextlost",lost);gl?.dispose();gl=null;}};
}
module.exports={createRenderer};
