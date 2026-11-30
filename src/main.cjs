"use strict";
const {Plugin, ItemView, Notice} = require("obsidian");
const {readGraph, openNote} = require("./adapter.cjs");
const {paint} = require("./renderer.cjs");
const VIEW="obsidian-singularity-graph";
class SingularityView extends ItemView {
  constructor(leaf){super(leaf);this.cleanup=null;this.register(()=>{this.cleanup?.();});}
  getViewType(){return VIEW;}
  getDisplayText(){return "Singularity Graph";}
  getIcon(){return "orbit";}
  async onOpen(){
    this.cleanup?.();
    const root=this.contentEl, doc=root.ownerDocument;
    root.replaceChildren();
    root.classList.add("osg-root");
    const toolbar=doc.createElement("div"); toolbar.className="osg-toolbar";
    const title=doc.createElement("strong");title.textContent="Singularity Graph";
    const input=doc.createElement("input");input.type="search";input.placeholder="Find a note";input.setAttribute("aria-label","Find a note");
    const refresh=doc.createElement("button");refresh.textContent="Refresh";
    const count=doc.createElement("span");count.className="osg-count";
    toolbar.append(title,input,refresh,count);
    const body=doc.createElement("div");body.className="osg-body";
    const canvas=doc.createElement("canvas");canvas.className="osg-canvas";canvas.setAttribute("aria-label","Orbital graph visualization");
    const list=doc.createElement("div");list.className="osg-list";list.setAttribute("aria-label","Matching notes");
    body.append(canvas,list);root.append(toolbar,body);
    let graph={nodes:[],edges:[]}, points=[], selected=null;
    const render=()=>{points=paint(canvas,graph,selected);};
    const choose=async id=>{selected=id;render();try{if(!await openNote(this.app,id))new Notice("Note no longer exists.");}catch{new Notice("Unable to open note.");}};
    const showList=()=>{
      const query=input.value.trim().toLowerCase();
      const hits=graph.nodes.filter(n=>n.id.toLowerCase().includes(query));
      list.replaceChildren();
      for(const n of hits.slice(0,150)){
        const b=doc.createElement("button");b.textContent=n.id;b.title=n.id;
        b.onclick=()=>{void choose(n.id);};list.append(b);
      }
      count.textContent=graph.nodes.length+" notes / "+graph.edges.length+" links"+(hits.length>150?" / first 150 matches":"");
    };
    const update=()=>{graph=readGraph(this.app);showList();render();};
    let pending=null;
    const schedule=()=>{if(pending!==null)return;pending=doc.defaultView.setTimeout(()=>{pending=null;update();},150);};
    input.addEventListener("input",showList);
    refresh.addEventListener("click",update);
    canvas.addEventListener("click",ev=>{
      const rect=canvas.getBoundingClientRect();
      const x=ev.clientX-rect.left,y=ev.clientY-rect.top;
      const nearest=points.reduce((best,p)=>{const d=Math.hypot(p.x-x,p.y-y);return d<best.d?{p,d}:best;},{p:null,d:13});
      if(nearest.p)void choose(nearest.p.id);
    });
    const observer=new doc.defaultView.ResizeObserver(render);observer.observe(canvas);
    const cache=this.app.metadataCache,vault=this.app.vault;
    const cacheRef=cache.on("resolved",schedule);
    const vaultRefs=["create","delete","rename"].map(event=>vault.on(event,schedule));
    this.cleanup=()=>{observer.disconnect();if(pending!==null)doc.defaultView.clearTimeout(pending);cache.offref(cacheRef);for(const ref of vaultRefs)vault.offref(ref);this.cleanup=null;};
    update();
  }
  async onClose(){this.cleanup?.();this.contentEl.replaceChildren();this.contentEl.classList.remove("osg-root");}
}
module.exports=class SingularityPlugin extends Plugin {
  onload(){
    this.registerView(VIEW,leaf=>new SingularityView(leaf));
    this.addRibbonIcon("orbit","Open Singularity Graph",()=>{void this.activate();});
    this.addCommand({id:"open-graph",name:"Open graph",callback:()=>{void this.activate();}});
  }
  async activate(){
    try{
      const workspace=this.app.workspace;
      const leaf=workspace.getLeavesOfType(VIEW)[0]||workspace.getLeaf("tab");
      if(leaf.getViewState().type!==VIEW)await leaf.setViewState({type:VIEW,active:true});
      await workspace.revealLeaf(leaf);
    }catch{new Notice("Unable to open Singularity Graph.");}
  }
  onunload(){this.app.workspace.detachLeavesOfType(VIEW);}
};
