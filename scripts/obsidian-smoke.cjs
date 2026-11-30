"use strict";
// Actual desktop integration against an owned, disposable Obsidian profile.
// No existing profile, vault registry, or real vault is read or written.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process"),net=require("node:net"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),dist=path.join(root,"dist");
const manifest=JSON.parse(fs.readFileSync(path.join(dist,"manifest.json"),"utf8")),id=manifest.id;
const exe=process.env.OSG_OBSIDIAN||["C:/Program Files/Obsidian/Obsidian.exe",path.join(process.env.LOCALAPPDATA||"","Obsidian","Obsidian.exe")].find(p=>fs.existsSync(p));
if(!exe)throw Error("Set OSG_OBSIDIAN to the installed Obsidian executable.");
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const norm=p=>path.resolve(p).replace(/\\/g,"/").toLowerCase();
function noteHashes(vault){
 const files=[];function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.name.startsWith("."))continue;const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(e.isFile()&&e.name.endsWith(".md"))files.push(f);}}
 walk(vault);return files.sort().map(f=>[path.relative(vault,f).replace(/\\/g,"/"),crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex")]);
}
async function freePort(){const s=net.createServer();await new Promise((r,j)=>{s.once("error",j);s.listen(0,"127.0.0.1",r);});const port=s.address().port;await new Promise(r=>s.close(r));return port;}
async function connect(url){
 const socket=new WebSocket(url),pending=new Map(),errors=[],requests=[];let seq=0;
 await new Promise((r,j)=>{const timer=setTimeout(()=>j(Error("CDP connection timeout")),3000);socket.addEventListener("open",()=>{clearTimeout(timer);r();},{once:true});socket.addEventListener("error",()=>{clearTimeout(timer);j(Error("CDP connection failed"));},{once:true});});
 socket.addEventListener("message",event=>{const m=JSON.parse(event.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.text+" "+(m.params.exceptionDetails.exception?.description||""));if(m.method==="Network.requestWillBeSent"&&/^https?:/.test(m.params.request.url))requests.push(m.params.request.url);});
 function send(method,params={}){return new Promise((resolve,reject)=>{const n=++seq;pending.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))reject(Error("CDP timeout: "+method));},5000).unref();});}
 async function evaluate(expression){const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
 return {send,evaluate,errors,requests,close:()=>socket.close()};
}
async function main(){
 const work=fs.mkdtempSync(path.join(os.tmpdir(),"osg-obsidian-e2e-")),profile=path.join(work,"profile"),vault=path.join(work,"OSG-Synthetic-Integration");
 fs.mkdirSync(profile);fs.cpSync(path.join(dist,"Singularity-Demo-Vault-"+manifest.version),vault,{recursive:true});
 const before=noteHashes(vault);assert.equal(before.length,96);
 // Enable only our own plugin in the copied test vault; Obsidian's trust prompt still applies.
 fs.writeFileSync(path.join(vault,".obsidian","community-plugins.json"),JSON.stringify([id]));
 const registry={vaults:{[crypto.randomBytes(8).toString("hex")]:{path:vault,ts:Date.now(),open:true}}};
 fs.writeFileSync(path.join(profile,"obsidian.json"),JSON.stringify(registry));
 const port=await freePort(),child=cp.spawn(exe,["--user-data-dir="+profile,"--remote-debugging-address=127.0.0.1","--remote-debugging-port="+port,"--no-first-run"],{stdio:"ignore",windowsHide:false});
 let c=null,passed=false;
 const report={status:"FAIL",synthetic:true,checks:[]};
 const guard="(()=>{const p=window.app?.vault?.adapter?.getBasePath?.();return typeof p==='string'&&p.replace(/\\\\/g,'/').toLowerCase()==="+JSON.stringify(norm(vault))+";})()";
 async function checked(expression){
  if(!c||await c.evaluate(guard)!==true)throw Error("Safety guard: target is not the isolated synthetic vault.");
  return c.evaluate(expression);
 }
 async function until(fn,label,ms=15000){const end=Date.now()+ms;while(Date.now()<end){try{const v=await fn();if(v)return v;}catch{}await wait(200);}throw Error("Timed out: "+label);}
 try{
  console.log("Launching isolated desktop test instance.");
  await until(async()=>{
   if(child.exitCode!==null)throw Error("Owned app process exited.");
   const response=await fetch("http://127.0.0.1:"+port+"/json/list",{signal:AbortSignal.timeout(1200)});
   const targets=await response.json();
   for(const target of targets.filter(t=>t.type==="page"&&t.webSocketDebuggerUrl)){
    let candidate;try{candidate=await connect(target.webSocketDebuggerUrl);if(await candidate.evaluate(guard)===true){c=candidate;return true;}}catch{}candidate?.close();
   }return false;
  },"isolated Obsidian vault identity",30000);
  report.checks.push("verified exact temporary vault identity");
  await c.send("Runtime.enable");await c.send("Network.enable");await c.send("Network.setBlockedURLs",{urls:["http://*","https://*"]});await c.send("Page.enable");
  // Act on the real Obsidian trust dialog ONLY after the exact test-vault guard above.
  report.trustDialogClicked=false;
  console.log("Verified exact synthetic vault; waiting for native command.");
  const command=id+":open-graph";
  try{
   await until(async()=>{
    if(await checked("Boolean(window.app?.commands?.commands?.["+JSON.stringify(command)+"])"))return true;
    const trust=await checked("(()=>{const b=[...document.querySelectorAll('button')].find(x=>/^(trust author and enable plugins|trust author & enable plugins)$/i.test(x.textContent.trim()));if(b){b.click();return true;}return false;})()");
    if(trust)report.trustDialogClicked=true;
    return false;
   },"plugin command registered",30000);
  }catch(error){
   report.startupDiagnostics=await checked("({modal:document.querySelector('.modal')?.innerText?.slice(0,600)||null,buttons:[...document.querySelectorAll('.modal button')].map(b=>b.textContent.trim()),manifest:!!window.app?.plugins?.manifests?.['obsidian-singularity-graph'],enabled:window.app?.plugins?.enabledPlugins?.has?.('obsidian-singularity-graph')??null})");
   throw error;
  }
  report.checks.push("native plugin command registered");
  await checked("window.app.setting?.close?.();window.app.commands.executeCommandById("+JSON.stringify(command)+")");
  await until(async()=>await checked("document.querySelector('.osg-count')?.textContent?.includes('96 / 96 nodes')&&document.querySelector('.osg-count')?.textContent?.includes('288 links')"),"96 native notes and 288 resolved links",45000);
  report.checks.push("native graph resolved 96 notes and 288 links");
  await wait(500);
  report.webglShaderVisible=await checked("document.querySelector('.osg-back').style.visibility==='visible'");
  const screenshot=await c.send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(dist,"obsidian-screenshot.png"),Buffer.from(screenshot.data,"base64"));
  await checked("document.querySelector('.osg-search').value='Foundation';document.querySelector('.osg-search').dispatchEvent(new Event('input',{bubbles:true}));true");
  assert.match(await checked("document.querySelector('.osg-count').textContent"),/8 \/ 96 nodes/);
  await checked("document.querySelector('.osg-result').click();document.querySelector('.osg-details button').click();true");
  await until(async()=>await checked("Boolean(window.app.workspace.getActiveFile()?.path?.includes('Foundation'))"),"actual note opening",8000);
  report.checks.push("native search and opening existing note");
  await checked("window.app.workspace.revealLeaf(window.app.workspace.getLeavesOfType("+JSON.stringify(id)+")[0]);true");
  await wait(300);
  await checked("(()=>{const a=[...document.querySelectorAll('.osg-tab')].find(b=>b.textContent==='Appearance');a.click();const s=[...document.querySelectorAll('.osg-select')][1];s.value='galaxy';s.dispatchEvent(new Event('change',{bubbles:true}));return true;})()");
  await until(async()=>await checked("document.querySelector('.osg-mode')?.textContent==='GALAXY MODE'"),"native mode switch",5000);
  report.checks.push("native visualization settings");
  const prefFile=path.join(vault,".obsidian","plugins",id,"data.json");
  await until(()=>fs.existsSync(prefFile),"native settings write",5000);
  const prefs=JSON.parse(fs.readFileSync(prefFile,"utf8"));assert.equal(prefs.mode,"galaxy");assert.ok(Object.keys(prefs).every(k=>["mode","quality","motion","speed","edges","allEdges","labels","glow"].includes(k)));
  report.checks.push("only allowlisted settings persisted");
  const newNote=path.join(vault,"Synthetic Event Test.md");fs.writeFileSync(newNote,"# Synthetic Event Test\n");
  await checked("(()=>{const a=[...document.querySelectorAll('.osg-tab')].find(b=>b.textContent==='Explore');a.click();const s=document.querySelector('.osg-search');s.value='';s.dispatchEvent(new Event('input',{bubbles:true}));return true;})()");
  await until(async()=>await checked("document.querySelector('.osg-count')?.textContent?.includes('97 / 97 nodes')"),"native file creation event",10000);
  fs.unlinkSync(newNote);
  await until(async()=>await checked("document.querySelector('.osg-count')?.textContent?.includes('96 / 96 nodes')"),"native file deletion event",10000);
  report.checks.push("native live metadata refresh");
  await checked("window.app.workspace.detachLeavesOfType("+JSON.stringify(id)+");true");
  await until(async()=>await checked("document.querySelector('.osg-root')===null"),"native graph view close",5000);
  await checked("window.app.commands.executeCommandById("+JSON.stringify(command)+");true");
  await until(async()=>await checked("document.querySelector('.osg-root')!==null"),"native graph view reopen",5000);
  report.checks.push("native close and reopen");
  assert.deepEqual(noteHashes(vault),before);report.checks.push("all 96 original Markdown SHA-256 hashes unchanged");
  report.pageHttpRequestsDuringTest=c.requests.length;report.runtimeExceptions=c.errors.length;report.runtimeExceptionDetails=c.errors.map(e=>e.slice(0,1600));
  report.status="PASS";passed=true;
 }catch(error){report.error=String(error.message);report.runtimeExceptionDetails=c?.errors||[];try{report.graphDiagnostics=await checked("({count:document.querySelector('.osg-count')?.textContent||null,root:!!document.querySelector('.osg-root'),mode:document.querySelector('.osg-mode')?.textContent||null})");}catch{}throw error;}
 finally{
  fs.writeFileSync(path.join(dist,"obsidian-report.json"),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
  c?.close();if(child.exitCode===null)child.kill();await wait(800);
  // Only the owned temporary test profile is eligible for cleanup.
  try{fs.rmSync(work,{recursive:true,force:true,maxRetries:2,retryDelay:250});}catch{console.log("Temporary synthetic test folder retained because Windows still has it open.");}
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
