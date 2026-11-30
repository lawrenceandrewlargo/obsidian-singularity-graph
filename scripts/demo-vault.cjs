"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,".."),dist=path.join(root,"dist");
const manifest=JSON.parse(fs.readFileSync(path.join(dist,"manifest.json"),"utf8"));
const vault=path.join(dist,"Singularity-Demo-Vault-"+manifest.version);
if(fs.existsSync(vault)){console.log("Demo vault already exists; left untouched: "+vault);return;}
const groups=["Architecture","Game development","Visual references","Design systems","Engineering","Research","Lessons learned","Projects"];
const labels=["Foundation","Orbit","Shader","Interface","Prototype","Knowledge","Patterns","Systems","Reference","Testing","Design","Performance"];
const notes=Array.from({length:96},(_,i)=>groups[i%groups.length]+"/"+labels[Math.floor(i/groups.length)]+" "+String(i+1).padStart(2,"0")+".md");
for(const [i,note] of notes.entries()){
 const target=path.join(vault,note);fs.mkdirSync(path.dirname(target),{recursive:true});
 const links=[1,7,19].map(k=>"[["+notes[(i+k)%notes.length].slice(0,-3)+"]]").join("\n");
 fs.writeFileSync(target,"# "+path.basename(note,".md")+"\n\nFictional reference node for the isolated Singularity demo.\n\n"+links+"\n");
}
const cfg=path.join(vault,".obsidian"),plugin=path.join(cfg,"plugins",manifest.id);
fs.mkdirSync(plugin,{recursive:true});
for(const name of ["main.js","manifest.json","styles.css"])fs.copyFileSync(path.join(dist,name),path.join(plugin,name));
fs.writeFileSync(path.join(cfg,"app.json"),"{}\n");
fs.writeFileSync(path.join(cfg,"community-plugins.json"),"[]\n");
const hashes=notes.map(n=>({path:n,sha256:crypto.createHash("sha256").update(fs.readFileSync(path.join(vault,n))).digest("hex")}));
fs.writeFileSync(path.join(dist,"demo-note-hashes.json"),JSON.stringify(hashes,null,2));
console.log("Prepared 96 fictional notes and disabled plugin: "+vault);
