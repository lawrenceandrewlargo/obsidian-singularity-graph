"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {parseGraphify}=require("../src/importer.cjs");
const {settings,MODES}=require("../src/settings.cjs");
const {createScene,selectGraph,project,camera,nearest}=require("../src/scene.cjs");
test("Graphify node-link export retains only validated graph data",()=>{
 const g=parseGraphify(JSON.stringify({nodes:[{id:1,label:"<script>",community:0,source_file:"private/path"},{id:"2",label:"Two",community:2},{id:1},{id:{}}],links:[{source:1,target:"2",weight:3},{source:1,target:"bad"},{source:1,target:1}]}));
 assert.equal(g.nodes.length,2);assert.equal(g.nodes[0].label,"<script>");assert.equal(g.nodes[0].folder,"0");assert.equal(g.nodes[0].source_file,undefined);
 assert.deepEqual(g.edges,[{source:"graphify:1",target:"graphify:2",weight:3}]);
});
test("Graphify invalid and oversized data rejected",()=>{
 for(const x of ["bad","{}",'{"nodes":[],"links":[]}',JSON.stringify({nodes:Array(10001).fill({id:1}),links:[]})])assert.throws(()=>parseGraphify(x));
});
test("settings allowlist excludes unknown data and clamps values",()=>{
 const s=settings({quality:"__proto__",mode:"evil",speed:50,motion:false,private:"x",labels:"false"});
 assert.equal(s.quality,"balanced");assert.equal(s.mode,"singularity");assert.equal(s.speed,2);assert.equal(s.motion,false);assert.equal(s.labels,true);assert.equal(s.private,undefined);
});
const nodes=Array.from({length:200},(_,i)=>({id:i+".md",label:"Node "+i,folder:i%2?"A":"B",degree:i%10}));
const edges=nodes.slice(1).map((n,i)=>({source:nodes[i].id,target:n.id,weight:1}));
test("search and render caps preserve valid edge endpoints",()=>{
 const g=selectGraph({nodes,edges},"Node","",10,3,"0.md");
 assert.equal(g.matched,200);assert.equal(g.nodes.length,10);assert.equal(g.nodes[0].id,"0.md");assert.ok(g.edges.length<=3);
 const ids=new Set(g.nodes.map(n=>n.id));assert.ok(g.edges.every(e=>ids.has(e.source)&&ids.has(e.target)));
 assert.equal(selectGraph({nodes,edges},"","A",200,200).nodes.length,100);
});
test("all modes deterministic with finite projected positions, zoom and hit testing",()=>{
 for(const mode of MODES){
  const scene=createScene(nodes,mode);assert.deepEqual(scene,createScene(nodes,mode));
  const p=project(scene,camera(),1000,700,2,mode);assert.ok(p.every(n=>Number.isFinite(n.sx)&&Number.isFinite(n.sy)&&n.size>0));
  const first=p[0];assert.ok(nearest(p,first.sx,first.sy));
 }
});

test("disk orientation changes with yaw and pitch while remaining finite",()=>{
 const {diskOrientation}=require("../src/scene.cjs");
 const base=camera(),a=diskOrientation(base);
 const b=diskOrientation({...base,yaw:1,pitch:.25});
 assert.equal(a.angle,0);assert.equal(b.angle,0);assert.ok(Math.abs(a.phase-b.phase)>.05);
 assert.ok(Math.abs(a.aspect-b.aspect)>.05);
 for(let i=0;i<100;i++){const v=diskOrientation({...base,yaw:i*.2,pitch:.08+i*.014});assert.ok(Number.isFinite(v.angle)&&v.aspect>=.075&&v.aspect<=1);}
 assert.equal(settings({}).allEdges,false);assert.equal(settings({allEdges:true}).allEdges,true);
});
test("singularity nodes, accretion disk and perspective guides are coplanar",()=>{
 const {orbitEllipse,diskOrientation}=require("../src/scene.cjs");
 const scene=createScene(nodes,"singularity");
 assert.ok(scene.every(n=>n.y===0&&Math.hypot(n.x,n.z)>=.66));
 for(const pitch of [.08,.25,.63,1.2,1.55]){
  const cam={...camera(),pitch,yaw:.8,zoom:1.5,x:13,y:-20};
  assert.equal(diskOrientation(cam).aspect,Math.sin(pitch));
  for(const r of [.23,.55,.83,1.17]){
   const e=orbitEllipse(cam,1200,800,r);
   const ring=Array.from({length:24},(_,i)=>({x:r*Math.cos(i*Math.PI/12),y:0,z:r*Math.sin(i*Math.PI/12),degree:1}));
   const projected=project(ring,cam,1200,800,1.2,"singularity");
   for(const p of projected)assert.ok(Math.abs(((p.sx-e.x)/e.rx)**2+((p.sy-e.y)/e.ry)**2-1)<1e-8);
  }
 }
});
test("cinematic quality is allowlisted and bounded",()=>{
 const {settings,QUALITY}=require("../src/settings.cjs");
 assert.equal(settings({quality:"cinematic"}).quality,"cinematic");
 assert.equal(QUALITY.cinematic.fps,30);assert.ok(QUALITY.cinematic.nodes<=2200&&QUALITY.cinematic.edges<=7000);
});