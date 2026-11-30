"use strict";
const LIMIT_BYTES=8*1024*1024, LIMIT_NODES=10000,LIMIT_EDGES=50000;
const primitive=v=>typeof v==="string"||typeof v==="number"&&Number.isFinite(v);
function parseGraphify(text){
 if(typeof text!=="string"||text.length>LIMIT_BYTES)throw Error("Graph export exceeds the size limit.");
 let raw;try{raw=JSON.parse(text);}catch{throw Error("Invalid JSON export.");}
 if(!raw||!Array.isArray(raw.nodes))throw Error("Expected a nodes array.");
 const links=Array.isArray(raw.links)?raw.links:raw.edges;
 if(!Array.isArray(links))throw Error("Expected a links or edges array.");
 if(raw.nodes.length>LIMIT_NODES||links.length>LIMIT_EDGES)throw Error("Graph exceeds the node or edge limit.");
 const nodes=[],edges=[],ids=new Map();
 for(const item of raw.nodes){
   if(!item||!primitive(item.id))continue;
   const key=String(item.id);
   if(!key||key.length>1024||ids.has(key))continue;
   const label=typeof item.label==="string"?item.label.slice(0,200):key.slice(0,200);
   const group=primitive(item.community)?String(item.community).slice(0,80):typeof item.file_type==="string"?item.file_type.slice(0,80):"Graphify";
   const node={id:"graphify:"+key,label,folder:group,degree:0};
   ids.set(key,node);nodes.push(node);
 }
 for(const item of links){
   if(!item||!primitive(item.source)||!primitive(item.target))continue;
   const a=ids.get(String(item.source)),b=ids.get(String(item.target));
   if(!a||!b||a===b)continue;
   const weight=typeof item.weight==="number"&&Number.isFinite(item.weight)?Math.max(1,Math.min(1000,item.weight)):1;
   edges.push({source:a.id,target:b.id,weight});a.degree++;b.degree++;
 }
 if(!nodes.length)throw Error("No valid graph nodes found.");
 return {nodes,edges};
}
module.exports={parseGraphify,LIMIT_BYTES,LIMIT_NODES,LIMIT_EDGES};
