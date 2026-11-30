"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {snapshot,layout}=require("../src/graph.cjs");
const {readGraph,openNote}=require("../src/adapter.cjs");
test("resolved directed links retain weights; invalid and unknown links omitted",()=>{
 const g=snapshot(["B.md","A.md","A.md","photo.png","folder/C.md"],{"A.md":{"B.md":2,"A.md":1,"missing.md":1,"folder/C.md":0},"B.md":{"A.md":1}});
 assert.deepEqual(g.nodes.map(n=>[n.id,n.degree]),[["A.md",2],["B.md",2],["folder/C.md",0]]);
 assert.deepEqual(g.edges,[{source:"A.md",target:"B.md",weight:2},{source:"B.md",target:"A.md",weight:1}]);
});
test("graph safely handles unusual path keys and literal HTML names",()=>{
 const g=snapshot(["<img>.md","__proto__.md"],JSON.parse('{"__proto__.md":{"<img>.md":1}}'));
 assert.equal(g.edges.length,1);assert.equal(g.nodes.find(n=>n.id==="<img>.md").label,"<img>");
});
test("layout deterministic, finite and inside bounds",()=>{
 const g=snapshot(Array.from({length:500},(_,i)=>i+".md"),{});
 const a=layout(g.nodes,900,600);assert.deepEqual(a,layout(g.nodes,900,600));
 assert.ok(a.every(p=>Number.isFinite(p.x)&&p.x>=0&&p.x<=900&&p.y>=0&&p.y<=600));
 assert.deepEqual(layout([],1,1),[]);
});
test("metadata adapter reads paths and cache only, and opens existing file",async()=>{
 const f={path:"A.md"};let opened;
 const app={vault:{getMarkdownFiles:()=>[f]},metadataCache:{resolvedLinks:{}},workspace:{getLeaf:kind=>{assert.equal(kind,"tab");return {openFile:async file=>{opened=file;}};}}};
 assert.equal(readGraph(app).nodes[0].id,"A.md");
 assert.equal(await openNote(app,"../missing.md"),false);
 assert.equal(await openNote(app,"A.md"),true);assert.equal(opened,f);
});
