"use strict";
// Synthetic Obsidian API facade for a browser-only demonstration. No real vault.
(()=>{
 const groups=["Architecture","Game development","Visual references","Design systems","Engineering","Research","Lessons learned","Projects"];
 const labels=["Foundation","Orbit","Shader","Interface","Prototype","Knowledge","Patterns","Systems","Reference","Testing","Design","Performance"];
 const notes=Array.from({length:96},(_,i)=>({path:groups[i%groups.length]+"/"+labels[Math.floor(i/groups.length)]+" "+String(i+1).padStart(2,"0")+".md"}));
 const resolved=Object.fromEntries(notes.map((n,i)=>[n.path,Object.fromEntries([1,7,19].map(k=>[notes[(i+k)%notes.length].path,1]))]));
 const events=()=>{const refs=new Set();return {on(name,fn){const ref={name,fn};refs.add(ref);return ref;},offref(ref){refs.delete(ref);},emit(name){for(const r of refs)if(r.name===name)r.fn();},size:()=>refs.size};};
 const vault=Object.assign(events(),{getMarkdownFiles:()=>notes.slice()});
 const cache=Object.assign(events(),{resolvedLinks:resolved});
 const root=document.getElementById("app"),notice=document.getElementById("preview-notice");
 const state={opened:[],saved:[],notices:[],view:null};
 const app={vault,metadataCache:cache,workspace:{
  getLeavesOfType:()=>[],getLeaf:()=>({openFile:async file=>{state.opened.push(file.path);notice.textContent="Preview opened: "+file.path;}}),revealLeaf:async()=>{},detachLeavesOfType:()=>{void state.view?.onClose();}
 }};
 class Plugin{constructor(){this.app=app;}async loadData(){return null;}async saveData(value){state.saved.push(JSON.parse(JSON.stringify(value)));}registerView(type,factory){state.factory=factory;}addRibbonIcon(){}addCommand(){}}
 class ItemView{constructor(){this.app=app;this.contentEl=root;this.cleanupCallbacks=[];}register(fn){this.cleanupCallbacks.push(fn);}}
 class Notice{constructor(message){state.notices.push(String(message));notice.textContent=message;}}
 window.module={exports:{}};window.require=id=>{if(id!=="obsidian")throw Error("Unexpected external import");return {Plugin,ItemView,Notice};};
 window.osgPreview={state,notes,cache,vault,root};
})();
