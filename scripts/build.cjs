"use strict";
// Build only explicitly named local files; no third-party build dependencies.
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,".."), out=path.join(root,"dist");
const names=["graph","adapter","settings","importer","scene","gl","renderer","view","main"];
const chunks=names.map(name=>{
  const source=fs.readFileSync(path.join(root,"src",name+".cjs"),"utf8");
  return JSON.stringify("./"+name+".cjs")+": function(module,exports,require){\n"+source+"\n}";
});
const bundle='"use strict";\nconst nativeRequire=require;\nconst modules={'+chunks.join(",\n")+'};\nconst cache=Object.create(null);\nfunction load(id){if(id==="obsidian")return nativeRequire(id);if(!Object.hasOwn(modules,id))throw new Error("Unsupported module");if(cache[id])return cache[id].exports;const m={exports:{}};cache[id]=m;modules[id](m,m.exports,load);return m.exports;}\nmodule.exports=load("./main.cjs");\n';
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,"main.js"),bundle);
for(const file of ["manifest.json","styles.css"])fs.copyFileSync(path.join(root,file),path.join(out,file));
console.log("Built dist/main.js, manifest.json, styles.css");

const preview=path.join(out,"preview");
fs.mkdirSync(preview,{recursive:true});
for(const file of ["index.html","mock.js","preview.js"])fs.copyFileSync(path.join(root,"preview",file),path.join(preview,file));