"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
test("runtime sources contain only explicitly allowed imports and no obvious restricted APIs",()=>{
 const allowed=new Set(["obsidian","./graph.cjs","./adapter.cjs","./renderer.cjs"]);
 const prohibited=/\b(fetch|XMLHttpRequest|WebSocket|EventSource|eval|Function|sendBeacon|child_process|readFile|writeFile|modify|trash|adapter|process|innerHTML)\b/;
 for(const name of ["graph","adapter","renderer","main"]){
  const src=fs.readFileSync(path.join(root,"src",name+".cjs"),"utf8");
  const clean=src.replace(/^\s*\/\/.*$/gm,"");
  for(const match of clean.matchAll(/require\("([^"]+)"\)/g))assert.ok(allowed.has(match[1]),match[1]);
  assert.doesNotMatch(clean.replaceAll("./adapter.cjs",""),prohibited,name);
 }
});
test("package contains no installed dependencies",()=>{
 const pkg=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
 assert.equal(Object.keys(pkg.dependencies||{}).length,0);assert.equal(Object.keys(pkg.devDependencies||{}).length,0);
});
