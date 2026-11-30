"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),cp=require("node:child_process");
const root=path.resolve(__dirname,"..");
test("bundle reproducible, exports plugin, and imports only Obsidian",()=>{
 const build=()=>{cp.execFileSync(process.execPath,[path.join(root,"scripts/build.cjs")]);return fs.readFileSync(path.join(root,"dist/main.js"),"utf8");};
 const first=build();assert.equal(first,build());
 const imports=[], module={exports:{}};
 vm.runInNewContext(first,{module,require:id=>{imports.push(id);assert.equal(id,"obsidian");return {Plugin:class{},ItemView:class{},Notice:class{}};}},{timeout:1000});
 assert.equal(typeof module.exports,"function");assert.deepEqual(imports,["obsidian"]);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,"dist/manifest.json"),"utf8"));
 assert.equal(manifest.id,"obsidian-singularity-graph");
 assert.equal(manifest.version,JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8")).version);
});
