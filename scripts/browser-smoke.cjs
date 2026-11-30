"use strict";
// Browser-only synthetic integration test. CDP is local to an ephemeral browser profile.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process"),assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const root=path.resolve(__dirname,".."),dist=path.join(root,"dist");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const browser=process.env.OSG_CHROME||[
 "C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
 "/usr/bin/google-chrome","/usr/bin/chromium","/usr/bin/chromium-browser"
].find(f=>fs.existsSync(f));
if(!browser)throw Error("Set OSG_CHROME to a Chromium browser executable.");
async function main(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),"osg-smoke-"));
 const args=["--headless=new","--remote-debugging-port=0","--user-data-dir="+profile,"--window-size=1440,900","--no-first-run","--no-default-browser-check","--disable-background-networking","--disable-sync","--disable-component-update","--disable-extensions","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","about:blank"];
 const child=cp.spawn(browser,args,{stdio:"ignore",windowsHide:true});let socket;
 try{
  const portFile=path.join(profile,"DevToolsActivePort");
  let port=0;
  for(let i=0;i<120&&!port;i++){try{port=Number(fs.readFileSync(portFile,"utf8").split(/\r?\n/)[0])||0;}catch{}if(!port)await sleep(150);}
  if(!port)throw Error("Chromium debug port did not become ready.");
  const pages=await(await fetch("http://127.0.0.1:"+port+"/json/list")).json();
  socket=new WebSocket(pages.find(p=>p.type==="page").webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true});});
  let seq=0;const pending=new Map(),requests=[],errors=[];
  socket.addEventListener("message",ev=>{
   const msg=JSON.parse(ev.data);
   if(msg.id&&pending.has(msg.id)){const p=pending.get(msg.id);pending.delete(msg.id);msg.error?p.reject(Error(msg.error.message)):p.resolve(msg.result);}
   if(msg.method==="Network.requestWillBeSent"&&/^https?:/.test(msg.params.request.url))requests.push(msg.params.request.url);
   if(msg.method==="Runtime.exceptionThrown")errors.push(msg.params.exceptionDetails.text+" "+(msg.params.exceptionDetails.exception?.description||""));
  });
  function send(method,params={}){
   return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));setTimeout(()=>{if(pending.delete(id))reject(Error("CDP timeout: "+method));},5000).unref();});
  }
  async function evaluate(expression){
   const result=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
   if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
   return result.result.value;
  }
  await send("Runtime.enable");await send("Network.enable");await send("Network.setBlockedURLs",{urls:["http://*","https://*"]});await send("Page.enable");
  await send("Page.navigate",{url:pathToFileURL(path.join(dist,"preview","index.html")).href});
  let ready=false;for(let i=0;i<50;i++){if(await evaluate("document.body?.dataset.ready==='true'")){ready=true;break;}await sleep(100);}assert.ok(ready,"preview loaded");
  await sleep(800);
  const result=await evaluate("({count:document.querySelector('.osg-count').textContent,canvas:document.querySelector('.osg-canvas').width,gpu:document.querySelector('.osg-back').style.visibility,errors:osgPreview.state.notices})");
  assert.match(result.count,/96 \/ 96 nodes/);assert.ok(result.canvas>100);assert.deepEqual(result.errors,[]);
  const shot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(dist,"preview-screenshot.png"),Buffer.from(shot.data,"base64"));
  const gpu=result.gpu==="visible";
  assert.ok(gpu,"WebGL shader must be active for rotation verification");
  await evaluate("(()=>{const motion=[...document.querySelectorAll('.osg-check')].find(l=>l.textContent==='Animate').querySelector('input');motion.checked=false;motion.dispatchEvent(new Event('change',{bubbles:true}));window.osgProbe={orient:[],angles:[],ellipses:[],highlights:0,all:0};const g=WebGLRenderingContext.prototype,original=g.uniform3f;g.uniform3f=function(loc,a,b,c){osgProbe.orient.push([a,b,c]);return original.call(this,loc,a,b,c);};const c=CanvasRenderingContext2D.prototype,rotate=c.rotate,stroke=c.stroke,ellipse=c.ellipse;c.ellipse=function(x,y,rx,ry,...rest){osgProbe.ellipses.push([rx,ry]);return ellipse.call(this,x,y,rx,ry,...rest);};c.rotate=function(a){osgProbe.angles.push(a);return rotate.call(this,a);};c.stroke=function(...args){if(this.strokeStyle==='#efc69b'||this.strokeStyle==='#efc69bbb'||this.strokeStyle==='rgba(239, 198, 155, 0.733)')osgProbe.highlights++;if(this.strokeStyle==='#7c9acd30'||this.strokeStyle.startsWith('rgba(124, 154, 205,'))osgProbe.all++;return stroke.apply(this,args);};[...document.querySelectorAll('button')].find(b=>b.textContent==='Reset').click();})()");
  await sleep(120);
  const originalOrientation=await evaluate("osgProbe.orient.at(-1)");
  assert.equal(originalOrientation.length,3);
  const rect=await evaluate("(()=>{const r=document.querySelector('.osg-canvas').getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};})()");
  async function drag(dx,dy){
   const x=rect.x+rect.w*.5,y=rect.y+rect.h*.5;
   await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});
   await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:x+dx,y:y+dy,button:"left",buttons:1});
   await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:x+dx,y:y+dy,button:"left",clickCount:1});
   await sleep(120);
  }
  await drag(160,-62);
  const rotated=await evaluate("osgProbe.orient.at(-1)");
  assert.equal(rotated[0],0);assert.ok(Math.abs(rotated[2]-originalOrientation[2])>.05&&Math.abs(rotated[1]-originalOrientation[1])>.05,"drag updates disk phase and shared inclination");
  const tilted=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(dist,"preview-tilted.png"),Buffer.from(tilted.data,"base64"));
  await evaluate("(()=>{const s=[...document.querySelectorAll('select')][2];s.value='cinematic';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await sleep(350);
  assert.equal(await evaluate("document.querySelector('.osg-back').style.visibility"),"visible");
  assert.equal(await evaluate("[...document.querySelectorAll('select')][2].value"),"cinematic");
  const cinema=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(dist,"preview-cinematic.png"),Buffer.from(cinema.data,"base64"));
  await evaluate("(()=>{const s=[...document.querySelectorAll('select')][2];s.value='balanced';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Reset').click()");await sleep(100);
  await evaluate("document.querySelector('.osg-result').click()");await sleep(100);
  assert.ok(await evaluate("Boolean(document.querySelector('.osg-node-title'))"));
  assert.ok(await evaluate("osgProbe.highlights>0"),"selected connections painted");
  await evaluate("osgProbe.highlights=0;osgProbe.all=0");
  const bx=rect.x+5,by=rect.y+rect.h-5;
  await send("Input.dispatchMouseEvent",{type:"mousePressed",x:bx,y:by,button:"left",clickCount:1});
  await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:bx,y:by,button:"left",clickCount:1});
  await sleep(120);
  assert.equal(await evaluate("Boolean(document.querySelector('.osg-node-title'))"),false);
  assert.equal(await evaluate("osgProbe.highlights"),0);assert.equal(await evaluate("osgProbe.all"),0);
  await evaluate("document.querySelector('.osg-result').click();document.querySelector('.osg-canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));");
  assert.equal(await evaluate("Boolean(document.querySelector('.osg-node-title'))"),false);
  await evaluate("(()=>{const c=[...document.querySelectorAll('.osg-check')].find(l=>l.textContent==='All connections').querySelector('input');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await sleep(120);assert.ok(await evaluate("osgProbe.all>0"),"all connections opt-in");
  await evaluate("(()=>{const c=[...document.querySelectorAll('.osg-check')].find(l=>l.textContent==='All connections').querySelector('input');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));const s=[...document.querySelectorAll('select')][2];s.value='low';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await sleep(120);const fallbackAspect=await evaluate("osgProbe.ellipses.at(-1)[1]/osgProbe.ellipses.at(-1)[0]");
  await drag(-150,45);assert.ok(Math.abs((await evaluate("osgProbe.ellipses.at(-1)[1]/osgProbe.ellipses.at(-1)[0]"))-fallbackAspect)>.05,"Canvas disk follows shared inclination");
  await evaluate("(()=>{const s=[...document.querySelectorAll('select')][2];s.value='balanced';s.dispatchEvent(new Event('change',{bubbles:true}));[...document.querySelectorAll('button')].find(b=>b.textContent==='Reset').click();})()");
  await evaluate("[...document.querySelectorAll('.osg-tab')].find(b=>b.textContent==='Appearance').click()");
  assert.equal(await evaluate("document.querySelector('.osg-results').hidden"),true);
  await evaluate("[...document.querySelectorAll('.osg-tab')].find(b=>b.textContent==='Explore').click()");
  assert.equal(await evaluate("document.querySelector('.osg-results').hidden"),false);
  await evaluate("document.querySelector('.osg-search').value='Foundation';document.querySelector('.osg-search').dispatchEvent(new Event('input',{bubbles:true}));");
  assert.match(await evaluate("document.querySelector('.osg-count').textContent"),/8 \/ 96 nodes/);
  await evaluate("document.querySelector('.osg-result').click();document.querySelector('.osg-details button').click();");
  await sleep(100);assert.equal(await evaluate("osgPreview.state.opened.length"),1);
  await evaluate("[...document.querySelectorAll('.osg-details button')].find(b=>b.textContent==='Focus star').click()");await sleep(300);
  assert.equal(await evaluate("osgPreview.state.notices.length"),0);
  for(const mode of ["galaxy","solar","constellation","neural","cyberspace","singularity"]){
   await evaluate("(()=>{const s=[...document.querySelectorAll('select')][1];s.value="+JSON.stringify(mode)+";s.dispatchEvent(new Event('change',{bubbles:true}));})()");
   await sleep(90);assert.match(await evaluate("document.querySelector('.osg-mode').textContent"),/MODE/);
  }
  await evaluate("(()=>{const s=[...document.querySelectorAll('select')][2];s.value='low';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await sleep(150);assert.equal(await evaluate("document.querySelector('.osg-back').style.visibility"),"hidden");
  await evaluate("(()=>{const x=new DataTransfer();x.items.add(new File([JSON.stringify({nodes:[{id:'x',label:'<img>'},{id:'y',label:'Y'}],links:[{source:'x',target:'y'}]})],'graph.json',{type:'application/json'}));const f=document.querySelector('input[type=file]');f.files=x.files;f.dispatchEvent(new Event('change'));})()");
  await sleep(200);assert.match(await evaluate("document.querySelector('.osg-count').textContent"),/2 \/ 2 nodes/);
  await evaluate("document.querySelector('.osg-result').click()");
  assert.equal(await evaluate("document.querySelector('.osg-details').textContent.includes('Imported node')"),true);
  assert.equal(await evaluate("document.querySelector('.osg-details img')===null"),true);
  assert.equal(await evaluate("osgPreview.state.opened.length"),1);
  await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='Clear import').click()");
  assert.match(await evaluate("document.querySelector('.osg-count').textContent"),/96 \/ 96 nodes/);
  await evaluate("osgPreview.notes.push({path:'Synthetic new.md'});osgPreview.vault.emit('create')");
  await sleep(300);assert.match(await evaluate("document.querySelector('.osg-count').textContent"),/97 \/ 97 nodes/);
  await evaluate("(()=>{const s=[...document.querySelectorAll(\'select\')][2];s.value=\'ultra\';s.dispatchEvent(new Event(\'change\',{bubbles:true}));const a=[...document.querySelectorAll(\'.osg-check\')].find(l=>l.textContent===\'Animate\').querySelector(\'input\');a.checked=false;a.dispatchEvent(new Event(\'change\',{bubbles:true}));})()");
  const stressStart=Date.now();
  await evaluate("(()=>{const nodes=Array.from({length:2500},(_,i)=>({id:i,label:\'Stress \'+i,community:i%12}));const links=nodes.flatMap((n,i)=>[1,3,5,7].map(k=>({source:i,target:(i+k)%nodes.length})));const d=new DataTransfer();d.items.add(new File([JSON.stringify({nodes,links})],\'stress.json\',{type:\'application/json\'}));const f=document.querySelector(\'input[type=file]\');f.files=d.files;f.dispatchEvent(new Event(\'change\'));})()");
  let stressCount="";for(let i=0;i<30;i++){stressCount=await evaluate("document.querySelector(\'.osg-count\').textContent");if(stressCount.includes("2200 / 2500 nodes"))break;await sleep(100);}
  assert.match(stressCount,/2200 \/ 2500 nodes/);assert.match(stressCount,/quality limit/);assert.ok(Number(stressCount.match(/(\d+) links/)[1])<=7000);
  await sleep(300);assert.equal(await evaluate("osgPreview.state.notices.length"),0);const stressMs=Date.now()-stressStart;
  await evaluate("[...document.querySelectorAll(\'button\')].find(b=>b.textContent===\'Clear import\').click()");
  const saved=await evaluate("osgPreview.state.saved");assert.ok(saved.length>=7);assert.ok(saved.every(v=>Object.keys(v).every(k=>['mode','quality','motion','speed','edges','allEdges','labels','glow'].includes(k))));
  await evaluate("osgPreview.close()");assert.equal(await evaluate("osgPreview.root.childElementCount"),0);assert.equal(await evaluate("osgPreview.cache.size()+osgPreview.vault.size()"),0);
  await evaluate("osgPreview.open()");await sleep(150);assert.equal(await evaluate("osgPreview.cache.size()+osgPreview.vault.size()"),4);
  await evaluate("osgPreview.close()");assert.equal(await evaluate("osgPreview.cache.size()+osgPreview.vault.size()"),0);
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  const report={status:"PASS",synthetic:true,webglShaderVisible:gpu,stress:{inputNodes:2500,inputLinks:10000,renderedNodes:2200,renderedLinkCap:7000,elapsedMs:stressMs},requests,errors,checks:["preview mounted","96 nodes","canvas rendered","sidebar tabs","search","note open","camera focus","Cinematic preset rendering","WebGL and Canvas shared orbital inclination and phase","empty-space and Escape deselection","selected-only and opt-in all connections","six modes","low-quality fallback","Graphify import and literal labels","no imported file open","clear import","vault event refresh","large graph cap (2500 input nodes, 10000 links)","preferences allowlist","close/reopen cleanup","zero page HTTP(S) attempts","zero uncaught exceptions"]};
  fs.writeFileSync(path.join(dist,"browser-report.json"),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 }finally{socket?.close();child.kill();await sleep(400);try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200});}catch{}}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
