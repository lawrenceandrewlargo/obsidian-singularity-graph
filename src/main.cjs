"use strict";
const {Plugin,ItemView,Notice}=require("obsidian");
const {readGraph,openNote}=require("./adapter.cjs");
const {mountView}=require("./view.cjs");
const {settings}=require("./settings.cjs");
const VIEW="obsidian-singularity-graph";
class SingularityView extends ItemView {
 constructor(leaf,plugin){super(leaf);this.plugin=plugin;this.closeGraph=null;this.register(()=>this.closeGraph?.());}
 getViewType(){return VIEW;}
 getDisplayText(){return "Singularity Graph";}
 getIcon(){return "orbit";}
 async onOpen(){
  this.closeGraph?.();
  const app=this.app;
  const view=mountView(this.contentEl,{
   read:()=>readGraph(app),open:id=>openNote(app,id),notify:message=>new Notice(message),
   prefs:this.plugin.prefs,motionExplicit:this.plugin.motionExplicit,save:next=>this.plugin.updatePreferences(next),
   subscribe:callback=>{
    const c=app.metadataCache,v=app.vault;
    const cr=c.on("resolved",callback),vr=["create","delete","rename"].map(e=>v.on(e,callback));
    return ()=>{c.offref(cr);for(const r of vr)v.offref(r);};
   }
  });
  this.closeGraph=()=>{view.dispose();this.closeGraph=null;};
 }
 async onClose(){this.closeGraph?.();}
}
module.exports=class SingularityPlugin extends Plugin{
 async onload(){
  try{const raw=await this.loadData();this.prefs=settings(raw);this.motionExplicit=typeof raw?.motion==="boolean";}catch{this.prefs=settings(null);this.motionExplicit=false;}
  this.saveQueue=Promise.resolve();
  this.registerView(VIEW,leaf=>new SingularityView(leaf,this));
  this.addRibbonIcon("orbit","Open Singularity Graph",()=>{void this.activate();});
  this.addCommand({id:"open-graph",name:"Open graph",callback:()=>{void this.activate();}});
 }
 updatePreferences(next){
  this.prefs=settings(next);this.motionExplicit=true;const safe={...this.prefs};
  this.saveQueue=this.saveQueue.catch(()=>{}).then(()=>this.saveData(safe)).catch(()=>{new Notice("Singularity Graph: unable to save visual settings.");});
 }
 async activate(){
  try{
   const w=this.app.workspace,leaf=w.getLeavesOfType(VIEW)[0]||w.getLeaf("tab");
   if(leaf.getViewState().type!==VIEW)await leaf.setViewState({type:VIEW,active:true});
   await w.revealLeaf(leaf);
  }catch{new Notice("Unable to open Singularity Graph.");}
 }
 onunload(){this.app.workspace.detachLeavesOfType(VIEW);}
};
