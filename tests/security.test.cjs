"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
test("runtime imports allowlisted; heuristic scan rejects obvious network, file and code execution APIs",()=>{
 const modules=["graph","adapter","renderer","main","settings","scene","gl","importer","view"];
 const allowed=new Set(["obsidian",...modules.map(n=>"./"+n+".cjs")]);
 const prohibited=/\b(fetch|XMLHttpRequest|WebSocket|EventSource|eval|Function|sendBeacon|child_process|readFile|writeFile|modify|trash|process|innerHTML|outerHTML|insertAdjacentHTML|localStorage|sessionStorage)\b/;
 for(const name of modules){
  const src=fs.readFileSync(path.join(root,"src",name+".cjs"),"utf8");
  const clean=src.replace(/^\s*\/\/.*$/gm,"");
  for(const match of clean.matchAll(/require\s*\(\s*["']([^"']+)["']\s*\)/g))assert.ok(allowed.has(match[1]),match[1]);
  assert.doesNotMatch(clean,prohibited,name);
 }
});
test("package contains no installed dependencies",()=>{
 const pkg=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
 assert.equal(Object.keys(pkg.dependencies||{}).length,0);assert.equal(Object.keys(pkg.devDependencies||{}).length,0);
});
