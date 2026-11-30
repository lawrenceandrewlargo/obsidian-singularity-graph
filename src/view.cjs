"use strict";
const {createRenderer}=require("./renderer.cjs");
const {selectGraph,createScene,nearest,camera,color,project}=require("./scene.cjs");
const {settings,QUALITY,MODES}=require("./settings.cjs");
const {parseGraphify,LIMIT_BYTES}=require("./importer.cjs");
const MODE_LABELS={singularity:"Singularity",galaxy:"Galaxy",solar:"Solar system",constellation:"Constellation",neural:"Neural network",cyberspace:"Cyberspace"};
function mountView(root,api){
 const doc=root.ownerDocument,win=doc.defaultView;
 const element=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const button=(text,action,cls="osg-button")=>{const b=element("button",cls,text);b.type="button";b.addEventListener("click",action);return b;};
 const label=(text,child)=>{const l=element("label","osg-field");l.append(element("span","osg-field-label",text),child);return l;};
 const select=(entries,value)=>{const s=element("select","osg-select");for(const [key,title] of entries){const o=element("option","",title);o.value=key;s.append(o);}s.value=value;return s;};
 root.replaceChildren();root.classList.add("osg-root");
 let opts=settings(api.prefs),cam=camera(),vaultGraph={nodes:[],edges:[]},imported=null,source="vault";
 let graph=vaultGraph,selected=null,hover=null,subset={nodes:[],edges:[],matched:0,matchedEdges:0,total:0},scene=[],points=[];
 let disposed=false,raf=null,refreshTimer=null,last=0,sim=0,dirty=true,visible=true,importVersion=0,drag=null,renderer=null,focusId=null,focusZoom=1.8,focusAnimating=false;
 if(opts.mode==="singularity")cam.pitch=.38;
 const motionQuery=win.matchMedia?.("(prefers-reduced-motion: reduce)");
 if(motionQuery?.matches&&!api.motionExplicit)opts.motion=false;
 const header=element("header","osg-header"),brand=element("div","osg-brand"),mark=element("span","osg-mark","◉");
 const brandText=element("div","");brandText.append(element("div","osg-kicker","SINGULARITY / KNOWLEDGE ATLAS"),element("strong","osg-title","Your universe of ideas"));brand.append(mark,brandText);
 const local=element("span","osg-local","●  LOCAL · READ ONLY");
 const actions=element("div","osg-header-actions");
 const panelToggle=button("Controls",()=>{root.classList.toggle("osg-panel-hidden");panelToggle.setAttribute("aria-expanded",String(!root.classList.contains("osg-panel-hidden")));request();});
 panelToggle.setAttribute("aria-expanded","true");actions.append(local,panelToggle);header.append(brand,actions);
 const main=element("div","osg-main"),stage=element("div","osg-stage"),back=element("canvas","osg-back"),canvas=element("canvas","osg-canvas");
 back.setAttribute("aria-hidden","true");canvas.tabIndex=0;canvas.setAttribute("aria-label","Interactive knowledge graph. Arrow keys rotate, plus and minus zoom, Home resets view, Escape clears selection.");
 stage.append(back,canvas);
 const hud=element("div","osg-hud"),modeText=element("div","osg-mode"),count=element("div","osg-count"),hint=element("div","osg-hint","Drag to rotate · Shift-drag to pan · Scroll to zoom · Click space to clear");
 hud.append(modeText,count);stage.append(hud,hint);
 const nav=element("div","osg-nav");
 const unfocus=()=>{focusId=null;focusAnimating=false;};
 const reset=()=>{unfocus();cam=camera();if(opts.mode==="singularity")cam.pitch=.38;sim=0;last=0;request();};
 const zoomBy=f=>{unfocus();cam.zoom=Math.max(.45,Math.min(5,cam.zoom*f));request();};
 nav.append(button("−",()=>zoomBy(1/1.22)),button("+",()=>zoomBy(1.22)),button("Reset",reset));stage.append(nav);
 const sidebar=element("aside","osg-sidebar"),controls=element("div","osg-controls");
 const section=(title,sub)=>{const s=element("div","osg-section");s.append(element("h3","osg-section-title",title));if(sub)s.append(element("p","osg-muted",sub));controls.append(s);return s;};
 const data=section("01 / Data source"),sourceSelect=select([["vault","Current Obsidian vault"],["graphify","Imported Graphify graph"]],"vault");sourceSelect.options[1].disabled=true;
 const file=element("input","osg-file");file.type="file";file.accept=".json,application/json";file.hidden=true;
 const importButton=button("Import Graphify JSON",()=>file.click());const clearButton=button("Clear import",()=>{importVersion++;imported=null;sourceSelect.options[1].disabled=true;setSource("vault");});clearButton.disabled=true;
 const dataActions=element("div","osg-inline");dataActions.append(importButton,clearButton);
 data.append(label("Source",sourceSelect),dataActions,file);
 const visual=section("02 / Appearance"),modeSelect=select(MODES.map(m=>[m,MODE_LABELS[m]]),opts.mode),quality=select([["low","Low · 24 FPS"],["balanced","Balanced · 45 FPS"],["ultra","Ultra - 60 FPS"],["cinematic","Cinematic - 30 FPS"]],opts.quality);
 visual.append(label("Universe",modeSelect),label("Graphics quality",quality));
 const speed=element("input","osg-range");speed.type="range";speed.min="0";speed.max="2";speed.step=".1";speed.value=String(opts.speed);
 const speedLabel=element("span","osg-muted",opts.speed.toFixed(1)+"×");const speedField=label("Orbital speed",speed);speedField.append(speedLabel);visual.append(speedField);
 const toggles=element("div","osg-toggles");
 const checks={};
 for(const [key,title] of [["motion","Animate"],["edges","Connections"],["allEdges","All connections"],["labels","Labels"],["glow","Glow"]]){
  const input=element("input","");input.type="checkbox";input.checked=opts[key];checks[key]=input;
  const l=element("label","osg-check");l.append(input,element("span","",title));toggles.append(l);
 }visual.append(toggles);
 const filter=section("03 / Explore"),search=element("input","osg-search");search.type="search";search.placeholder="Search nodes…";search.setAttribute("aria-label","Search nodes");
 const groupSelect=select([["","All groups"]],"");
 filter.append(label("Search",search),label("Folder / community",groupSelect),button("Refresh vault",()=>refreshVault()));
 const details=element("div","osg-details"),listHead=element("div","osg-list-head","MATCHING NODES"),list=element("div","osg-list");
 list.setAttribute("aria-label","Matching nodes");const results=element("div","osg-results");results.append(listHead,list,details);
 const tabbar=element("div","osg-tabbar");
 const exploreTab=button("Explore",()=>tab("explore"),"osg-tab");
 const visualTab=button("Appearance",()=>tab("visual"),"osg-tab");
 function tab(which){
  const explore=which==="explore";
  data.hidden=!explore;filter.hidden=!explore;results.hidden=!explore;visual.hidden=explore;
  exploreTab.setAttribute("aria-pressed",String(explore));visualTab.setAttribute("aria-pressed",String(!explore));
 }
 tabbar.append(exploreTab,visualTab);sidebar.append(tabbar,controls,results);main.append(stage,sidebar);root.append(header,main);tab("explore");
 try{renderer=createRenderer(canvas,back);}catch{api.notify("Canvas unavailable; use the note list.");}
 function notify(message){if(!disposed)api.notify(message);}
 function save(){api.save?.(settings(opts));}
 function request(){dirty=true;if(!disposed&&raf===null&&!doc.hidden&&visible)raf=win.requestAnimationFrame(frame);}
 function frame(now){
  raf=null;if(disposed||doc.hidden||!visible)return;
  const anim=opts.motion&&opts.speed>0;
  const elapsed=last?now-last:0;
  if(dirty||(anim||focusAnimating)&&elapsed>=1000/QUALITY[opts.quality].fps){
   if(anim&&last)sim+=Math.min(.08,elapsed/1000)*opts.speed;
   last=now;dirty=false;
   if(focusId){
    const node=scene.find(n=>n.id===focusId),w=canvas.clientWidth,h=canvas.clientHeight;
    if(node&&w>2&&h>2){
     const ease=opts.motion?.18:1;
     cam.zoom+=(focusZoom-cam.zoom)*ease;
     const target=project([node],{...cam,x:0,y:0},w,h,sim,opts.mode)[0];
     const tx=w/2-target.sx,ty=h/2-target.sy;
     cam.x+=(tx-cam.x)*ease;cam.y+=(ty-cam.y)*ease;
     focusAnimating=Math.abs(tx-cam.x)+Math.abs(ty-cam.y)+Math.abs(focusZoom-cam.zoom)*40>.8;
    }else unfocus();
   }
   if(renderer){try{points=renderer.draw(scene,subset.edges,cam,sim,opts,selected,hover);}catch{renderer.dispose();renderer=null;notify("Graph renderer unavailable; use the note list.");}}
  }
  if((anim||focusAnimating)&&renderer)raf=win.requestAnimationFrame(frame);
 }
 function stop(){if(raf!==null){win.cancelAnimationFrame(raf);raf=null;}last=0;}
 function syncGroups(){
  const prev=groupSelect.value;groupSelect.replaceChildren();
  const groups=[...new Set(graph.nodes.map(n=>n.folder))].sort();
  for(const [key,title] of [["","All groups"],...groups.filter(Boolean).map(g=>[g,g])]){const o=element("option","",title);o.value=key;groupSelect.append(o);}
  groupSelect.value=groups.includes(prev)?prev:"";
 }
 function setSource(next){
  source=next==="graphify"&&imported?"graphify":"vault";sourceSelect.value=source;
  graph=source==="vault"?vaultGraph:imported;unfocus();selected=null;hover=null;search.value="";syncGroups();rebuild();
 }
 function describe(){
  details.replaceChildren();const n=graph.nodes.find(x=>x.id===selected);
  if(!n){details.append(element("span","osg-muted","Select a star or a result to inspect its relationships."));return;}
  details.append(element("strong","osg-node-title",n.label),element("div","osg-muted",(n.folder||"Root")+" · "+n.degree+" relationships"));
  if(source==="vault"){const open=button("Open note",()=>{void openSelected();});details.append(open);}
  else details.append(element("div","osg-muted","Imported node · no file access"));
  details.append(button("Focus star",()=>{focusId=n.id;focusZoom=Math.max(1.8,cam.zoom);focusAnimating=true;request();}));
  const neighbors=new Set();
  for(const e of graph.edges){if(e.source===n.id)neighbors.add(e.target);if(e.target===n.id)neighbors.add(e.source);if(neighbors.size>=8)break;}
  if(neighbors.size){const names=new Map(graph.nodes.map(v=>[v.id,v.label]));const heading=element("div","osg-list-head","CONNECTED NODES");details.append(heading);for(const id of neighbors){const b=button(names.get(id)||id,()=>choose(id,false),"osg-neighbor");details.append(b);}}
 }
 async function openSelected(){
  const id=selected;if(source!=="vault"||!id)return;
  try{if(!await api.open(id))notify("Note no longer exists.");}catch{notify("Unable to open the note.");}
 }
 function clearSelection(){unfocus();selected=null;hover=null;describe();request();}
 function choose(id,open=false){
  if(!graph.nodes.some(n=>n.id===id))return;
  unfocus();selected=id;if(!subset.nodes.some(n=>n.id===id)){search.value="";groupSelect.value="";rebuild();}else{describe();request();}if(open)void openSelected();
 }
 function rebuild(){
  const q=QUALITY[opts.quality];subset=selectGraph(graph,search.value,groupSelect.value,q.nodes,q.edges,selected);scene=createScene(subset.nodes,opts.mode);
  if(selected&&!graph.nodes.some(n=>n.id===selected)){selected=null;unfocus();}
  if(focusId&&!subset.nodes.some(n=>n.id===focusId))unfocus();
  list.replaceChildren();
  for(const n of subset.nodes.slice(0,200)){
   const b=button("",()=>choose(n.id),"osg-result");
   b.title=n.label+" · "+n.id;const dot=element("span","osg-dot");dot.style.backgroundColor=color(n.folder);
   const text=element("span","osg-result-text");text.append(element("span","osg-result-name",n.label),element("small","",n.folder||"Root"));
   b.append(dot,text,element("span","osg-degree",String(n.degree)));b.addEventListener("dblclick",()=>choose(n.id,true));list.append(b);
  }
  if(!subset.nodes.length)list.append(element("p","osg-muted","No matching nodes."));
  listHead.textContent="MATCHING NODES / "+subset.matched+(subset.nodes.length>200?" · first 200 listed":"");
  modeText.textContent=MODE_LABELS[opts.mode].toUpperCase()+" MODE";
  count.textContent=subset.nodes.length+" / "+subset.total+" nodes · "+subset.edges.length+" links"+(subset.matched>subset.nodes.length||subset.matchedEdges>subset.edges.length?" · quality limit":"");
  describe();request();
 }
 function refreshVault(){
  if(disposed)return;
  try{vaultGraph=api.read();if(source==="vault"){graph=vaultGraph;syncGroups();rebuild();}}catch{notify("Unable to read vault metadata.");}
 }
 function scheduleRefresh(){if(disposed||refreshTimer!==null)return;refreshTimer=win.setTimeout(()=>{refreshTimer=null;refreshVault();},180);}
 const unsubscribe=api.subscribe?.(scheduleRefresh)||(()=>{});
 sourceSelect.addEventListener("change",()=>setSource(sourceSelect.value));
 file.addEventListener("change",async()=>{
  const f=file.files?.[0],version=++importVersion;file.value="";
  if(!f)return;
  if(f.size>LIMIT_BYTES){notify("Graphify export exceeds 8 MB.");return;}
  try{const parsed=parseGraphify(await f.text());if(disposed||version!==importVersion)return;imported=parsed;sourceSelect.options[1].disabled=false;clearButton.disabled=false;setSource("graphify");}
  catch(error){if(version===importVersion)notify(error.message);}
 });
 clearButton.addEventListener("click",()=>{clearButton.disabled=true;});
 modeSelect.addEventListener("change",()=>{opts=settings({...opts,mode:modeSelect.value});reset();rebuild();save();});
 quality.addEventListener("change",()=>{opts=settings({...opts,quality:quality.value});rebuild();save();});
 speed.addEventListener("input",()=>{opts=settings({...opts,speed:Number(speed.value)});speedLabel.textContent=opts.speed.toFixed(1)+"×";request();});
 speed.addEventListener("change",save);
 for(const [key,input] of Object.entries(checks))input.addEventListener("change",()=>{opts=settings({...opts,[key]:input.checked});last=0;request();save();});
 search.addEventListener("input",rebuild);groupSelect.addEventListener("change",rebuild);
 const coords=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
 canvas.addEventListener("pointerdown",e=>{if(e.button!==0)return;const [x,y]=coords(e);drag={id:e.pointerId,x,y,dx:0,dy:0,pan:e.shiftKey};canvas.setPointerCapture?.(e.pointerId);});
 canvas.addEventListener("pointermove",e=>{
  const [x,y]=coords(e);
  if(drag&&drag.id===e.pointerId){
   const dx=x-drag.x,dy=y-drag.y;drag.dx+=Math.abs(dx);drag.dy+=Math.abs(dy);drag.x=x;drag.y=y;
   if(dx||dy)unfocus();if(drag.pan){cam.x+=dx;cam.y+=dy;}else{cam.yaw+=dx*.006;cam.pitch=Math.max(.08,Math.min(1.55,cam.pitch+dy*.006));}request();
  }else{const n=nearest(points,x,y),id=n?.id||null;if(id!==hover){hover=id;canvas.style.cursor=n?"pointer":"grab";request();}}
 });
 canvas.addEventListener("pointerup",e=>{if(!drag||drag.id!==e.pointerId)return;const click=drag.dx+drag.dy<7;drag=null;if(click){const [x,y]=coords(e),n=nearest(points,x,y);if(n)choose(n.id);else clearSelection();}});
 canvas.addEventListener("pointercancel",()=>{drag=null;});
 canvas.addEventListener("lostpointercapture",()=>{drag=null;});
 canvas.addEventListener("pointerleave",()=>{hover=null;request();});
 canvas.addEventListener("dblclick",e=>{const [x,y]=coords(e),n=nearest(points,x,y);if(n)choose(n.id,true);});
 canvas.addEventListener("wheel",e=>{e.preventDefault();zoomBy(Math.exp(Math.max(-150,Math.min(150,-e.deltaY))*.002));},{passive:false});
 canvas.addEventListener("keydown",e=>{
  const actions={ArrowLeft:()=>{cam.yaw-=.13;},ArrowRight:()=>{cam.yaw+=.13;},ArrowUp:()=>{cam.pitch=Math.max(.08,cam.pitch-.1);},ArrowDown:()=>{cam.pitch=Math.min(1.55,cam.pitch+.1);},"+":()=>zoomBy(1.2),"=":()=>zoomBy(1.2),"-":()=>zoomBy(1/1.2),Home:reset,Escape:clearSelection,Enter:()=>{void openSelected();}};
  if(Object.hasOwn(actions,e.key)){e.preventDefault();if(e.key!=="Enter")unfocus();actions[e.key]();request();}
 });
 const ro=new win.ResizeObserver(request);ro.observe(stage);
 const io=win.IntersectionObserver?new win.IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;if(visible)request();else stop();}):null;io?.observe(stage);
 const visibility=()=>{if(doc.hidden)stop();else request();};doc.addEventListener("visibilitychange",visibility);
 refreshVault();
 return {dispose(){
  if(disposed)return;disposed=true;importVersion++;stop();if(refreshTimer!==null)win.clearTimeout(refreshTimer);unsubscribe();ro.disconnect();io?.disconnect();doc.removeEventListener("visibilitychange",visibility);renderer?.dispose();root.replaceChildren();root.classList.remove("osg-root","osg-panel-hidden");
 }};
}
module.exports={mountView};
